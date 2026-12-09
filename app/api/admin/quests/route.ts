import { NextRequest, NextResponse } from "next/server";
import { getCurrentTrippyAdmin, recordAdminAction } from "@/lib/admin-auth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getCurrentTrippyAdmin();
  if (!admin) return NextResponse.json({ error: "Super Admin access required." }, { status: 403 });
  const db = getSupabaseAdmin();
  const [quests, submissions] = await Promise.all([
    db.from("trippy_quests").select("*").order("created_at", { ascending: false }).limit(100),
    db.from("trippy_user_quests")
      .select("id,x_user_id,quest_id,status,proof_url,submitted_at,created_at,trippy_profiles(x_username),trippy_quests(title,reward_usdt,reward_trippy_tokens)")
      .eq("status", "submitted").order("submitted_at", { ascending: true }).limit(100)
  ]);
  if (quests.error || submissions.error) {
    console.error("Admin quest data load failed:", quests.error || submissions.error);
    return NextResponse.json({ error: "Unable to load quest administration data." }, { status: 500 });
  }
  await recordAdminAction(admin, "view_quest_management");
  return NextResponse.json({ quests: quests.data ?? [], submissions: submissions.data ?? [] }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest) {
  const admin = await getCurrentTrippyAdmin();
  if (!admin) return NextResponse.json({ error: "Super Admin access required." }, { status: 403 });
  let body: {
    id?: unknown; slug?: unknown; title?: unknown; description?: unknown; taskUrl?: unknown;
    rewardUsdt?: unknown; rewardTokens?: unknown; verificationType?: unknown;
    isActive?: unknown; startsAt?: unknown; endsAt?: unknown;
  };
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const slug = typeof body.slug === "string" ? body.slug.trim().toLowerCase() : "";
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const taskUrl = typeof body.taskUrl === "string" ? body.taskUrl.trim() : "";
  let parsedTaskUrl: URL | null = null;
  if (taskUrl) { try { parsedTaskUrl = new URL(taskUrl); } catch { /* validated below */ } }
  const usdt = Number(body.rewardUsdt);
  const tokens = Number(body.rewardTokens);
  const verificationType = body.verificationType;
  const startsAt = body.startsAt ? new Date(String(body.startsAt)) : null;
  const endsAt = body.endsAt ? new Date(String(body.endsAt)) : null;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || title.length < 3 || title.length > 100 ||
      description.length < 5 || description.length > 2000 || (taskUrl.length > 2048) || (taskUrl && (!parsedTaskUrl || parsedTaskUrl.protocol !== "https:")) || !Number.isFinite(usdt) ||
      usdt < 0 || usdt > 1000000 || !Number.isSafeInteger(tokens) || tokens < 0 ||
      tokens > 1000000000000 || !["manual", "admin", "system"].includes(String(verificationType)) ||
      (startsAt && Number.isNaN(startsAt.getTime())) || (endsAt && Number.isNaN(endsAt.getTime())) ||
      (startsAt && endsAt && endsAt <= startsAt)) {
    return NextResponse.json({ error: "Check the quest title, slug, description, rewards, verification type and dates." }, { status: 400 });
  }
  const db = getSupabaseAdmin();
  const values = {
    slug, title, description, task_url: taskUrl || null, reward_usdt: usdt, reward_trippy_tokens: tokens,
    verification_type: verificationType, is_active: body.isActive === true,
    starts_at: startsAt?.toISOString() ?? null, ends_at: endsAt?.toISOString() ?? null,
    updated_at: new Date().toISOString()
  };
  const id = typeof body.id === "string" ? body.id : "";
  const result = id
    ? await db.from("trippy_quests").update(values).eq("id", id).select("*").maybeSingle()
    : await db.from("trippy_quests").insert(values).select("*").single();
  if (result.error || !result.data) {
    console.error("Admin quest save failed:", result.error);
    return NextResponse.json({ error: "Unable to save this quest. Check whether its slug is already in use." }, { status: 400 });
  }
  await recordAdminAction(admin, id ? "update_quest" : "create_quest", null, { quest_id: result.data.id, slug, is_active: values.is_active });
  return NextResponse.json({ quest: result.data });
}


export async function DELETE(request: NextRequest) {
  const admin = await getCurrentTrippyAdmin();
  if (!admin) return NextResponse.json({ error: "Super Admin access required." }, { status: 403 });
  let body: { id?: unknown };
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const id = typeof body.id === "string" ? body.id : "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json({ error: "A valid quest ID is required." }, { status: 400 });
  }
  const db = getSupabaseAdmin();
  const { data, error } = await db.from("trippy_quests").delete().eq("id", id).select("id,slug,title").maybeSingle();
  if (error || !data) {
    console.error("Admin quest delete failed:", error);
    return NextResponse.json({ error: "Unable to delete this quest. It may no longer exist." }, { status: 400 });
  }
  await recordAdminAction(admin, "delete_quest", null, { quest_id: data.id, slug: data.slug, title: data.title });
  return NextResponse.json({ deleted: true, questId: data.id });
}
