import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentXUserId } from "@/lib/auth-session";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import DashboardNav from "../dashboard-nav";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function formatCount(value: unknown) {
  const count = Number(value);
  return Number.isFinite(count) ? count.toLocaleString() : "—";
}

function formatDate(value: string | null | undefined) {
  if (!value) return "Not available";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Not available"
    : date.toLocaleDateString("en", { month: "long", day: "numeric", year: "numeric" });
}

export default async function ProfilePage() {
  const xUserId = await getCurrentXUserId();
  if (!xUserId) redirect("/login");
  const { data: profile } = await getSupabaseAdmin()
    .from("trippy_profiles")
    .select("x_username, display_name, avatar_url, score, onboarding_completed_at, x_created_at, x_metrics, last_x_connected_at, usdt_balance, trippy_token_balance")
    .eq("x_user_id", xUserId)
    .maybeSingle();
  if (!profile) redirect("/login?error=profile_unavailable");
  if (!profile.onboarding_completed_at) redirect("/onboarding");

  const metrics = (profile.x_metrics ?? {}) as Record<string, unknown>;
  const stats = [
    { label: "Followers", value: formatCount(metrics.followers_count), icon: "♟" },
    { label: "Following", value: formatCount(metrics.following_count), icon: "＋" },
    { label: "Posts", value: formatCount(metrics.tweet_count), icon: "▤" },
    { label: "Likes received", value: formatCount(metrics.like_count), icon: "♡" },
    { label: "Lists", value: formatCount(metrics.listed_count), icon: "☷" },
  ];

  return (
    <main className="trippy-forest-page min-h-screen px-5 pt-10 pb-28">
      <div className="mx-auto max-w-4xl">
        <Link href="/dashboard" className="text-sm font-bold text-[#9a6847]">← Dashboard</Link>
        <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.2em] text-[#d1a77c]">Your Trippy identity</p>
            <h1 className="mt-1 text-3xl font-black">Your profile</h1>
          </div>
          <a href={`https://x.com/${encodeURIComponent(profile.x_username ?? "")}`} target="_blank" rel="noreferrer" className="rounded-full border border-[#d5b47b]/60 px-4 py-2 text-sm font-bold text-[#e8d4ad]">View on X ↗</a>
        </div>

        <section className="trippy-parchment mt-6 overflow-hidden rounded-3xl border border-[#d5b47b]/70 p-6 shadow-xl sm:p-8">
          <div className="flex flex-wrap items-center gap-4">
            {profile.avatar_url ? (
              <img src={profile.avatar_url} alt="" className="h-20 w-20 rounded-full border-4 border-[#d5b47b] object-cover shadow-md" />
            ) : (
              <div className="grid h-20 w-20 place-items-center rounded-full border-4 border-[#d5b47b] bg-[#eee0c2] text-3xl font-black">{profile.display_name?.[0] ?? "T"}</div>
            )}
            <div className="min-w-0 flex-1">
              <h2 className="text-2xl font-black">{profile.display_name ?? profile.x_username}</h2>
              <p className="mt-1 text-[#765b49]">@{profile.x_username}</p>
              <p className="mt-2 inline-flex items-center gap-2 text-xs font-bold text-green-800"><span className="h-2 w-2 rounded-full bg-green-600" /> X account connected</p>
            </div>
            <div className="rounded-2xl border border-[#9a6847]/20 bg-[#fff8e8]/70 px-5 py-3">
              <p className="text-xs font-semibold text-[#765b49]">X reputation</p>
              <p className="mt-1 text-3xl font-black tabular-nums">{formatCount(profile.score)}<span className="text-base text-[#765b49]"> / 1,000</span></p>
            </div>
          </div>
          <div className="mt-6 border-t border-[#8a6846]/20 pt-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#8a6846]">On X since</p>
            <p className="mt-1 font-bold">{formatDate(profile.x_created_at)}</p>
          </div>
        </section>

        <section className="mt-6 grid gap-3 sm:grid-cols-2">
          <div className="trippy-parchment rounded-2xl border border-[#d5b47b]/40 p-5 shadow-md"><p className="text-xs font-semibold text-[#765b49]">USDT balance</p><p className="mt-2 text-3xl font-black tabular-nums">${Number(profile.usdt_balance ?? 0).toFixed(2)}</p></div>
          <div className="trippy-parchment rounded-2xl border border-[#d5b47b]/40 p-5 shadow-md"><p className="text-xs font-semibold text-[#765b49]">$TRIPPY balance</p><p className="mt-2 text-3xl font-black tabular-nums">{formatCount(profile.trippy_token_balance)}</p></div>
        </section>
        <section className="mt-7">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[.2em] text-[#d1a77c]">Account insights</p>
              <h2 className="mt-1 text-2xl font-black text-[#f0dfb8]">Your X statistics</h2>
            </div>
            <p className="text-right text-[11px] text-[#c6b28f]">Latest data saved by Trippy</p>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {stats.map((stat) => (
              <div key={stat.label} className="trippy-parchment rounded-2xl border border-[#d5b47b]/40 p-4 shadow-md">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#765b49]">{stat.label}</p>
                  <span className="text-xl text-[#9a6847]" aria-hidden="true">{stat.icon}</span>
                </div>
                <p className="mt-3 text-2xl font-black tabular-nums">{stat.value}</p>
              </div>
            ))}
          </div>
        </section>

        <p className="mt-5 text-center text-xs leading-5 text-[#c6b28f]">These public statistics reflect the information returned by X when your account was connected. They may not update automatically.</p>
      </div>
      <DashboardNav active="dashboard" />
    </main>
  );
}
