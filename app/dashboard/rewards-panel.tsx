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

  const todayUtc = new Date().toISOString().slice(0, 10);
  const lastCheckinUtc = data?.balances.last_daily_checkin
    ? String(data.balances.last_daily_checkin).slice(0, 10)
    : null;
  const checkedInToday = lastCheckinUtc === todayUtc;
  const checkedInYesterday = lastCheckinUtc === new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const storedStreak = Number(data?.balances.daily_streak ?? 0);
  const nextDay = checkedInToday
    ? Math.max(1, Math.min(storedStreak, 7))
    : checkedInYesterday ? Math.min(storedStreak + 1, 7) : 1;
  const completedThrough = checkedInToday
    ? nextDay
    : checkedInYesterday ? Math.max(0, nextDay - 1) : 0;
  const dailyRewards = [100, 200, 300, 400, 500, 600, 700];

  return <section className="mt-6 space-y-6">
    {message && <p role="status" aria-live="polite" className="rounded-xl border border-[#9a6847]/30 bg-[#f8f5f0] p-3 text-sm font-semibold text-[#765b49]">{message}</p>}
    {section !== "quests" && <div className="overflow-hidden rounded-3xl border border-[#2b1a12]/10 bg-white p-5 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.16em] text-[#9a6847]">Trippy daily rewards</p>
          <h2 className="mt-1 text-2xl font-black sm:text-3xl">Build your 7-day streak</h2>
          <p className="mt-2 max-w-xl text-sm text-[#765b49]">Check in every day to unlock bigger $TRIPPY rewards. Your progress is saved automatically.</p>
        </div>
        <span className="rounded-full bg-[#f5eee7] px-3 py-2 text-xs font-black text-[#765b49]">{checkedInToday ? "Checked in today" : `Day ${nextDay} of 7`}</span>
      </div>
      {loading ? <p className="mt-6 text-sm text-[#765b49]">Loading your check-in progress…</p> : data ? <>
        <div className="mt-6 grid grid-cols-4 gap-2 sm:grid-cols-7 sm:gap-3">
          {dailyRewards.map((reward, index) => {
            const day = index + 1;
            const completed = day <= completedThrough;
            const isToday = !checkedInToday && day === nextDay;
            return <div key={day} className={`relative flex min-w-0 flex-col items-center rounded-2xl border p-3 text-center transition ${completed ? "border-emerald-300 bg-emerald-50" : isToday ? "border-[#9a6847] bg-[#fbf5ef] ring-2 ring-[#9a6847]/20" : "border-[#2b1a12]/10 bg-[#faf9f7]"}`}>
              <span className={`mb-2 flex h-8 w-8 items-center justify-center rounded-full ${completed ? "bg-emerald-600 text-white" : isToday ? "bg-[#2b1a12] text-white" : "bg-[#eee8e2] text-[#8b7769]"}`}>
                {completed ? <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="m4 10 4 4 8-8"/></svg> : <span className="text-xs font-black">{day}</span>}
              </span>
              <span className="text-xs font-black text-[#2b1a12]">Day {day}</span>
              <span className="mt-1 text-sm font-black text-[#765b49]">{reward.toLocaleString()}</span>
              <span className="text-[10px] font-bold text-[#8b7769]">$TRIPPY</span>
              <span className={`mt-2 text-[10px] font-black uppercase tracking-wide ${completed ? "text-emerald-700" : isToday ? "text-[#9a6847]" : "text-[#a99b90]"}`}>{completed ? "Completed" : isToday ? "Today" : "Locked"}</span>
            </div>;
          })}
        </div>
        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between text-xs font-bold text-[#765b49]">
            <span>{completedThrough} of 7 days completed</span>
            <span>{Math.round((completedThrough / 7) * 100)}%</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-[#eee8e2]">
            <div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: `${(completedThrough / 7) * 100}%` }} />
          </div>
        </div>
        <div className="mt-5 flex flex-col gap-3 rounded-2xl bg-[#f8f5f0] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-black text-[#2b1a12]">{checkedInToday ? "You're all checked in for today!" : `Today's reward: ${dailyRewards[nextDay - 1].toLocaleString()} $TRIPPY`}</p>
            <p className="mt-1 text-xs text-[#765b49]">{checkedInToday ? "Come back tomorrow to continue your streak." : "Don't miss a day — your streak resets after a missed day."}</p>
          </div>
          <button onClick={checkin} disabled={!!busy || checkedInToday} className="shrink-0 rounded-xl bg-[#2b1a12] px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">{busy === "checkin" ? "Please wait…" : checkedInToday ? "Completed today ✓" : `Claim Day ${nextDay} reward`}</button>
        </div>
        <p className="mt-3 text-center text-[11px] text-[#8b7769]">Complete all 7 days to earn 2,800 $TRIPPY. Miss a day and your streak starts again at Day 1.</p>
      </> : null}
      {data && <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl bg-[#f8f5f0] p-4"><p className="text-xs text-[#765b49]">Available USDT</p><p className="mt-1 text-2xl font-black">${Number(data.balances.usdt_balance).toFixed(2)}</p></div>
        <div className="rounded-2xl bg-[#f8f5f0] p-4"><p className="text-xs text-[#765b49]">$TRIPPY balance</p><p className="mt-1 text-2xl font-black">{Number(data.balances.trippy_token_balance).toLocaleString()}</p></div>
      </div>}
    </div>}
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
