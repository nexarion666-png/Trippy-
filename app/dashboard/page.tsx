import { redirect } from "next/navigation";
import Link from "next/link";
import DashboardNav from "./dashboard-nav";
import { getCurrentXUserId, SESSION_COOKIE } from "@/lib/auth-session";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const rows = [
  ["Account age", "accountAge", "200 points"],
  ["Followers", "followers", "200 points"],
  ["Posts", "posts", "150 points"],
  ["Engagement", "engagement", "250 points"],
  ["Activity & quality", "activityQuality", "200 points"],
] as const;

export default async function DashboardPage() {
  const xUserId = await getCurrentXUserId();
  if (!xUserId) redirect("/login");
  const { data: profile, error } = await getSupabaseAdmin()
    .from("trippy_profiles")
    .select("x_username, display_name, avatar_url, score, score_breakdown, estimated_usdt, estimated_trippy_tokens, score_calculated_at, onboarding_completed_at, usdt_balance, trippy_token_balance")
    .eq("x_user_id", xUserId)
    .maybeSingle();
  if (error || !profile) redirect("/login?error=profile_unavailable");
  if (!profile.onboarding_completed_at) redirect("/onboarding");

  const breakdown = (profile.score_breakdown ?? {}) as Record<string, number>;
  return (
    <main className="min-h-screen bg-[#f8f5f0] px-5 pt-10 pb-28 text-[#2b1a12]">
      <div className="mx-auto max-w-4xl">
        <header className="flex items-center justify-between">
          <Link href="/" className="text-lg font-black tracking-[.17em]">TRIPPY</Link>
          <span className="rounded-full bg-green-100 px-4 py-2 text-xs font-bold text-green-800">X CONNECTED</span>
        </header>
        <section className="mt-10 rounded-[2rem] bg-[#2b1a12] p-7 text-white shadow-xl sm:p-10">
          <div className="flex items-center gap-4">
            {profile.avatar_url ? <img src={profile.avatar_url} alt="" className="h-14 w-14 rounded-full border-2 border-white/30" /> : <div className="grid h-14 w-14 place-items-center rounded-full bg-white/10 text-xl font-black">{profile.display_name?.[0] ?? "T"}</div>}
            <div><p className="text-sm text-white/60">Welcome to Trippy</p><h1 className="text-2xl font-black">@{profile.x_username}</h1></div>
          </div>
          <div className="mt-10 text-center">
            <p className="text-xs font-bold uppercase tracking-[.25em] text-[#d1a77c]">Your initial X score</p>
            <div className="score-reveal mt-2 text-7xl font-black tabular-nums">{profile.score}<span className="text-2xl text-white/50">/1000</span></div>
            <p className="mt-3 text-sm text-white/65">Your one-time starting reputation snapshot</p>
          </div>
        </section>
        <section className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-3xl border border-[#2b1a12]/10 bg-white p-6"><p className="text-sm text-[#765b49]">Main USDT balance</p><p className="mt-2 text-3xl font-black">${Number(profile.usdt_balance ?? 0).toFixed(2)} <span className="text-sm font-bold text-green-700">Credited</span></p></div>
          <div className="rounded-3xl border border-[#2b1a12]/10 bg-white p-6"><p className="text-sm text-[#765b49]">Main $TRIPPY balance</p><p className="mt-2 text-3xl font-black">{Number(profile.trippy_token_balance ?? 0).toLocaleString()} <span className="text-sm font-bold text-green-700">Credited</span></p></div>
        </section>
        <section className="mt-6 rounded-3xl border border-[#2b1a12]/10 bg-white p-6 sm:p-8">
          <h2 className="text-xl font-black">Your score breakdown</h2>
          <p className="mt-2 text-sm leading-6 text-[#765b49]">This is a one-time snapshot using public X account metrics available to Trippy.</p>
          <div className="mt-6 space-y-5">{rows.map(([label, key, cap]) => <div key={key}><div className="mb-2 flex justify-between gap-4 text-sm"><span className="font-semibold">{label}</span><span className="font-bold tabular-nums">{Number(breakdown[key] ?? 0)} / {cap.replace(" points", "")}</span></div><div className="h-2 overflow-hidden rounded-full bg-[#eee7df]"><div className="h-full rounded-full bg-[#9a6847]" style={{ width: `${Math.min(100, Number(breakdown[key] ?? 0) / Number(cap.split(" ")[0]) * 100)}%` }} /></div></div>)}</div>
          <p className="mt-6 text-xs leading-5 text-[#8b7769]">Your one-time X snapshot reward has been credited to your main balances after onboarding confirmation.</p>
        </section>
        <section className="mt-6 grid gap-4 sm:grid-cols-2"><Link href="/dashboard/rewards" className="rounded-3xl border border-[#2b1a12]/10 bg-white p-6 hover:border-[#9a6847]"><h2 className="text-lg font-black">Rewards</h2><p className="mt-1 text-sm text-[#765b49]">View your main balances and reward activity.</p><p className="mt-4 text-sm font-bold">Open rewards →</p></Link><Link href="/dashboard/quests" className="rounded-3xl border border-[#2b1a12]/10 bg-white p-6 hover:border-[#9a6847]"><h2 className="text-lg font-black">Quests</h2><p className="mt-1 text-sm text-[#765b49]">Explore available community quests.</p><p className="mt-4 text-sm font-bold">Open quests →</p></Link></section>
      </div>
      <DashboardNav active="dashboard" />
      <style>{`@keyframes scoreReveal { from { opacity: 0; transform: translateY(18px) scale(.94); } to { opacity: 1; transform: translateY(0) scale(1); } } .score-reveal { animation: scoreReveal .9s cubic-bezier(.2,.8,.2,1) both; }`}</style>
    </main>
  );
}
