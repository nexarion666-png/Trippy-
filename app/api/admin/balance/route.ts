import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentTrippyAdmin, recordAdminAction } from "@/lib/admin-auth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const admin = await getCurrentTrippyAdmin();
  if (!admin) return NextResponse.json({ error: "Super Admin access required." }, { status: 403 });
  let body: { targetXUserId?: unknown; usdtDelta?: unknown; tokenDelta?: unknown; reason?: unknown; confirmation?: unknown };
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const target = typeof body.targetXUserId === "string" ? body.targetXUserId.trim() : "";
  const reason = typeof body.reason === "string" ? body.reason.trim() : "";
  const usdt = Number(body.usdtDelta);
  const tokens = Number(body.tokenDelta);
  if (!target || target.length > 100 || !Number.isFinite(usdt) || !Number.isSafeInteger(tokens) ||
      Math.abs(usdt) > 1000000 || Math.abs(tokens) > 1000000000000 ||
      (usdt === 0 && tokens === 0) || reason.length < 5 || reason.length > 500 ||
      body.confirmation !== "CONFIRM") {
    return NextResponse.json({ error: "Confirm the adjustment and provide valid amounts and a reason." }, { status: 400 });
  }
  const db = getSupabaseAdmin();
  const { data: user, error } = await db.rpc("trippy_admin_adjust_balance", {
    p_target_x_user_id: target,
    p_usdt_delta: usdt,
    p_token_delta: tokens,
    p_reason: reason,
    p_idempotency_key: `admin-adjustment:${randomUUID()}`
  });
  if (error) {
    console.error("Admin balance adjustment failed:", error);
    return NextResponse.json({ error: error.message.includes("negative") ? "This adjustment would make a balance negative." : "Unable to apply this balance adjustment." }, { status: 400 });
  }
  await recordAdminAction(admin, "adjust_user_balance", target, {
    usdt_delta: usdt, token_delta: tokens, reason
  });
  const row = Array.isArray(user) ? user[0] : user;
  return NextResponse.json({ success: true, balances: row });
}
