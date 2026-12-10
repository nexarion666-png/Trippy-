import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentXUserId } from "@/lib/auth-session";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import DashboardNav from "../dashboard-nav";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function ProfilePage() {
  const xUserId = await getCurrentXUserId();
  if (!xUserId) redirect("/login");
  const { data: profile } = await getSupabaseAdmin()
    .from("trippy_profiles")
    .select("x_username, display_name, avatar_url, score, onboarding_completed_at")
    .eq("x_user_id", xUserId)
    .maybeSingle();
  if (!profile) redirect("/login?error=profile_unavailable");
  if (!profile.onboarding_completed_at) redirect("/onboarding");

  return (
    <main className="min-h-screen bg-[#f8f5f0] px-5 pt-10 pb-28 text-[#2b1a12]">
      <div className="mx-auto max-w-4xl">
        <Link href="/dashboard" className="text-sm font-bold text-[#9a6847]">← Dashboard</Link>
        <h1 className="mt-5 text-3xl font-black">Your profile</h1>
        <section className="mt-6 rounded-3xl border border-[#2b1a12]/10 bg-white p-6">
          <div className="flex items-center gap-4">
            {profile.avatar_url ? <img src={profile.avatar_url} alt="" className="h-16 w-16 rounded-full" /> : <div className="grid h-16 w-16 place-items-center rounded-full bg-[#eee7df] text-2xl font-black">{profile.display_name?.[0] ?? "T"}</div>}
            <div><p className="text-lg font-black">{profile.display_name ?? profile.x_username}</p><p className="text-sm text-[#765b49]">@{profile.x_username}</p></div>
          </div>
          <div className="mt-6 border-t border-[#2b1a12]/10 pt-5">
            <p className="text-sm text-[#765b49]">X reputation score</p>
            <p className="mt-1 text-2xl font-black">{profile.score ?? 0} / 1,000</p>
            <p className="mt-4 text-xs text-green-700">Your X account is connected to Trippy.</p>
          </div>
        </section>
      </div>
      <DashboardNav active="dashboard" />
    </main>
  );
}
