import { NextRequest, NextResponse } from "next/server";
import { getCurrentXUserId } from "@/lib/auth-session";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const TASKS = ["follow_x","repost_post","like_post","comment_post","join_telegram"] as const;

export async function POST(req: NextRequest) {
  const id = await getCurrentXUserId();
  if (!id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null) as { taskKey?: string } | null;
  if (!body?.taskKey || !TASKS.includes(body.taskKey as typeof TASKS[number])) {
    return NextResponse.json({ error: "Invalid task." }, { status: 400 });
  }
  const { error } = await getSupabaseAdmin()
    .from("trippy_onboarding_task_opens")
    .upsert(
      { x_user_id: id, task_key: body.taskKey, opened_at: new Date().toISOString() },
      { onConflict: "x_user_id,task_key" }
    );
  if (error) {
    console.error("Onboarding task-open tracking failed", error);
    return NextResponse.json({ error: "Could not record that task link was opened." }, { status: 500 });
  }
  return NextResponse.json({ opened: true });
}
