import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { createPkcePair, isXOAuthConfigured, X_STATE_COOKIE, X_VERIFIER_COOKIE } from "@/lib/x-oauth";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  if (!isXOAuthConfigured()) {
    return NextResponse.redirect(new URL("/login?error=auth_not_configured", request.url));
  }

  const state = randomBytes(32).toString("base64url");
  const { verifier, challenge } = createPkcePair();
  const params = new URLSearchParams({
    response_type: "code",
    client_id: process.env.X_CLIENT_ID!,
    redirect_uri: process.env.X_REDIRECT_URI!,
    // Additional read-only permissions for automatic Like and Follow quest checks.
    scope: "users.read tweet.read like.read follows.read offline.access",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
  });
  const response = NextResponse.redirect(`https://twitter.com/i/oauth2/authorize?${params.toString()}`);
  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 600,
  };
  response.cookies.set(X_STATE_COOKIE, state, cookieOptions);
  response.cookies.set(X_VERIFIER_COOKIE, verifier, cookieOptions);
  return response;
}
