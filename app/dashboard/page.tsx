import { redirect } from "next/navigation";
import Link from "next/link";
import DashboardNav from "./dashboard-nav";
import DashboardAnimatedBalances from "./dashboard-animated-balances";
import { getCurrentXUserId, SESSION_COOKIE } from "@/lib/auth-session";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function DashboardPage() {
  const xUserId = await getCurrentXUserId();
  if (!xUserId) redirect("/login");
  const { data: profile, error } = await getSupabaseAdmin()
    .from("trippy_profiles")
    .select("x_username, display_name, avatar_url, score, score_breakdown, estimated_usdt, estimated_trippy_tokens, score_calculated_at, onboarding_completed_at, x_created_at, x_metrics, usdt_balance, trippy_token_balance")
    .eq("x_user_id", xUserId)
    .maybeSingle();
  if (error || !profile) redirect("/login?error=profile_unavailable");
  if (!profile.onboarding_completed_at) redirect("/onboarding");

  const xMetrics = (profile.x_metrics ?? {}) as Record<string, number>;
  const accountAge = (() => {
    if (!profile.x_created_at) return "Unavailable";
    const days = Math.max(0, Math.floor((Date.now() - new Date(profile.x_created_at).getTime()) / 86400000));
    const years = Math.floor(days / 365);
    const months = Math.floor((days % 365) / 30);
    return years ? years + "y " + months + "m" : months ? months + " months" : days + " days";
  })();
  const scoreBreakdown = (profile.score_breakdown ?? {}) as Record<string, number>;
  const metricRows = [
    ["Account age", accountAge, "accountAge"],
    ["Followers", Number(xMetrics.followers_count ?? 0).toLocaleString() + " followers", "followers"],
    ["Posts", Number(xMetrics.tweet_count ?? 0).toLocaleString() + " posts", "posts"],
    ["Engagement", Number(xMetrics.like_count ?? 0).toLocaleString() + " likes", "engagement"],
    ["Activity & quality", Number(xMetrics.following_count ?? 0).toLocaleString() + " following · " + Number(xMetrics.listed_count ?? 0).toLocaleString() + " lists", "activityQuality"],
  ];
  return (
    <main className="trippy-forest-page min-h-screen px-5 pt-10 pb-28">
      <div className="mx-auto max-w-4xl">
        <header className="flex items-center justify-between">
          <Link href="/" className="trippy-gold text-lg font-black tracking-[.17em]">TRIPPY</Link>
        </header>
        <section className="trippy-wood-panel mt-10 rounded-[2rem] p-7 shadow-xl sm:p-10">
          <div className="flex items-center gap-4">
            {profile.avatar_url ? <img src={profile.avatar_url} alt="" className="h-14 w-14 rounded-full border-2 border-white/30" /> : <div className="grid h-14 w-14 place-items-center rounded-full bg-white/10 text-xl font-black">{profile.display_name?.[0] ?? "T"}</div>}
            <div><p className="text-sm text-white/60">Welcome to Trippy</p><h1 className="text-2xl font-black">@{profile.x_username}</h1></div>
          </div>
          <div className="mt-10 text-center">
            <p className="text-xs font-bold uppercase tracking-[.25em] text-[#d1a77c]">Your initial X score</p>
            <DashboardAnimatedBalances score={Number(profile.score ?? 0)} usdt={Number(profile.usdt_balance ?? 0)} trippy={Number(profile.trippy_token_balance ?? 0)} />
            <p className="mt-3 text-sm text-white/65">Your one-time starting reputation snapshot</p>
          </div>
        </section>
        <section className="mt-6 trippy-parchment rounded-3xl p-6 sm:p-8">
          <h2 className="text-xl font-black">Your reputation breakdown</h2>
          
          <div className="mt-6 divide-y divide-[#8a6846]/20">
            {metricRows.map(([label, value, key]) => (
              <div key={key} className="flex items-center justify-between gap-4 py-4">
                <div className="min-w-0"><h3 className="font-bold">{label}</h3><p className="mt-1 text-sm text-[#765b49]">{value}</p></div>
                <span className="shrink-0 rounded-xl bg-[#efe2cc] px-3 py-2 text-sm font-black tabular-nums text-[#49321d]">{Number(scoreBreakdown[key] ?? 0)} pts</span>
              </div>
            ))}
          </div>
        </section>
        <section className="mt-6 grid gap-4 sm:grid-cols-2"><Link href="/dashboard/rewards" className="trippy-parchment rounded-3xl p-6 hover:border-[#9a6847]"><h2 className="text-lg font-black">Rewards</h2><p className="mt-1 text-sm text-[#765b49]">View your main balances and reward activity.</p><p className="mt-4 text-sm font-bold">Open rewards →</p></Link><Link href="/dashboard/quests" className="trippy-parchment rounded-3xl p-6 hover:border-[#9a6847]"><h2 className="text-lg font-black">Quests</h2><p className="mt-1 text-sm text-[#765b49]">Explore available community quests.</p><p className="mt-4 text-sm font-bold">Open quests →</p></Link></section>
      </div>
      <DashboardNav active="dashboard" />
      <style>{`@keyframes scoreReveal { from { opacity: 0; transform: translateY(18px) scale(.94); } to { opacity: 1; transform: translateY(0) scale(1); } } .score-reveal { animation: scoreReveal .9s cubic-bezier(.2,.8,.2,1) both; }`}</style>
    </main>
  );
}
