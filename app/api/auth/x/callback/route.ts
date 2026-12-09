import { createHash, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createSession, SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth-session";
import { encryptProviderToken, X_STATE_COOKIE, X_VERIFIER_COOKIE } from "@/lib/x-oauth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { calculateInitialXScore } from "@/lib/x-score";

export const runtime = "nodejs";
const REFERRAL_COOKIE = "trippy_referral";

function safeEqual(a: string, b: string) {
  const left = createHash("sha256").update(a).digest();
  const right = createHash("sha256").update(b).digest();
  return timingSafeEqual(left, right);
}

function clearOAuthCookies(response: NextResponse) {
  response.cookies.set(X_STATE_COOKIE, "", { path: "/", maxAge: 0 });
  response.cookies.set(X_VERIFIER_COOKIE, "", { path: "/", maxAge: 0 });
  response.cookies.set(REFERRAL_COOKIE, "", { path: "/", maxAge: 0 });
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const returnedState = url.searchParams.get("state");
  const providerError = url.searchParams.get("error");
  const expectedState = request.cookies.get(X_STATE_COOKIE)?.value;
  const verifier = request.cookies.get(X_VERIFIER_COOKIE)?.value;

  if (providerError) {
    const response = NextResponse.redirect(new URL("/login?error=x_authorization_denied", request.url));
    clearOAuthCookies(response);
    return response;
  }
  if (!code || !returnedState || !expectedState || !verifier || !safeEqual(returnedState, expectedState)) {
    const response = NextResponse.redirect(new URL("/login?error=invalid_oauth_state", request.url));
    clearOAuthCookies(response);
    return response;
  }

  try {
    const tokenResponse = await fetch("https://api.twitter.com/2/oauth2/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Basic ${Buffer.from(`${process.env.X_CLIENT_ID}:${process.env.X_CLIENT_SECRET}`).toString("base64")}`,
      },
      body: new URLSearchParams({
        code,
        grant_type: "authorization_code",
        client_id: process.env.X_CLIENT_ID!,
        redirect_uri: process.env.X_REDIRECT_URI!,
        code_verifier: verifier,
      }),
      cache: "no-store",
    });
    if (!tokenResponse.ok) throw new Error("X token exchange failed.");
    const tokenData = await tokenResponse.json() as {
      access_token: string; refresh_token?: string; expires_in?: number; scope?: string;
    };
    if (!tokenData.access_token) throw new Error("X did not return an access token.");

    const profileResponse = await fetch("https://api.twitter.com/2/users/me?user.fields=profile_image_url,public_metrics,created_at,username,name", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
      cache: "no-store",
    });
    if (!profileResponse.ok) throw new Error("Could not retrieve the X profile.");
    const profilePayload = await profileResponse.json() as {
      data?: { id: string; username: string; name: string; profile_image_url?: string; created_at?: string; public_metrics?: { followers_count?: number; following_count?: number; tweet_count?: number; listed_count?: number; like_count?: number } };
    };
    const profile = profilePayload.data;
    if (!profile?.id || !profile.username) throw new Error("X returned an incomplete profile.");

    const supabase = getSupabaseAdmin();
    const { data: existingProfile, error: lookupError } = await supabase.from("trippy_profiles")
      .select("score_calculated_at, onboarding_completed_at, referred_by_x_user_id")
      .eq("x_user_id", profile.id).maybeSingle();
    if (lookupError) throw new Error("Could not check the existing Trippy profile.");

    let referredBy: string | null = null;
    const referralCode = request.cookies.get(REFERRAL_COOKIE)?.value?.trim().toUpperCase();
    if (!existingProfile && referralCode && /^[A-Z0-9]{6,16}$/.test(referralCode)) {
      const { data: referrer, error: referralLookupError } = await supabase.from("trippy_profiles")
        .select("x_user_id").eq("referral_code", referralCode).maybeSingle();
      if (referralLookupError) throw new Error("Could not validate the referral code.");
      if (referrer && referrer.x_user_id !== profile.id) referredBy = referrer.x_user_id;
    }

    const initialScore = existingProfile?.score_calculated_at ? null : calculateInitialXScore(profile);
    const profileUpdate = {
      x_user_id: profile.id,
      x_username: profile.username,
      display_name: profile.name ?? profile.username,
      avatar_url: profile.profile_image_url ?? null,
      x_access_token_encrypted: encryptProviderToken(tokenData.access_token),
      x_refresh_token_encrypted: tokenData.refresh_token ? encryptProviderToken(tokenData.refresh_token) : null,
      x_token_expires_at: tokenData.expires_in ? new Date(Date.now() + tokenData.expires_in * 1000).toISOString() : null,
      last_x_connected_at: new Date().toISOString(),
      x_created_at: profile.created_at ?? null,
      x_metrics: profile.public_metrics ?? {},
      ...(!existingProfile && referredBy ? { referred_by_x_user_id: referredBy } : {}),
      ...(initialScore ? { score: initialScore.score, score_breakdown: initialScore.breakdown, estimated_usdt: initialScore.estimated_usdt, estimated_trippy_tokens: initialScore.estimated_trippy_tokens, score_calculated_at: new Date().toISOString() } : {}),
    };
    const { error } = await supabase.from("trippy_profiles").upsert(profileUpdate, { onConflict: "x_user_id" });
    if (error) throw new Error("Could not save the Trippy account.");

    // Bind pre-approved admin handles to the immutable X user ID returned by OAuth.
    // Existing bindings are never reassigned to a different X account.
    const normalizedUsername = profile.username.toLowerCase();
    const { data: adminEntry, error: adminLookupError } = await supabase
      .from("trippy_admin_allowlist")
      .select("x_username, x_user_id, is_active")
      .eq("x_username", normalizedUsername)
      .eq("is_active", true)
      .maybeSingle();
    if (adminLookupError) {
      // Keep ordinary X sign-in available while the Phase 8 migration is being applied.
      console.error("Trippy admin allowlist lookup unavailable:", adminLookupError);
    }
    if (!adminLookupError && adminEntry && (!adminEntry.x_user_id || adminEntry.x_user_id === profile.id)) {
      const { error: adminBindError } = await supabase
        .from("trippy_admin_allowlist")
        .update({ x_user_id: profile.id, bound_at: new Date().toISOString() })
        .eq("x_username", normalizedUsername)
        .or(`x_user_id.is.null,x_user_id.eq.${profile.id}`);
      if (adminBindError) console.error("Trippy admin account binding failed:", adminBindError);
    }

    const session = await createSession(profile.id);
    const response = NextResponse.redirect(new URL(existingProfile?.onboarding_completed_at ? "/dashboard?welcome=1" : "/onboarding", request.url));
    response.cookies.set(SESSION_COOKIE, session, sessionCookieOptions);
    clearOAuthCookies(response);
    return response;
  } catch (error) {
    console.error("Trippy X OAuth callback failed:", error);
    const response = NextResponse.redirect(new URL("/login?error=connection_failed", request.url));
    clearOAuthCookies(response);
    return response;
  }
}
