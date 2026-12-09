import { NextResponse } from "next/server";
import { getCurrentTrippyAdmin, recordAdminAction } from "@/lib/admin-auth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getCurrentTrippyAdmin();
  if (!admin) return NextResponse.json({ error: "Super Admin access required." }, { status: 403 });

  const db = getSupabaseAdmin();
  const [profiles, referrals, rewards, onboarding, admins, audit] = await Promise.all([
    db.from("trippy_profiles").select("*").order("created_at", { ascending: false }).limit(100),
    db.from("trippy_referrals").select("*").order("qualified_at", { ascending: false }).limit(100),
    db.from("trippy_reward_ledger").select("*").order("created_at", { ascending: false }).limit(100),
    db.from("trippy_onboarding_progress").select("*").limit(250),
    db.from("trippy_admin_allowlist").select("x_username, x_user_id, role, is_active, bound_at, created_at").order("created_at", { ascending: true }),
    db.from("trippy_admin_audit_log").select("*").order("created_at", { ascending: false }).limit(50),
  ]);

  const failed = [profiles, referrals, rewards, onboarding, admins, audit].find((result) => result.error);
  if (failed?.error) {
    console.error("Trippy admin overview query failed:", failed.error);
    return NextResponse.json({ error: "Unable to load the admin overview. Check that the Phase 8 database migration has been applied." }, { status: 500 });
  }

  await recordAdminAction(admin, "view_admin_overview");
  const profileRows = profiles.data ?? [];
  return NextResponse.json({
    admin: { username: admin.x_username, role: admin.role },
    stats: {
      totalUsers: profileRows.length,
      onboardedUsers: profileRows.filter((row) => row.onboarding_completed_at).length,
      pendingOnboarding: profileRows.filter((row) => !row.onboarding_completed_at).length,
      referrals: (referrals.data ?? []).length,
      rewards: (rewards.data ?? []).length,
    },
    users: profileRows,
    referrals: referrals.data ?? [],
    rewards: rewards.data ?? [],
    onboarding: onboarding.data ?? [],
    admins: admins.data ?? [],
    audit: audit.data ?? [],
    limits: { users: 100, referrals: 100, rewards: 100, onboarding: 250, audit: 50 },
  }, { headers: { "Cache-Control": "private, no-store" } });
}
