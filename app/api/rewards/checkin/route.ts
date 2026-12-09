import { NextResponse } from "next/server";
import { getCurrentXUserId } from "@/lib/auth-session";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";

export async function POST() {
  const xUserId = await getCurrentXUserId();
  if (!xUserId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const supabase = getSupabaseAdmin();
  const { data: onboarding } = await supabase.from("trippy_profiles").select("onboarding_completed_at").eq("x_user_id", xUserId).maybeSingle();
  if (!onboarding?.onboarding_completed_at) return NextResponse.json({ error: "Complete onboarding first." }, { status: 403 });

  const { data, error } = await supabase
    .rpc("trippy_claim_daily_checkin", { p_x_user_id: xUserId })
    .single();

  if (error) {
    const message = error.message.includes("not configured")
      ? "Daily check-in rewards are not active yet."
      : error.message.includes("not found")
        ? "Your Trippy profile could not be found."
        : "Unable to process daily check-in.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  return NextResponse.json(data, { headers: { "Cache-Control": "private, no-store" } });
}
