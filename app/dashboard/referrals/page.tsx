import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentXUserId } from "@/lib/auth-session";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import DashboardNav from "../dashboard-nav";
import ReferralPanel from "./referral-panel";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export default async function ReferralsPage() {
  const id = await getCurrentXUserId();
  if (!id) redirect("/login");
  const { data } = await getSupabaseAdmin().from("trippy_profiles").select("onboarding_completed_at").eq("x_user_id", id).maybeSingle();
  if (!data?.onboarding_completed_at) redirect("/onboarding");
  return <main className="min-h-screen bg-[#f8f5f0] px-5 pt-10 pb-28 text-[#2b1a12]"><div className="mx-auto max-w-4xl"><Link href="/dashboard" className="text-sm font-bold text-[#9a6847]">← Dashboard</Link><h1 className="mt-5 text-3xl font-black">Referrals</h1><p className="mt-2 text-sm text-[#765b49]">Invite friends and track your successful referrals.</p><ReferralPanel /></div><DashboardNav active="referrals" /></main>;
}