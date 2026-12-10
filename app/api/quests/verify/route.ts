import { NextRequest, NextResponse } from "next/server";
import { getCurrentXUserId } from "@/lib/auth-session";
import { decryptProviderToken, encryptProviderToken } from "@/lib/x-oauth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type XPage = { data?: Array<{ id: string }>; meta?: { next_token?: string }; errors?: Array<{ message?: string }> };

async function getValidAccessToken(xUserId: string) {
  const db = getSupabaseAdmin();
  const { data: profile, error } = await db.from("trippy_profiles")
    .select("x_access_token_encrypted,x_refresh_token_encrypted,x_token_expires_at")
    .eq("x_user_id", xUserId).maybeSingle();
  if (error || !profile?.x_access_token_encrypted) throw new Error("Reconnect your X account to verify this task.");

  const expiresAt = profile.x_token_expires_at ? new Date(profile.x_token_expires_at).getTime() : 0;
  if (expiresAt > Date.now() + 120_000) return decryptProviderToken(profile.x_access_token_encrypted);
  if (!profile.x_refresh_token_encrypted) throw new Error("Your X connection has expired. Reconnect X to continue.");

  const refreshToken = decryptProviderToken(profile.x_refresh_token_encrypted);
  const refreshed = await fetch("https://api.x.com/2/oauth2/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${Buffer.from(`${process.env.X_CLIENT_ID}:${process.env.X_CLIENT_SECRET}`).toString("base64")}`,
    },
    body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: refreshToken, client_id: process.env.X_CLIENT_ID! }),
    cache: "no-store",
  });
  if (!refreshed.ok) throw new Error("Your X connection needs to be renewed. Reconnect X and try again.");
  const tokens = await refreshed.json() as { access_token?: string; refresh_token?: string; expires_in?: number };
  if (!tokens.access_token) throw new Error("X did not return a renewed access token.");
  const update = await db.from("trippy_profiles").update({
    x_access_token_encrypted: encryptProviderToken(tokens.access_token),
    ...(tokens.refresh_token ? { x_refresh_token_encrypted: encryptProviderToken(tokens.refresh_token) } : {}),
    x_token_expires_at: tokens.expires_in ? new Date(Date.now() + tokens.expires_in * 1000).toISOString() : null,
  }).eq("x_user_id", xUserId);
  if (update.error) throw new Error("Could not safely update your X connection. Please reconnect X.");
  return tokens.access_token;
}

async function xGet(url: URL, accessToken: string): Promise<XPage> {
  const response = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" });
  const payload = await response.json().catch(() => ({})) as XPage;
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error("X did not authorize this check. Reconnect X and approve the Like and Follow permissions. If it continues, your X API plan may not include this endpoint.");
    }
    if (response.status === 429) throw new Error("X has temporarily rate-limited verification. Please try again later.");
    throw new Error("X could not verify this task right now. Please try again later.");
  }
  return payload;
}

async function containsId(endpoint: string, accessToken: string, targetId: string, pageSize: number) {
  let paginationToken: string | undefined;
  for (let page = 0; page < 10; page++) {
    const url = new URL(endpoint);
    url.searchParams.set("max_results", String(pageSize));
    if (paginationToken) url.searchParams.set("pagination_token", paginationToken);
    const result = await xGet(url, accessToken);
    if ((result.data ?? []).some((item) => item.id === targetId)) return true;
    paginationToken = result.meta?.next_token;
    if (!paginationToken) break;
  }
  return false;
}

function getXHost(url: URL) {
  return ["x.com", "www.x.com", "twitter.com", "www.twitter.com"].includes(url.hostname.toLowerCase());
}

export async function POST(request: NextRequest) {
  const xUserId = await getCurrentXUserId();
  if (!xUserId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => null) as { questId?: unknown } | null;
  if (typeof body?.questId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.questId)) {
    return NextResponse.json({ error: "A valid quest is required." }, { status: 400 });
  }

  const db = getSupabaseAdmin();
  const [{ data: quest, error: questError }, { data: userQuest, error: progressError }] = await Promise.all([
    db.from("trippy_quests").select("id,task_url,verification_type,is_active,starts_at,ends_at").eq("id", body.questId).maybeSingle(),
    db.from("trippy_user_quests").select("opened_at,status").eq("x_user_id", xUserId).eq("quest_id", body.questId).maybeSingle(),
  ]);
  if (questError || progressError) return NextResponse.json({ error: "Could not load this quest for verification." }, { status: 500 });
  if (!quest || !quest.is_active || !quest.task_url || !["x_like", "x_follow"].includes(quest.verification_type) ||
      (quest.starts_at && new Date(quest.starts_at).getTime() > Date.now()) ||
      (quest.ends_at && new Date(quest.ends_at).getTime() <= Date.now())) {
    return NextResponse.json({ error: "This is not an active automatic X verification quest." }, { status: 400 });
  }
  if (!userQuest?.opened_at) return NextResponse.json({ error: "Open the task link first, then verify it." }, { status: 400 });
  if (["claimed", "approved"].includes(userQuest.status)) return NextResponse.json({ error: "This quest has already been completed." }, { status: 409 });

  let taskUrl: URL;
  try { taskUrl = new URL(quest.task_url); } catch { return NextResponse.json({ error: "The task link is not a valid URL." }, { status: 400 }); }
  if (!getXHost(taskUrl)) return NextResponse.json({ error: "Automatic X verification requires an x.com or twitter.com task link." }, { status: 400 });

  try {
    const accessToken = await getValidAccessToken(xUserId);
    let verified = false;
    if (quest.verification_type === "x_like") {
      const match = taskUrl.pathname.match(/^\/(?:[^/]+)\/status\/(\d+)(?:\/|$)/);
      if (!match) return NextResponse.json({ error: "For an X Like quest, use a direct X post link." }, { status: 400 });
      verified = await containsId(`https://api.x.com/2/users/${encodeURIComponent(xUserId)}/liked_tweets`, accessToken, match[1], 100);
    } else {
      const username = taskUrl.pathname.split("/").filter(Boolean)[0]?.replace(/^@/, "");
      if (!username || /^(home|explore|search|notifications|messages|i|settings)$/i.test(username)) {
        return NextResponse.json({ error: "For an X Follow quest, use the target account's profile link." }, { status: 400 });
      }
      const lookupResponse = await fetch(`https://api.x.com/2/users/by/username/${encodeURIComponent(username)}`, { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" });
      const lookup = await lookupResponse.json().catch(() => ({})) as {
        data?: { id?: string };
        errors?: Array<{ detail?: string; title?: string; message?: string }>;
        title?: string;
        detail?: string;
        error?: string;
      };
      if (!lookupResponse.ok) {
        console.error("X target account lookup failed:", {
          status: lookupResponse.status,
          username,
          body: lookup,
        });
        if (lookupResponse.status === 401 || lookupResponse.status === 403) {
          throw new Error("X denied the account lookup. Reconnect X and approve the requested permissions. If it continues, check that your X Developer app has access to the User Lookup endpoint.");
        }
        if (lookupResponse.status === 404) {
          throw new Error(`X could not find @${username}. Check that the task link points to the correct, public X username.`);
        }
        if (lookupResponse.status === 429) {
          throw new Error("X has rate-limited account lookup. Wait a little and try again.");
        }
        if (lookupResponse.status === 402) {
          throw new Error("X has blocked the lookup because the Developer account may have reached its usage or credit limit. Check the X Developer Console billing and usage.");
        }
        if (lookupResponse.status >= 500) {
          throw new Error("X's account lookup service is temporarily unavailable. Please try again shortly.");
        }
        const detail = lookup.errors?.[0]?.detail ?? lookup.errors?.[0]?.title ?? lookup.detail ?? lookup.error ?? lookup.title;
        throw new Error(detail ? `X account lookup failed: ${detail}` : `X account lookup failed (HTTP ${lookupResponse.status}). Check the task link and X API access.`);
      }
      const targetId = lookup.data?.id;
      if (!targetId) {
        const detail = lookup.errors?.[0]?.detail ?? lookup.errors?.[0]?.title;
        throw new Error(detail ? `X could not resolve @${username}: ${detail}` : `X returned no account ID for @${username}. Check the task link.`);
      }
      verified = await containsId(`https://api.x.com/2/users/${encodeURIComponent(xUserId)}/following`, accessToken, targetId, 1000);
    }

    if (!verified) return NextResponse.json({ verified: false, error: "X has not recorded this Like or Follow yet. Complete the task on X, wait a moment, and try again." }, { status: 400 });
    const { data, error } = await db.rpc("trippy_complete_quest", { p_x_user_id: xUserId, p_quest_id: body.questId });
    if (error) {
      console.error("Verified X quest reward failed:", error);
      return NextResponse.json({ error: "X verified the task, but Trippy could not credit the reward. Please contact support." }, { status: 500 });
    }
    const result = Array.isArray(data) ? data[0] : data;
    return NextResponse.json({ verified: true, ...(result ?? { completed: true }) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "X verification failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
