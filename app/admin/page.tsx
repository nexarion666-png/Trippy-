import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentTrippyAdmin, recordAdminAction } from "@/lib/admin-auth";
import AdminUserControls from "./admin-user-controls";
import AdminQuestControls from "./admin-quest-controls";\nimport AdminQuestSubmissions from "./admin-quest-submissions";
import AdminRewardSettings from "./admin-reward-settings";
import AdminOnboardingControls from "./admin-onboarding-controls";
import AdminAccessControls from "./admin-access-controls";
import AdminReferralControls from "./admin-referral-controls";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function shortDate(value: unknown) {
  if (!value) return "—";
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}
function number(value: unknown) { return Number(value ?? 0).toLocaleString(); }

export default async function AdminPage() {
  const admin = await getCurrentTrippyAdmin();
  if (!admin) redirect("/dashboard?error=admin_access_required");
  const db = getSupabaseAdmin();
  const [profiles, referrals, rewards, onboarding, admins, audit, userCount] = await Promise.all([
    db.from("trippy_profiles").select("*").order("created_at", { ascending: false }).limit(100),
    db.from("trippy_referrals").select("*").order("qualified_at", { ascending: false }).limit(100),
    db.from("trippy_reward_ledger").select("*").order("created_at", { ascending: false }).limit(100),
    db.from("trippy_onboarding_progress").select("*").limit(250),
    db.from("trippy_admin_allowlist").select("x_username, x_user_id, role, is_active, bound_at").order("x_username"),
    db.from("trippy_admin_audit_log").select("*").order("created_at", { ascending: false }).limit(30),
    db.from("trippy_profiles").select("x_user_id", { count: "exact", head: true }),
  ]);
  const queryError = [profiles, referrals, rewards, onboarding, admins, audit, userCount].find((result) => result.error);
  if (queryError?.error) throw new Error("Admin panel could not load. Confirm the Phase 8 SQL migration has been applied.");
  await recordAdminAction(admin, "view_admin_panel");
  const users = profiles.data ?? [];
  const completed = users.filter((user) => user.onboarding_completed_at).length;
  const money = (value: unknown) => Number(value ?? 0).toFixed(2);
  return (
    <main className="min-h-screen bg-[#f8f5f0] px-4 py-8 pb-16 text-[#2b1a12] sm:px-6">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div><Link href="/" className="text-sm font-black tracking-[.2em]">TRIPPY</Link><p className="mt-2 text-xs font-bold uppercase tracking-[.18em] text-[#9a6847]">Control centre</p><h1 className="mt-1 text-3xl font-black">Admin panel</h1></div>
          <div className="rounded-2xl bg-[#2b1a12] px-5 py-3 text-white"><p className="text-xs text-white/60">Signed in as</p><p className="font-bold">@{admin.x_username}</p><p className="text-[10px] font-bold uppercase tracking-wider text-[#d1a77c]">Super Admin</p></div>
        </header>
        <AdminUserControls />
        <AdminQuestControls />\n        <AdminQuestSubmissions />
        <AdminRewardSettings />
        <AdminOnboardingControls />
        <AdminAccessControls />
        <AdminReferralControls />
        <section className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Total registered", number(userCount.count), "All Trippy profiles"],
            ["Onboarded (latest 100)", number(completed), "Latest 100 loaded profiles"],
            ["Referral records", number(referrals.data?.length), "Latest 100 records"],
            ["Reward records", number(rewards.data?.length), "Latest 100 ledger entries"],
          ].map(([label, value, note]) => <div key={label} className="rounded-3xl border border-[#2b1a12]/10 bg-white p-5"><p className="text-sm text-[#765b49]">{label}</p><p className="mt-2 text-3xl font-black tabular-nums">{value}</p><p className="mt-1 text-xs text-[#9a8779]">{note}</p></div>)}
        </section>
        <section className="mt-8 rounded-3xl border border-[#2b1a12]/10 bg-white p-5 sm:p-7">
          <div className="flex items-center justify-between gap-3"><div><h2 className="text-xl font-black">Authorized Super Admins</h2><p className="mt-1 text-sm text-[#765b49]">Accounts are bound to X user IDs on their next successful sign-in.</p></div><span className="rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-800">{admins.data?.filter((a) => a.is_active).length ?? 0} active</span></div>
          <div className="mt-5 grid gap-3 md:grid-cols-3">{(admins.data ?? []).map((item) => <div key={item.x_username} className="rounded-2xl bg-[#f8f5f0] p-4"><p className="font-black">@{item.x_username}</p><p className="mt-1 text-xs font-bold uppercase text-[#9a6847]">{item.role.replace("_", " ")}</p><p className="mt-2 break-all text-xs text-[#765b49]">{item.x_user_id ? "X ID verified and bound" : "Awaiting first sign-in"}</p><p className="mt-1 text-xs text-[#9a8779]">{item.is_active ? "Active" : "Disabled"}</p></div>)}</div>
        </section>
        <section className="mt-8 rounded-3xl border border-[#2b1a12]/10 bg-white p-5 sm:p-7">
          <h2 className="text-xl font-black">Recent users</h2><p className="mt-1 text-sm text-[#765b49]">Latest 100 profiles. Balances and scores are displayed as recorded.</p>
          <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead><tr className="border-b border-[#2b1a12]/10 text-xs uppercase text-[#9a8779]"><th className="py-3 pr-4">X account</th><th className="py-3 pr-4">Score</th><th className="py-3 pr-4">USDT</th><th className="py-3 pr-4">$TRIPPY</th><th className="py-3 pr-4">Onboarding</th><th className="py-3">Joined</th></tr></thead><tbody>{users.map((user) => <tr key={user.x_user_id} className="border-b border-[#2b1a12]/5"><td className="py-3 pr-4 font-bold">@{user.x_username ?? "unknown"}</td><td className="py-3 pr-4 tabular-nums">{number(user.score)}/1000</td><td className="py-3 pr-4 tabular-nums">${money(user.usdt_balance)}</td><td className="py-3 pr-4 tabular-nums">{number(user.trippy_token_balance)}</td><td className="py-3 pr-4">{user.onboarding_completed_at ? "Completed" : "Pending"}</td><td className="py-3 text-xs">{shortDate(user.created_at)}</td></tr>)}</tbody></table></div>
        </section>
        <section className="mt-8 grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-[#2b1a12]/10 bg-white p-5 sm:p-7"><h2 className="text-xl font-black">Referral activity</h2><div className="mt-4 space-y-3">{(referrals.data ?? []).slice(0, 12).map((item) => <div key={item.id} className="flex flex-wrap justify-between gap-2 border-b border-[#2b1a12]/5 pb-3 text-sm"><span className="break-all">{item.referrer_x_user_id} → {item.referred_x_user_id}</span><span className="font-bold">{item.status}</span></div>)}{!referrals.data?.length && <p className="text-sm text-[#765b49]">No referral records yet.</p>}</div></div>
          <div className="rounded-3xl border border-[#2b1a12]/10 bg-white p-5 sm:p-7"><h2 className="text-xl font-black">Reward ledger</h2><div className="mt-4 space-y-3">{(rewards.data ?? []).slice(0, 12).map((item) => <div key={item.id} className="border-b border-[#2b1a12]/5 pb-3 text-sm"><div className="flex flex-wrap justify-between gap-2"><span className="font-bold">{item.event_type}</span><span>{item.status}</span></div><p className="mt-1 break-all text-xs text-[#765b49]">{item.x_user_id}</p><p className="mt-1 text-xs text-[#9a8779]">${money(item.amount_usdt)} USDT · {number(item.amount_trippy_tokens)} TRIPPY · {shortDate(item.created_at)}</p></div>)}{!rewards.data?.length && <p className="text-sm text-[#765b49]">No reward ledger entries yet.</p>}</div></div>
        </section>
        <section className="mt-8 rounded-3xl border border-[#2b1a12]/10 bg-white p-5 sm:p-7"><h2 className="text-xl font-black">Admin audit log</h2><p className="mt-1 text-sm text-[#765b49]">Recent admin panel access and recorded administrative events.</p><div className="mt-4 space-y-3">{(audit.data ?? []).slice(0, 20).map((item) => <div key={item.id} className="flex flex-wrap justify-between gap-2 border-b border-[#2b1a12]/5 pb-3 text-sm"><span><strong>@{item.actor_username}</strong> · {item.action}</span><span className="text-xs text-[#9a8779]">{shortDate(item.created_at)}</span></div>)}{!audit.data?.length && <p className="text-sm text-[#765b49]">No audit events yet.</p>}</div></section>
        <p className="mt-8 text-center text-xs text-[#9a8779]">Read-only monitoring release. Balance changes, suspensions and reward controls will be added behind audited confirmation flows.</p>
      </div>
    </main>
  );
}
