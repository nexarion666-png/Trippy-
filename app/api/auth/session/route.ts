import { NextResponse } from "next/server";
import { getCurrentXUserId } from "@/lib/auth-session";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";

export async function GET() {
  const xUserId = await getCurrentXUserId();
  if (!xUserId) return NextResponse.json({ authenticated: false }, { status: 401 });
  try {
    const { data, error } = await getSupabaseAdmin()
      .from("trippy_profiles")
      .select("x_user_id,x_username,display_name,avatar_url,created_at")
      .eq("x_user_id", xUserId)
      .maybeSingle();
    if (error || !data) return NextResponse.json({ authenticated: false }, { status: 401 });
    return NextResponse.json({ authenticated: true, user: data }, {
      headers: { "Cache-Control": "private, no-store, max-age=0" },
    });
  } catch {
    return NextResponse.json({ authenticated: false }, { status: 503 });
  }
}
