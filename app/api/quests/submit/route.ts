import { NextRequest, NextResponse } from "next/server";
import { getCurrentXUserId } from "@/lib/auth-session";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const xUserId = await getCurrentXUserId();
  if (!xUserId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: { questId?: unknown; proofUrl?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  if (typeof body.questId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.questId)) {
    return NextResponse.json({ error: "A valid quest is required" }, { status: 400 });
  }
  if (typeof body.proofUrl !== "string" || body.proofUrl.length > 2048) {
    return NextResponse.json({ error: "A valid proof link is required" }, { status: 400 });
  }

  let proof: URL;
  try { proof = new URL(body.proofUrl); } catch {
    return NextResponse.json({ error: "Proof must be a valid HTTPS link" }, { status: 400 });
  }
  if (proof.protocol !== "https:") {
    return NextResponse.json({ error: "Proof must be a valid HTTPS link" }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();
  const { data: onboarding } = await supabase.from("trippy_profiles").select("onboarding_completed_at").eq("x_user_id", xUserId).maybeSingle();
  if (!onboarding?.onboarding_completed_at) return NextResponse.json({ error: "Complete onboarding first." }, { status: 403 });
  const { data: quest, error: questError } = await supabase.from("trippy_quests")
    .select("id, is_active, starts_at, ends_at")
    .eq("id", body.questId).maybeSingle();

  if (questError) return NextResponse.json({ error: "Unable to verify quest" }, { status: 500 });
  const now = Date.now();
  if (!quest || !quest.is_active ||
      (quest.starts_at && new Date(quest.starts_at).getTime() > now) ||
      (quest.ends_at && new Date(quest.ends_at).getTime() <= now)) {
    return NextResponse.json({ error: "This quest is not currently available" }, { status: 404 });
  }

  const { data: existing, error: existingError } = await supabase.from("trippy_user_quests")
    .select("status")
    .eq("x_user_id", xUserId).eq("quest_id", body.questId).maybeSingle();

  if (existingError) return NextResponse.json({ error: "Unable to check quest status" }, { status: 500 });
  if (existing && ["submitted", "approved", "claimed"].includes(existing.status)) {
    return NextResponse.json({ error: "This quest has already been submitted or completed" }, { status: 409 });
  }

  const { error } = await supabase.from("trippy_user_quests").upsert({
    x_user_id: xUserId,
    quest_id: body.questId,
    status: "submitted",
    proof_url: proof.toString(),
    submitted_at: new Date().toISOString(),
    reviewed_at: null,
    reviewed_by: null,
    updated_at: new Date().toISOString()
  }, { onConflict: "x_user_id,quest_id" });

  if (error) return NextResponse.json({ error: "Unable to submit quest proof" }, { status: 500 });
  return NextResponse.json({ submitted: true, status: "submitted" }, { status: 201 });
}
