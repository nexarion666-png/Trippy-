import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";
const REFERRAL_COOKIE = "trippy_referral";
export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const normalized = code.trim().toUpperCase();
  const destination = new URL("/login", request.url);
  if (!/^[A-Z0-9]{6,16}$/.test(normalized)) return NextResponse.redirect(destination);
  const response = NextResponse.redirect(destination);
  response.cookies.set(REFERRAL_COOKIE, normalized, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
  return response;
}