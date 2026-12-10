import { NextResponse } from "next/server";
import { getCurrentXUserId } from "@/lib/auth-session";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const xUserId = await getCurrentXUserId();
  if (!xUserId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const supabase = getSupabaseAdmin();
  const { data: onboarding } = await supabase.from("trippy_profiles").select("onboarding_completed_at").eq("x_user_id", xUserId).maybeSingle();
  if (!onboarding?.onboarding_completed_at) return NextResponse.json({ error: "Complete onboarding first." }, { status: 403 });
  const [profileResult, questsResult, userQuestsResult, ledgerResult] = await Promise.all([
    supabase.from("trippy_profiles")
      .select("usdt_balance, trippy_token_balance, daily_streak, last_daily_checkin")
      .eq("x_user_id", xUserId).maybeSingle(),
    supabase.from("trippy_quests")
      .select("id, slug, title, description, task_url, task_type, reward_usdt, reward_trippy_tokens, verification_type, starts_at, ends_at")
      .eq("is_active", true).order("created_at", { ascending: true }),
    supabase.from("trippy_user_quests")
      .select("quest_id, status, opened_at, proof_type, submitted_at")
      .eq("x_user_id", xUserId),
    supabase.from("trippy_reward_ledger")
      .select("id, event_type, amount_usdt, amount_trippy_tokens, status, description, created_at")
      .eq("x_user_id", xUserId).order("created_at", { ascending: false }).limit(30)
  ]);

  const error = profileResult.error || questsResult.error || userQuestsResult.error || ledgerResult.error;
  if (error) return NextResponse.json({ error: "Unable to load rewards data" }, { status: 500 });
  if (!profileResult.data) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

  const now = Date.now();
  const activeQuests = (questsResult.data ?? []).filter((quest) =>
    (!quest.starts_at || new Date(quest.starts_at).getTime() <= now) &&
    (!quest.ends_at || new Date(quest.ends_at).getTime() > now)
  );
  return NextResponse.json({
    balances: profileResult.data,
    quests: activeQuests.map((quest) => ({
      ...quest,
      user_status: userQuestsResult.data?.find((item) => item.quest_id === quest.id)?.status ?? "available",
      opened_at: userQuestsResult.data?.find((item) => item.quest_id === quest.id)?.opened_at ?? null,\n      proof_type: userQuestsResult.data?.find((item) => item.quest_id === quest.id)?.proof_type ?? null,\n      submitted_at: userQuestsResult.data?.find((item) => item.quest_id === quest.id)?.submitted_at ?? null
    })),
    transactions: ledgerResult.data ?? []
  }, { headers: { "Cache-Control": "private, no-store" } });
}
