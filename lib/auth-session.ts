import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export const SESSION_COOKIE = "trippy_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

function sessionKey() {
  const secret = process.env.APP_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("APP_SESSION_SECRET must be configured with at least 32 characters.");
  }
  return new TextEncoder().encode(secret);
}

export async function createSession(xUserId: string) {
  return new SignJWT({ provider: "x" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(xUserId)
    .setIssuer("trippy")
    .setAudience("trippy-web")
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(sessionKey());
}

export async function readSession(token: string) {
  const { payload } = await jwtVerify(token, sessionKey(), {
    issuer: "trippy",
    audience: "trippy-web",
    algorithms: ["HS256"],
  });
  if (typeof payload.sub !== "string" || payload.provider !== "x") {
    throw new Error("Invalid session.");
  }
  return { xUserId: payload.sub };
}

export async function getCurrentXUserId() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { xUserId } = await readSession(token);
    const { data: profile, error } = await getSupabaseAdmin()
      .from("trippy_profiles")
      .select("is_suspended")
      .eq("x_user_id", xUserId)
      .maybeSingle();
    if (error) {
      // Preserve existing sign-in while the admin-controls migration is being applied.
      if ((error as { code?: string }).code === "42703") return xUserId;
      return null;
    }
    if (!profile || profile.is_suspended) return null;
    return xUserId;
  } catch {
    return null;
  }
}

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_TTL_SECONDS,
};
