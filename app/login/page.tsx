import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export default function LoginPage() {
  return <main className="grid min-h-screen place-items-center bg-[#f8f5f0] px-5 py-12">
    <div className="w-full max-w-md rounded-[2rem] border border-teak-900/10 bg-white p-8 shadow-xl sm:p-10">
      <Link href="/" className="text-sm font-bold text-teak-600 hover:text-teak-900"><ArrowLeft className="mr-2 inline" size={15}/> Back home</Link>
      <div className="mt-9 flex items-center gap-3"><img src="/trippy-emblem.svg" alt="Trippy emblem" className="h-16 w-16 rounded-full"/><div><p className="text-xl font-black tracking-[.17em] text-teak-950">TRIPPY</p><p className="mt-1 text-[10px] font-bold tracking-[.4em] text-teak-600">A I R D R O P</p></div></div>
      <h1 className="mt-7 text-3xl font-black text-teak-950">Join Trippy</h1>
      <p className="mt-3 leading-7 text-teak-700">Sign in with your X account to begin the Trippy onboarding process.</p>
      <div className="mt-8 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-900"><strong>Sign-in setup required.</strong><br/>X OAuth is not connected yet. The secure sign-in button will be enabled after the X developer application, callback URL and credentials are configured.</div>
      <button disabled className="mt-6 flex w-full cursor-not-allowed items-center justify-center gap-3 rounded-full bg-teak-900 px-5 py-4 font-bold text-white opacity-50">Continue with X</button>
      <p className="mt-5 flex items-center justify-center gap-2 text-xs text-teak-500"><ShieldCheck size={14}/> Your X password is never shared with Trippy.</p>
      <p className="mt-8 text-center text-xs leading-5 text-teak-500">By continuing, you agree to Trippy's <Link className="underline" href="/terms">Terms</Link> and <Link className="underline" href="/privacy">Privacy Policy</Link>.</p>
    </div>
  </main>;
}