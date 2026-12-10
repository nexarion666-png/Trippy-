import { NextRequest, NextResponse } from "next/server";
import { getCurrentTrippyAdmin, recordAdminAction } from "@/lib/admin-auth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getCurrentTrippyAdmin();
  if (!admin) return NextResponse.json({ error: "Super Admin access required." }, { status: 403 });
  const db = getSupabaseAdmin();
  const { data: rows, error } = await db.from("trippy_user_quests")
    .select("id,x_user_id,quest_id,status,proof_url,proof_type,ai_review_status,ai_review_note,submitted_at")
    .eq("status", "submitted").order("submitted_at", { ascending: true }).limit(250);
  if (error) {
    console.error("Quest submissions load failed:", error);
    return NextResponse.json({ error: "Unable to load pending submissions. Apply the quest proof migration first." }, { status: 500 });
  }
  const userIds = [...new Set((rows ?? []).map((row) => row.x_user_id))];
  const questIds = [...new Set((rows ?? []).map((row) => row.quest_id))];
  const [profiles, quests] = await Promise.all([
    userIds.length ? db.from("trippy_profiles").select("x_user_id,x_username").in("x_user_id", userIds) : Promise.resolve({ data: [], error: null }),
    questIds.length ? db.from("trippy_quests").select("id,title,slug,task_type,task_url,reward_usdt,reward_trippy_tokens").in("id", questIds) : Promise.resolve({ data: [], error: null })
  ]);
  const profileMap = new Map((profiles.data ?? []).map((item) => [item.x_user_id, item]));
  const questMap = new Map((quests.data ?? []).map((item) => [item.id, item]));
  const submissions = await Promise.all((rows ?? []).map(async (row) => {
    let screenshotUrl: string | null = null;
    if (row.proof_type === "screenshot" && row.proof_url) {
      const { data } = await db.storage.from("trippy-quest-proofs").createSignedUrl(row.proof_url, 60 * 30);
      screenshotUrl = data?.signedUrl ?? null;
    }
    return { ...row, screenshot_url: screenshotUrl, profile: profileMap.get(row.x_user_id) ?? null, quest: questMap.get(row.quest_id) ?? null };
  }));
  await recordAdminAction(admin, "view_quest_submissions", null, { pending_count: submissions.length });
  return NextResponse.json({ submissions, pendingCount: submissions.length }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest) {
  const admin = await getCurrentTrippyAdmin();
  if (!admin) return NextResponse.json({ error: "Super Admin access required." }, { status: 403 });
  const body = await request.json().catch(() => null) as { action?: unknown; submissionId?: unknown; decision?: unknown; reason?: unknown } | null;
  if (!body) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const db = getSupabaseAdmin();

  if (body.action === "approve_all") {
    const { data, error } = await db.rpc("trippy_admin_approve_all_quests", { p_admin_x_user_id: admin.x_user_id });
    if (error) {
      console.error("Bulk quest approval failed:", error);
      return NextResponse.json({ error: "Could not approve all pending submissions. Confirm the quest proof migration is applied." }, { status: 500 });
    }
    const result = Array.isArray(data) ? data[0] : data;
    await recordAdminAction(admin, "bulk_approve_quest_submissions", null, {
      approved_count: result?.approved_count ?? 0,
      credited_submission_count: result?.credited_submission_count ?? 0
    });
    return NextResponse.json({ success: true, approvedCount: result?.approved_count ?? 0, creditedCount: result?.credited_submission_count ?? 0 });
  }

  if (typeof body.submissionId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.submissionId) ||
      !["approve", "reject"].includes(String(body.decision))) {
    return NextResponse.json({ error: "Choose a valid submission and decision." }, { status: 400 });
  }
  const reason = typeof body.reason === "string" && body.reason.trim().length >= 3 ? body.reason.trim().slice(0, 500) : body.decision === "approve" ? "Approved by admin" : "Rejected by admin";
  const { data, error } = await db.rpc("trippy_admin_review_quest", {
    p_user_quest_id: body.submissionId,
    p_decision: body.decision,
    p_admin_x_user_id: admin.x_user_id,
    p_reason: reason
  });
  if (error) {
    console.error("Quest submission review failed:", error);
    return NextResponse.json({ error: error.message || "Unable to review this submission." }, { status: 400 });
  }
  const result = Array.isArray(data) ? data[0] : data;
  await recordAdminAction(admin, body.decision === "approve" ? "approve_quest_submission" : "reject_quest_submission", null, {
    submission_id: body.submissionId,
    result_status: result?.result_status
  });
  return NextResponse.json({ success: true, result });
}
