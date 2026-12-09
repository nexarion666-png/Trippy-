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
  const [mineResult, settingsResult, allResult] = await Promise.all([
    db.from("trippy_referrals").select("referred_x_user_id, status, qualified_at, rewarded_at, reward_usdt, reward_trippy_tokens").eq("referrer_x_user_id", xUserId).order("qualified_at", { ascending: false }),
    db.from("trippy_referral_settings").select("reward_usdt, reward_trippy_tokens").eq("id", true).maybeSingle(),
    db.from("trippy_referrals").select("referrer_x_user_id, status").in("status", ["qualified", "rewarded"]).limit(5000),
  ]);
  if (mineResult.error || settingsResult.error || allResult.error) return NextResponse.json({ error: "Unable to load referral activity." }, { status: 500 });
  const referrals = mineResult.data ?? [];
  const referredIds = referrals.map((item) => item.referred_x_user_id);
  const referredProfiles = referredIds.length ? await db.from("trippy_profiles").select("x_user_id, x_username, created_at").in("x_user_id", referredIds) : { data: [], error: null };
  if (referredProfiles.error) return NextResponse.json({ error: "Unable to load invited member details." }, { status: 500 });
  const referredMap = new Map((referredProfiles.data ?? []).map((item) => [item.x_user_id, item]));
  const counts = new Map<string, number>();
  for (const item of allResult.data ?? []) counts.set(item.referrer_x_user_id, (counts.get(item.referrer_x_user_id) ?? 0) + 1);
  const rankedIds = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([id]) => id);
  const rankedProfiles = rankedIds.length ? await db.from("trippy_profiles").select("x_user_id, x_username").in("x_user_id", rankedIds) : { data: [], error: null };
  if (rankedProfiles.error) return NextResponse.json({ error: "Unable to load referral leaderboard." }, { status: 500 });
  const rankedMap = new Map((rankedProfiles.data ?? []).map((item) => [item.x_user_id, item.x_username]));
  return NextResponse.json({
    referralCode: profile.referral_code,
    referralLink: `${process.env.NEXT_PUBLIC_SITE_URL || "https://trippy.nexarion888.workers.dev"}/r/${profile.referral_code}`,
    rewardSettings: { usdt: Number(settingsResult.data?.reward_usdt ?? 0), tokens: Number(settingsResult.data?.reward_trippy_tokens ?? 0) },
    summary: { total: referrals.length, qualified: referrals.length, rewarded: referrals.filter((item) => item.status === "rewarded").length },
    referrals: referrals.map((item) => {
      const invited = referredMap.get(item.referred_x_user_id);
      return { username: invited?.x_username ?? "Trippy member", joinedAt: invited?.created_at ?? item.qualified_at, qualifiedAt: item.qualified_at, status: item.status, rewardUsdt: Number(item.reward_usdt ?? 0), rewardTokens: Number(item.reward_trippy_tokens ?? 0) };
    }),
    leaderboard: rankedIds.map((id, index) => ({ rank: index + 1, username: rankedMap.get(id) ?? "Trippy member", referrals: counts.get(id) ?? 0, isYou: id === xUserId })),
  }, { headers: { "Cache-Control": "private, no-store" } });
}