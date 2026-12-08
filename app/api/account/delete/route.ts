import { NextResponse } from "next/server";
import { getCurrentXUserId, SESSION_COOKIE } from "@/lib/auth-session";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";

export async function DELETE() {
  const xUserId = await getCurrentXUserId();
  if (!xUserId) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  try {
    const { error } = await getSupabaseAdmin().from("trippy_profiles").delete().eq("x_user_id", xUserId);
    if (error) throw error;
    const response = NextResponse.json({ deleted: true });
    response.cookies.set(SESSION_COOKIE, "", { path: "/", maxAge: 0, httpOnly: true, sameSite: "lax" });
    return response;
  } catch {
    return NextResponse.json({ error: "Account deletion is temporarily unavailable." }, { status: 503 });
  }
}
