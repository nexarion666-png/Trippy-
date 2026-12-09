"use client";

import { useEffect, useState } from "react";

type Quest = { id: string; title: string; description: string; task_url: string | null; reward_usdt: number | string; reward_trippy_tokens: number; user_status: string; proof_url: string | null };
type RewardsData = {
  balances: { usdt_balance: number | string; trippy_token_balance: number; daily_streak: number; last_daily_checkin: string | null };
  quests: Quest[];
  transactions: Array<{ id: string; amount_usdt: number | string; amount_trippy_tokens: number; status: string; description: string; created_at: string }>;
};

export default function RewardsPanel({ section = "all" }: { section?: "all" | "rewards" | "quests" }) {
  const [data, setData] = useState<RewardsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [proofs, setProofs] = useState<Record<string, string>>({});

  async function refresh() {
    setLoading(true);
    try {
      const response = await fetch("/api/rewards", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load rewards.");
      setData(result);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not load rewards.");
    } finally { setLoading(false); }
  }

  useEffect(() => { void refresh(); }, []);

  async function checkin() {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/rewards/checkin", { method: "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Check-in failed.");
      setMessage(result.claimed ? "Daily check-in claimed successfully." : "You have already checked in today.");
      await refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Check-in failed."); }
    finally { setBusy(false); }
  }

  async function submitQuest(questId: string) {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/quests/submit", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questId, proofUrl: proofs[questId] || "" })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Quest submission failed.");
      setMessage("Proof submitted. Your quest is awaiting review.");
      await refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Quest submission failed."); }
    finally { setBusy(false); }
  }

  return (
    <section className="mt-6 space-y-6">
      {section !== "quests" && (
      <div className="rounded-3xl border border-[#2b1a12]/10 bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div><h2 className="text-xl font-black">Your rewards</h2><p className="mt-1 text-sm text-[#765b49]">Balances update when rewards are approved and credited.</p></div>
          <span className="rounded-full bg-[#f5eee7] px-3 py-1 text-xs font-bold text-[#765b49]">{data?.balances.daily_streak ?? 0} day streak</span>
        </div>
        {loading ? <p className="mt-5 text-sm text-[#765b49]">Loading rewards…</p> : data ? <>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl bg-[#f8f5f0] p-4"><p className="text-xs text-[#765b49]">Available USDT</p><p className="mt-1 text-2xl font-black">${Number(data.balances.usdt_balance).toFixed(2)}</p></div>
            <div className="rounded-2xl bg-[#f8f5f0] p-4"><p className="text-xs text-[#765b49]">$TRIPPY balance</p><p className="mt-1 text-2xl font-black">{Number(data.balances.trippy_token_balance).toLocaleString()}</p></div>
          </div>
          <button onClick={checkin} disabled={busy} className="mt-5 rounded-xl bg-[#2b1a12] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{busy ? "Please wait…" : "Daily check-in"}</button>
        </> : null}
        {message && <p role="status" className="mt-4 text-sm font-semibold text-[#765b49]">{message}</p>}
      </div>
      )}
      {section !== "rewards" && (
      <div className="rounded-3xl border border-[#2b1a12]/10 bg-white p-6 sm:p-8">
        <h2 className="text-xl font-black">Quests</h2>
        <p className="mt-1 text-sm text-[#765b49]">Complete a quest and submit a proof link for review. Rewards are credited only after approval.</p>
        {loading ? <p className="mt-5 text-sm text-[#765b49]">Loading quests…</p> : data?.quests.length ? <div className="mt-5 space-y-4">
          {data.quests.map((quest) => <article key={quest.id} className="rounded-2xl border border-[#2b1a12]/10 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-black">{quest.title}</h3><p className="mt-1 text-sm text-[#765b49]">{quest.description}</p>{quest.task_url&&<a href={quest.task_url} target="_blank" rel="noreferrer" className="mt-3 inline-flex rounded-xl bg-[#f5eee7] px-4 py-2 text-sm font-bold text-[#9a6847]">Open task ↗</a>}</div><span className="rounded-full bg-[#f5eee7] px-3 py-1 text-xs font-bold capitalize">{quest.user_status}</span></div>
            <p className="mt-3 text-xs font-semibold text-[#765b49]">Reward: ${Number(quest.reward_usdt).toFixed(2)} USDT + {Number(quest.reward_trippy_tokens).toLocaleString()} $TRIPPY</p>
            {["available", "rejected"].includes(quest.user_status) && <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <input value={proofs[quest.id] ?? ""} onChange={(event) => setProofs((current) => ({ ...current, [quest.id]: event.target.value }))} placeholder="Paste your proof link (https://…)" className="min-w-0 flex-1 rounded-xl border border-[#2b1a12]/15 px-4 py-3 text-sm outline-none focus:border-[#9a6847]" />
              <button onClick={() => submitQuest(quest.id)} disabled={busy || !proofs[quest.id]?.trim()} className="rounded-xl bg-[#9a6847] px-4 py-3 text-sm font-bold text-white disabled:opacity-40">Submit proof</button>
            </div>}
            {quest.proof_url && <a href={quest.proof_url} target="_blank" rel="noreferrer" className="mt-3 inline-block break-all text-xs text-[#9a6847] underline">View submitted proof</a>}
          </article>)}
        </div> : <p className="mt-5 rounded-2xl bg-[#f8f5f0] p-4 text-sm text-[#765b49]">There are no active quests yet. Check back soon.</p>}
      </div>
      )}
      {section !== "quests" && (
      <div className="rounded-3xl border border-[#2b1a12]/10 bg-white p-6 sm:p-8">
        <h2 className="text-xl font-black">Reward activity</h2>
        {data?.transactions.length ? <div className="mt-4 divide-y divide-[#2b1a12]/10">{data.transactions.map((item) => <div key={item.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm"><div><p className="font-bold">{item.description}</p><p className="text-xs text-[#8b7769]">{new Date(item.created_at).toLocaleString()} · {item.status}</p></div><p className="font-bold tabular-nums">${Number(item.amount_usdt).toFixed(2)} / {Number(item.amount_trippy_tokens).toLocaleString()} tokens</p></div>)}</div> : <p className="mt-3 text-sm text-[#765b49]">No reward transactions yet.</p>}
      </div>
      )}
    </section>
  );
}
