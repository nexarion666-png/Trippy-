import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentTrippyAdmin, recordAdminAction } from "@/lib/admin-auth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const admin = await getCurrentTrippyAdmin();
  if (!admin) return NextResponse.json({ error: "Super Admin access required." }, { status: 403 });
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim().replace(/[,%()]/g, "").slice(0, 80);
  const db = getSupabaseAdmin();
  let query = db.from("trippy_profiles")
    .select("x_user_id,x_username,display_name,avatar_url,score,usdt_balance,trippy_token_balance,onboarding_completed_at,created_at,is_suspended,suspended_at,suspension_reason")
    .order("created_at", { ascending: false }).limit(50);
  if (q) query = query.or(`x_username.ilike.%${q}%,x_user_id.eq.${q}`);
  const { data, error } = await query;
  if (error) {
    console.error("Admin user search failed:", error);
    return NextResponse.json({ error: "Unable to search users." }, { status: 500 });
  }
  await recordAdminAction(admin, "search_users", null, { query: q || null, result_count: data?.length ?? 0 });
  return NextResponse.json({ users: data ?? [] }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest) {
  const admin = await getCurrentTrippyAdmin();
  if (!admin) return NextResponse.json({ error: "Super Admin access required." }, { status: 403 });
  let body: { targetXUserId?: unknown; action?: unknown; reason?: unknown };
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const target = typeof body.targetXUserId === "string" ? body.targetXUserId.trim() : "";
  const action = body.action;
  const reason = typeof body.reason === "string" ? body.reason.trim() : "";
  if (!target || target.length > 100 || !["suspend", "unsuspend"].includes(String(action))) {
    return NextResponse.json({ error: "Choose a valid user and action." }, { status: 400 });
  }
  if (target === admin.x_user_id) {
    return NextResponse.json({ error: "You cannot suspend your own admin account." }, { status: 400 });
  }
  if (reason.length < 5 || reason.length > 500) {
    return NextResponse.json({ error: "Enter a reason between 5 and 500 characters." }, { status: 400 });
  }
  const db = getSupabaseAdmin();
  const { data: protectedAdmin } = await db.from("trippy_admin_allowlist")
    .select("x_user_id").eq("x_user_id", target).eq("is_active", true).maybeSingle();
  if (protectedAdmin) return NextResponse.json({ error: "Super Admin accounts cannot be suspended here." }, { status: 403 });

  const suspended = action === "suspend";
  const { data, error } = await db.from("trippy_profiles")
    .update({
      is_suspended: suspended,
      suspended_at: suspended ? new Date().toISOString() : null,
      suspension_reason: suspended ? reason : null,
      updated_at: new Date().toISOString()
    })
    .eq("x_user_id", target)
    .select("x_user_id,x_username,is_suspended,suspended_at,suspension_reason")
    .maybeSingle();
  if (error || !data) {
    console.error("Admin account status change failed:", error);
    return NextResponse.json({ error: "Unable to update this account." }, { status: 500 });
  }
  await recordAdminAction(admin, suspended ? "suspend_user" : "unsuspend_user", target, { reason });
  return NextResponse.json({ user: data });
}
