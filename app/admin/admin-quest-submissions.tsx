"use client";

import { useEffect, useState } from "react";

type Submission = {
  id: string;
  x_user_id: string;
  proof_url: string;
  proof_type: "screenshot" | "comment_url";
  ai_review_status: string;
  ai_review_note: string | null;
  submitted_at: string | null;
  screenshot_url: string | null;
  profile: { x_username: string | null } | null;
  quest: { title: string; slug: string; task_type: string; task_url: string | null; reward_usdt: number; reward_trippy_tokens: number } | null;
};

export default function AdminQuestSubmissions() {
  const [items, setItems] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/quest-submissions", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Unable to load submissions.");
      setItems(payload.submissions ?? []);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to load submissions.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  async function review(id: string, decision: "approve" | "reject") {
    setBusy(id);
    setNotice("");
    try {
      const response = await fetch("/api/admin/quest-submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ submissionId: id, decision })
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Review failed.");
      setNotice(decision === "approve" ? "Submission approved and reward processed." : "Submission rejected.");
      await load();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Review failed.");
    } finally {
      setBusy("");
    }
  }

  async function approveAll() {
    if (!items.length || !window.confirm(`Approve all ${items.length} pending submissions and pay their configured rewards?`)) return;
    setBusy("all");
    setNotice("");
    try {
      const response = await fetch("/api/admin/quest-submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "approve_all" })
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Bulk approval failed.");
      setNotice(`Approved ${payload.approvedCount} submissions. Rewards credited for ${payload.creditedCount} submissions.`);
      await load();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Bulk approval failed.");
    } finally {
      setBusy("");
    }
  }

  return <section className="mt-8 rounded-3xl border border-[#2b1a12]/10 bg-white p-5 sm:p-7">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-xl font-black">Quest proof submissions ({items.length})</h2><p className="mt-1 text-sm text-[#765b49]">Review uncertain screenshots and comment links. AI-passed screenshot submissions are paid automatically.</p></div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={load} disabled={loading || !!busy} className="rounded-xl border px-4 py-2 text-sm font-bold">{loading ? "Loading…" : "Refresh"}</button>
        <button type="button" onClick={approveAll} disabled={!items.length || !!busy || loading} className="rounded-xl bg-[#2b1a12] px-4 py-2 text-sm font-bold text-white disabled:opacity-40">{busy === "all" ? "Approving…" : "Accept all submissions"}</button>
      </div>
    </div>
    {notice && <p role="status" className="mt-3 rounded-xl bg-[#f8f5f0] p-3 text-sm">{notice}</p>}
    {!items.length && !loading ? <p className="mt-5 rounded-xl bg-[#f8f5f0] p-4 text-sm text-[#765b49]">No pending submissions.</p> : null}
    <div className="mt-5 space-y-4">
      {items.map((item) => <article key={item.id} className="rounded-2xl border border-[#2b1a12]/10 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h3 className="font-black">{item.quest?.title ?? "Deleted quest"}</h3><p className="text-xs text-[#765b49]">@{item.profile?.x_username ?? item.x_user_id} · {item.quest?.task_type ?? "task"} · {item.submitted_at ? new Date(item.submitted_at).toLocaleString() : "Date unavailable"}</p></div>
          <span className="rounded-full bg-[#f5eee7] px-3 py-1 text-xs font-bold">{item.ai_review_status === "approved" ? "AI passed" : item.ai_review_status === "unavailable" ? "AI unavailable" : "Admin review"}</span>
        </div>
        {item.proof_type === "screenshot" ? item.screenshot_url ? <a href={item.screenshot_url} target="_blank" rel="noreferrer"><img src={item.screenshot_url} alt="User quest proof" className="mt-3 max-h-80 max-w-full rounded-xl border object-contain"/></a> : <p className="mt-3 text-sm text-red-700">Screenshot unavailable. The private storage link may have expired; refresh the queue.</p> : <a href={item.proof_url} target="_blank" rel="noreferrer" className="mt-3 inline-block break-all text-sm font-bold text-[#9a6847] underline">Open submitted X comment ↗</a>}
        {item.ai_review_note && <p className="mt-2 text-xs text-[#765b49]">{item.ai_review_note}</p>}
        <p className="mt-2 text-xs text-[#765b49]">Reward: ${Number(item.quest?.reward_usdt ?? 0).toFixed(2)} USDT + {Number(item.quest?.reward_trippy_tokens ?? 0).toLocaleString()} $TRIPPY</p>
        <div className="mt-3 flex gap-2"><button type="button" disabled={!!busy} onClick={() => review(item.id, "approve")} className="rounded-lg bg-green-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-40">{busy === item.id ? "Saving…" : "Approve"}</button><button type="button" disabled={!!busy} onClick={() => review(item.id, "reject")} className="rounded-lg border border-red-300 px-4 py-2 text-xs font-bold text-red-700 disabled:opacity-40">Reject</button></div>
      </article>)}
    </div>
  </section>;
}
