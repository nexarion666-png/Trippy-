import { NextResponse } from "next/server";
import { getCurrentXUserId } from "@/lib/auth-session";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  const xUserId = await getCurrentXUserId();
  if (!xUserId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const db = getSupabaseAdmin();
  const { data: profile, error: profileError } = await db.from("trippy_profiles").select("referral_code, onboarding_completed_at").eq("x_user_id", xUserId).maybeSingle();
  if (profileError || !profile) return NextResponse.json({ error: "Could not load your referral profile." }, { status: 500 });
  if (!profile.onboarding_completed_at) return NextResponse.json({ error: "Complete onboarding first." }, { status: 403 });
  const [invitedResult, settingsResult, allResult] = await Promise.all([
    db.from("trippy_profiles").select("x_user_id, x_username, created_at, onboarding_completed_at").eq("referred_by_x_user_id", xUserId).order("created_at", { ascending: false }),
    db.from("trippy_referral_settings").select("reward_usdt, reward_trippy_tokens").eq("id", true).maybeSingle(),
    db.from("trippy_referrals").select("referrer_x_user_id, status").in("status", ["qualified", "rewarded"]).limit(5000),
  ]);
  if (invitedResult.error || settingsResult.error || allResult.error) return NextResponse.json({ error: "Unable to load referral activity." }, { status: 500 });
  const invitedProfiles = invitedResult.data ?? [];
  const invitedIds = invitedProfiles.map((item) => item.x_user_id);
  const referralRows = invitedIds.length
    ? await db.from("trippy_referrals").select("referred_x_user_id, status, qualified_at, rewarded_at, reward_usdt, reward_trippy_tokens").in("referred_x_user_id", invitedIds)
    : { data: [], error: null };
  if (referralRows.error) return NextResponse.json({ error: "Unable to load referral qualification details." }, { status: 500 });
  const referralMap = new Map((referralRows.data ?? []).map((item) => [item.referred_x_user_id, item]));
  const counts = new Map<string, number>();
  for (const item of allResult.data ?? []) counts.set(item.referrer_x_user_id, (counts.get(item.referrer_x_user_id) ?? 0) + 1);
  const rankedIds = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([id]) => id);
  const rankedProfiles = rankedIds.length ? await db.from("trippy_profiles").select("x_user_id, x_username").in("x_user_id", rankedIds) : { data: [], error: null };
  if (rankedProfiles.error) return NextResponse.json({ error: "Unable to load referral leaderboard." }, { status: 500 });
  const rankedMap = new Map((rankedProfiles.data ?? []).map((item) => [item.x_user_id, item.x_username]));
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://trippy.trippyofficial.workers.dev").replace(/\\/$/, "");
  return NextResponse.json({
    referralCode: profile.referral_code,
    referralLink: `${siteUrl}/r/${profile.referral_code}`,
    rewardSettings: { usdt: Number(settingsResult.data?.reward_usdt ?? 0), tokens: Number(settingsResult.data?.reward_trippy_tokens ?? 0) },
    summary: {
      total: invitedProfiles.length,
      qualified: (referralRows.data ?? []).length,
      rewarded: (referralRows.data ?? []).filter((item) => item.status === "rewarded").length,
    },
    referrals: invitedProfiles.map((invited) => {
      const record = referralMap.get(invited.x_user_id);
      return {
        username: invited.x_username ?? "Trippy member",
        joinedAt: invited.created_at,
        qualifiedAt: record?.qualified_at ?? null,
        status: record?.status ?? (invited.onboarding_completed_at ? "processing" : "pending"),
        rewardUsdt: Number(record?.reward_usdt ?? 0),
        rewardTokens: Number(record?.reward_trippy_tokens ?? 0),
      };
    }),
    leaderboard: rankedIds.map((id, index) => ({ rank: index + 1, username: rankedMap.get(id) ?? "Trippy member", referrals: counts.get(id) ?? 0, isYou: id === xUserId })),
  }, { headers: { "Cache-Control": "private, no-store" } });
}