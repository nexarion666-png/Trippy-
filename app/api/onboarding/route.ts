import { NextRequest, NextResponse } from "next/server";
import { getCurrentXUserId } from "@/lib/auth-session";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const TASKS = ["follow_x","repost_post","like_post","comment_post","join_telegram"] as const;

export async function GET() {
  const id = await getCurrentXUserId();
  if (!id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const db = getSupabaseAdmin();
  const [profile, progress, opens] = await Promise.all([
    db.from("trippy_profiles").select("onboarding_completed_at,score,score_breakdown,estimated_usdt,estimated_trippy_tokens,x_created_at,x_metrics").eq("x_user_id", id).maybeSingle(),
    db.from("trippy_onboarding_progress").select("task_key").eq("x_user_id", id),
    db.from("trippy_onboarding_task_opens").select("task_key").eq("x_user_id", id)
  ]);
  if (profile.error || progress.error || opens.error || !profile.data) {
    console.error("Onboarding load failed", profile.error || progress.error || opens.error);
    return NextResponse.json({ error: "Could not load onboarding." }, { status: 500 });
  }
  return NextResponse.json({
    completed: !!profile.data.onboarding_completed_at,
    score: profile.data.score ?? 0,
    score_breakdown: profile.data.score_breakdown ?? {},
    x_created_at: profile.data.x_created_at ?? null,
    x_metrics: profile.data.x_metrics ?? {},
    estimated_usdt: profile.data.estimated_usdt ?? 0,
    estimated_trippy_tokens: profile.data.estimated_trippy_tokens ?? 0,
    tasks: TASKS.map(key => ({
      key,
      done: (progress.data ?? []).some(row => row.task_key === key),
      opened: (opens.data ?? []).some(row => row.task_key === key)
    }))
  }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(req: NextRequest) {
  const id = await getCurrentXUserId();
  if (!id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null) as { taskKey?: string } | null;
  if (!body?.taskKey || !TASKS.includes(body.taskKey as typeof TASKS[number])) {
    return NextResponse.json({ error: "Invalid task." }, { status: 400 });
  }
  const db = getSupabaseAdmin();
  const { data: opened, error: openError } = await db
    .from("trippy_onboarding_task_opens")
    .select("opened_at")
    .eq("x_user_id", id)
    .eq("task_key", body.taskKey)
    .maybeSingle();
  if (openError) {
    console.error("Onboarding task-open check failed", openError);
    return NextResponse.json({ error: "Could not verify that you opened this task. Please try again." }, { status: 500 });
  }
  if (!opened) {
    return NextResponse.json({ error: "Please open this task link before marking it as done." }, { status: 400 });
  }
  const { error } = await db.from("trippy_onboarding_progress").upsert(
    { x_user_id: id, task_key: body.taskKey, completed_at: new Date().toISOString() },
    { onConflict: "x_user_id,task_key" }
  );
  if (error) {
    console.error("Onboarding task completion save failed", error);
    return NextResponse.json({ error: "Could not save task confirmation." }, { status: 500 });
  }
  return NextResponse.json({ saved: true });
}
