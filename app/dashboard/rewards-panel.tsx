"use client";
import { useEffect, useState } from "react";

type Quest = {
  id: string; title: string; description: string; task_url: string | null; task_type: "like" | "repost" | "follow" | "comment" | "website";
  reward_usdt: number | string; reward_trippy_tokens: number; user_status: string; opened_at: string | null;
  proof_type: string | null; submitted_at: string | null;
};
type RewardsData = {
  balances: { usdt_balance: number | string; trippy_token_balance: number; daily_streak: number; last_daily_checkin: string | null };
  quests: Quest[];
  transactions: Array<{ id: string; amount_usdt: number | string; amount_trippy_tokens: number; status: string; description: string; created_at: string }>;
};

export default function RewardsPanel({ section = "all" }: { section?: "all" | "rewards" | "quests" }) {
  const [data, setData] = useState<RewardsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [opening, setOpening] = useState("");
  const [files, setFiles] = useState<Record<string, File | null>>({});
  const [commentLinks, setCommentLinks] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");

  async function refresh() {
    setLoading(true);
    try {
      const response = await fetch("/api/rewards", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Could not load rewards.");
      setData(payload);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not load rewards.");
    } finally { setLoading(false); }
  }
  useEffect(() => { void refresh(); }, []);

  async function checkin() {
    setBusy("checkin"); setMessage("");
    try {
      const response = await fetch("/api/rewards/checkin", { method: "POST" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Check-in failed.");
      setMessage(payload.claimed ? "Daily check-in claimed successfully." : "You have already checked in today.");
      await refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Check-in failed."); }
    finally { setBusy(""); }
  }

  async function markOpened(id: string) {
    setOpening(id); setMessage("");
    try {
      const response = await fetch("/api/quests/open", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ questId: id }) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Could not record task link.");
      setData((current) => current ? { ...current, quests: current.quests.map((quest) => quest.id === id ? { ...quest, opened_at: new Date().toISOString() } : quest) } : current);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not record task link."); }
    finally { setOpening(""); }
  }

  async function submitProof(quest: Quest) {
    setBusy(quest.id); setMessage("");
    try {
      const form = new FormData();
      form.set("questId", quest.id);
      if (quest.task_type === "comment") {
        form.set("proofType", "comment_url");
        form.set("commentUrl", commentLinks[quest.id] ?? "");
      } else {
        const file = files[quest.id];
        if (!file) throw new Error("Choose a screenshot first.");
        form.set("proofType", "screenshot");
        form.set("screenshot", file);
      }
      const response = await fetch("/api/quests/submit", { method: "POST", body: form });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Could not submit proof.");
      setMessage(payload.message || "Proof submitted.");
      setFiles((current) => ({ ...current, [quest.id]: null }));
      await refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not submit proof."); }
    finally { setBusy(""); }
  }

  return <section className="mt-6 space-y-6">
    {message && <p role="status" aria-live="polite" className="rounded-xl border border-[#9a6847]/30 bg-[#f8f5f0] p-3 text-sm font-semibold text-[#765b49]">{message}</p>}
    {section !== "quests" && <div className="rounded-3xl border border-[#2b1a12]/10 bg-white p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-xl font-black">Your rewards</h2><p className="mt-1 text-sm text-[#765b49]">Approved quest rewards are added to your balance.</p></div><span className="rounded-full bg-[#f5eee7] px-3 py-1 text-xs font-bold text-[#765b49]">{data?.balances.daily_streak ?? 0} day streak</span></div>
      {loading ? <p className="mt-5 text-sm text-[#765b49]">Loading rewards…</p> : data ? <><div className="mt-5 grid gap-3 sm:grid-cols-2"><div className="rounded-2xl bg-[#f8f5f0] p-4"><p className="text-xs text-[#765b49]">Available USDT</p><p className="mt-1 text-2xl font-black">${Number(data.balances.usdt_balance).toFixed(2)}</p></div><div className="rounded-2xl bg-[#f8f5f0] p-4"><p className="text-xs text-[#765b49]">$TRIPPY balance</p><p className="mt-1 text-2xl font-black">{Number(data.balances.trippy_token_balance).toLocaleString()}</p></div></div><button onClick={checkin} disabled={!!busy} className="mt-5 rounded-xl bg-[#2b1a12] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{busy === "checkin" ? "Please wait…" : "Daily check-in"}</button></> : null}
    </div>}
    {section !== "rewards" && <div className="rounded-3xl border border-[#2b1a12]/10 bg-white p-6 sm:p-8">
      <h2 className="text-xl font-black">Quests</h2><p className="mt-1 text-sm text-[#765b49]">Complete the task and submit the requested proof. Rewards are released after verification.</p>
      {loading ? <p className="mt-5 text-sm text-[#765b49]">Loading quests…</p> : data?.quests.length ? <div className="mt-5 space-y-4">
        {data.quests.map((quest) => {
          const completed = ["claimed", "approved"].includes(quest.user_status);
          const pending = quest.user_status === "submitted";
          const isComment = quest.task_type === "comment";
          return <article key={quest.id} className="rounded-2xl border border-[#2b1a12]/10 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-black">{quest.title}</h3><p className="mt-1 text-sm text-[#765b49]">{quest.description}</p>{quest.task_url && <a href={quest.task_url} target="_blank" rel="noreferrer" onClick={() => { void markOpened(quest.id); }} className="mt-3 inline-flex rounded-xl bg-[#f5eee7] px-4 py-2 text-sm font-bold text-[#9a6847]">Open task ↗</a>}</div><span className="rounded-full bg-[#f5eee7] px-3 py-1 text-xs font-bold capitalize">{completed ? "completed" : pending ? "pending review" : quest.user_status === "rejected" ? "proof rejected" : quest.opened_at ? "opened" : "available"}</span></div>
            <p className="mt-3 text-xs font-semibold text-[#765b49]">Reward: ${Number(quest.reward_usdt).toFixed(2)} USDT + {Number(quest.reward_trippy_tokens).toLocaleString()} $TRIPPY</p>
            {completed ? <p className="mt-3 text-sm font-bold text-green-700">✓ Quest completed and reward credited</p> : pending ? <p className="mt-3 text-sm font-semibold text-[#9a6847]">Your proof has been received. Wait for verification.</p> : <div className="mt-4 space-y-3 rounded-xl bg-[#f8f5f0] p-3">
              {isComment ? <label className="block text-xs font-bold">Link to your published X comment<input type="url" value={commentLinks[quest.id] ?? ""} onChange={(event) => setCommentLinks((current) => ({ ...current, [quest.id]: event.target.value }))} placeholder="https://x.com/username/status/..." className="mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm"/></label> : <label className="block text-xs font-bold">Upload screenshot proof<input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => setFiles((current) => ({ ...current, [quest.id]: event.target.files?.[0] ?? null }))} className="mt-1 block w-full text-sm"/></label>}
              <button type="button" onClick={() => submitProof(quest)} disabled={!quest.opened_at || !!busy || (isComment ? !(commentLinks[quest.id] ?? "").trim() : !files[quest.id])} className="rounded-lg bg-[#2b1a12] px-4 py-2 text-xs font-bold text-white disabled:opacity-40">{busy === quest.id ? "Submitting…" : "Submit proof"}</button>
              {!quest.opened_at && <p className="text-xs text-[#765b49]">Open the task link first.</p>}
              {quest.user_status === "rejected" && <p className="text-xs text-red-700">Your previous proof was rejected. You can submit new proof.</p>}
            </div>}
            {opening === quest.id && <p className="mt-2 text-xs text-[#765b49]">Recording task link…</p>}
          </article>;
        })}
      </div> : <p className="mt-5 rounded-2xl bg-[#f8f5f0] p-4 text-sm text-[#765b49]">There are no active quests yet. Check back soon.</p>}
    </div>}
    {section !== "quests" && <div className="rounded-3xl border border-[#2b1a12]/10 bg-white p-6 sm:p-8"><h2 className="text-xl font-black">Reward activity</h2>{data?.transactions.length ? <div className="mt-4 divide-y divide-[#2b1a12]/10">{data.transactions.map((item) => <div key={item.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm"><div><p className="font-bold">{item.description}</p><p className="text-xs text-[#8b7769]">{new Date(item.created_at).toLocaleString()} · {item.status}</p></div><p className="font-bold tabular-nums">${Number(item.amount_usdt).toFixed(2)} / {Number(item.amount_trippy_tokens).toLocaleString()} tokens</p></div>)}</div> : <p className="mt-3 text-sm text-[#765b49]">No reward transactions yet.</p>}</div>}
  </section>;
}
