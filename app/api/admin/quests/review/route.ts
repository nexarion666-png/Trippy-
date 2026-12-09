import { NextRequest, NextResponse } from "next/server";
import { getCurrentTrippyAdmin, recordAdminAction } from "@/lib/admin-auth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const admin = await getCurrentTrippyAdmin();
  if (!admin) return NextResponse.json({ error: "Super Admin access required." }, { status: 403 });
  let body: { submissionId?: unknown; decision?: unknown; reason?: unknown };
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const submissionId = typeof body.submissionId === "string" ? body.submissionId : "";
  const decision = body.decision;
  const reason = typeof body.reason === "string" ? body.reason.trim() : "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(submissionId) ||
      !["approve", "reject"].includes(String(decision)) || reason.length < 3 || reason.length > 500) {
    return NextResponse.json({ error: "Provide a valid submission, decision and review note." }, { status: 400 });
  }
  const db = getSupabaseAdmin();
  const { data, error } = await db.rpc("trippy_admin_review_quest", {
    p_user_quest_id: submissionId,
    p_decision: decision,
    p_admin_x_user_id: admin.x_user_id,
    p_reason: reason
  });
  if (error) {
    console.error("Admin quest review failed:", error);
    return NextResponse.json({ error: error.message.includes("already been reviewed") ? error.message : "Unable to review this quest submission." }, { status: 400 });
  }
  await recordAdminAction(admin, `${decision}_quest_submission`, null, { submission_id: submissionId, reason });
  return NextResponse.json({ result: Array.isArray(data) ? data[0] : data });
}
