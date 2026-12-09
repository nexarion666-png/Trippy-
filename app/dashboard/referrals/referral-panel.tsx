"use client";
import { useEffect, useState } from "react";
type ReferralData = {
  referralCode: string; referralLink: string; rewardSettings: { usdt: number; tokens: number };
  summary: { total: number; qualified: number; rewarded: number };
  referrals: Array<{ username: string; joinedAt: string; qualifiedAt: string | null; status: string; rewardUsdt: number; rewardTokens: number }>;
  leaderboard: Array<{ rank: number; username: string; referrals: number; isYou: boolean }>;
};
export default function ReferralPanel() {
  const [data, setData] = useState<ReferralData | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    fetch("/api/referrals", { cache: "no-store" }).then(async (response) => {
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load referrals.");
      setData(result);
    }).catch((error) => setMessage(error instanceof Error ? error.message : "Could not load referrals.")).finally(() => setLoading(false));
  }, []);
  async function copyLink() {
    if (!data) return;
    try { await navigator.clipboard.writeText(data.referralLink); setMessage("Your referral link has been copied."); }
    catch { setMessage("Copy was blocked by your browser. Select and copy the link below."); }
  }
  async function shareLink() {
    if (!data) return;
    if (navigator.share) {
      try { await navigator.share({ title: "Join me on Trippy", text: "Join Trippy using my referral link.", url: data.referralLink }); } catch { /* User cancelled. */ }
    } else await copyLink();
  }
  if (loading) return <p className="mt-6 text-sm text-[#765b49]">Loading your referral dashboard…</p>;
  if (!data) return <p role="alert" className="mt-6 rounded-2xl bg-white p-5 text-sm text-red-700">{message || "Referral data is unavailable."}</p>;
  return (
    <section className="mt-6 space-y-5">
      <div className="rounded-3xl bg-[#2b1a12] p-6 text-white sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[.2em] text-[#d1a77c]">Your invite link</p>
        <h2 className="mt-2 text-2xl font-black">Grow the Trippy community</h2>
        <p className="mt-2 text-sm leading-6 text-white/70">Share your personal link. Your friend must connect X, complete all five onboarding tasks, and confirm their account before the referral qualifies.</p>
        <div className="mt-5 rounded-xl bg-white/10 p-3"><p className="break-all text-sm font-semibold">{data.referralLink}</p><p className="mt-2 text-xs text-white/50">Referral code: {data.referralCode}</p></div>
        <div className="mt-4 flex flex-wrap gap-2"><button onClick={copyLink} className="rounded-xl bg-[#d1a77c] px-5 py-3 text-sm font-black text-[#2b1a12]">Copy link</button><button onClick={shareLink} className="rounded-xl border border-white/25 px-5 py-3 text-sm font-bold text-white">Share link</button></div>
        {message && <p role="status" className="mt-3 text-xs text-white/80">{message}</p>}
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-[#2b1a12]/10 bg-white p-4"><p className="text-xs text-[#765b49]">Qualified</p><p className="mt-1 text-2xl font-black">{data.summary.qualified}</p></div>
        <div className="rounded-2xl border border-[#2b1a12]/10 bg-white p-4"><p className="text-xs text-[#765b49]">Rewarded</p><p className="mt-1 text-2xl font-black">{data.summary.rewarded}</p></div>
        <div className="rounded-2xl border border-[#2b1a12]/10 bg-white p-4"><p className="text-xs text-[#765b49]">Invites</p><p className="mt-1 text-2xl font-black">{data.summary.total}</p></div>
      </div>
      <div className="rounded-3xl border border-[#2b1a12]/10 bg-white p-6">
        <h2 className="text-lg font-black">Referral reward</h2>
        {data.rewardSettings.usdt > 0 || data.rewardSettings.tokens > 0
          ? <p className="mt-2 text-sm text-[#765b49]">Per successful referral: ${data.rewardSettings.usdt.toFixed(2)} USDT + {data.rewardSettings.tokens.toLocaleString()} $TRIPPY.</p>
          : <p className="mt-2 text-sm leading-6 text-[#765b49]">Referral qualification is active. Reward amounts are currently set to zero and must be configured by Trippy before referral payouts begin. Qualified referrals will be tracked in the meantime.</p>}
      </div>
      <div className="rounded-3xl border border-[#2b1a12]/10 bg-white p-6">
        <h2 className="text-lg font-black">Your referrals</h2>
        {data.referrals.length ? <div className="mt-4 divide-y divide-[#2b1a12]/10">{data.referrals.map((item, index) => <div key={item.username + item.joinedAt + index} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="font-bold">@{item.username}</p><p className="mt-1 text-xs text-[#8b7769]">Joined {new Date(item.joinedAt).toLocaleDateString()}</p></div><span className={`rounded-full px-3 py-1 text-xs font-bold ${item.status === "rewarded" ? "bg-green-100 text-green-800" : "bg-[#f5eee7] text-[#765b49]"}`}>{item.status === "rewarded" ? "Rewarded" : item.status === "qualified" ? "Qualified" : item.status === "processing" ? "Processing" : "Pending"}</span></div>)}</div> : <p className="mt-3 text-sm text-[#765b49]">No successful referrals yet. Share your link to invite your first member.</p>}
      </div>
      <div className="rounded-3xl border border-[#2b1a12]/10 bg-white p-6">
        <h2 className="text-lg font-black">Referral leaderboard</h2>
        {data.leaderboard.length ? <div className="mt-4 divide-y divide-[#2b1a12]/10">{data.leaderboard.map((item) => <div key={item.rank} className="flex items-center justify-between gap-3 py-3 text-sm"><div className="flex items-center gap-3"><span className="grid h-8 w-8 place-items-center rounded-full bg-[#f5eee7] font-black">{item.rank}</span><span className="font-bold">@{item.username}{item.isYou ? " (You)" : ""}</span></div><span className="font-black tabular-nums">{item.referrals} successful</span></div>)}</div> : <p className="mt-3 text-sm text-[#765b49]">The leaderboard will appear as members qualify referrals.</p>}
      </div>
    </section>
  );
}