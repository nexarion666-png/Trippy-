import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { isXOAuthConfigured } from "@/lib/x-oauth";
import { redirect } from "next/navigation";
import { getCurrentXUserId } from "@/lib/auth-session";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

const messages: Record<string,string> = {
  auth_not_configured: "X sign-in is not configured yet. The developer app and server secrets must be added first.",
  x_authorization_denied: "X authorization was cancelled. You can try again whenever you are ready.",
  invalid_oauth_state: "Your sign-in session expired or could not be verified. Please try again.",
  connection_failed: "We could not complete X sign-in. Please try again in a moment.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; success?: string }> }) {
  const params = await searchParams;
  const xUserId = await getCurrentXUserId();
  if (xUserId) {
    const { data: profile } = await getSupabaseAdmin()
      .from("trippy_profiles")
      .select("onboarding_completed_at")
      .eq("x_user_id", xUserId)
      .maybeSingle();
    if (profile) redirect(profile.onboarding_completed_at ? "/dashboard" : "/onboarding");
  }
  const configured = isXOAuthConfigured();
  const message = params.error ? messages[params.error] ?? "Sign-in could not be completed." : null;
  return <main className="grid min-h-screen place-items-center bg-[#f8f5f0] px-5 py-12">
    <div className="w-full max-w-md rounded-[2rem] border border-teak-900/10 bg-white p-8 shadow-xl sm:p-10">
      <Link href="/" className="text-sm font-bold text-teak-600 hover:text-teak-900"><ArrowLeft className="mr-2 inline" size={15}/> Back home</Link>
      <div className="mt-9 flex items-center gap-3"><img src="/trippy-emblem.svg" alt="Trippy emblem" className="h-16 w-16 rounded-full"/><div><p className="text-xl font-black tracking-[.17em] text-teak-950">TRIPPY</p><p className="mt-1 text-[10px] font-bold tracking-[.4em] text-teak-600">A I R D R O P</p></div></div>
      <h1 className="mt-7 text-3xl font-black text-teak-950">Join Trippy</h1>
      <p className="mt-3 leading-7 text-teak-700">Connect your X account securely to begin the Trippy onboarding process.</p>
      {message && <div role="alert" className="mt-6 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-900">{message}</div>}
      {params.success === "connected" && <div role="status" className="mt-6 rounded-2xl border border-green-300 bg-green-50 p-4 text-sm text-green-900">Your X account is connected. Your Trippy session is active.</div>}
      {configured
        ? <Link href="/api/auth/x/start" className="mt-7 flex w-full items-center justify-center gap-3 rounded-full bg-teak-900 px-5 py-4 font-bold text-white transition hover:bg-teak-700">Continue with X</Link>
        : <div className="mt-7 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-900"><strong>Sign-in setup required.</strong><br/>The X OAuth application and Supabase database are not configured yet. The sign-in route will activate once the required server environment variables and database migration are in place.</div>}
      <p className="mt-5 flex items-center justify-center gap-2 text-xs text-teak-500"><ShieldCheck size={14}/> Trippy never asks for your X password.</p>
      <p className="mt-8 text-center text-xs leading-5 text-teak-500">By continuing, you agree to Trippy's <Link className="underline" href="/terms">Terms</Link> and <Link className="underline" href="/privacy">Privacy Policy</Link>.</p>
    </div>
  </main>;
}
