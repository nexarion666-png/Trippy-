import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentXUserId } from "@/lib/auth-session";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { ArrowRight, ArrowUpRight, ShieldCheck, Sparkles, Users, Zap, Menu } from "lucide-react";

const steps = [
  { n: "01", title: "Connect your X account", body: "Sign in securely with X. Your public profile details help create your Trippy identity." },
  { n: "02", title: "Confirm your account", body: "Complete the required onboarding actions before entering your personal dashboard." },
  { n: "03", title: "Explore and earn", body: "Take part in one-time quests, invite friends and build your Trippy rewards." },
];

function Brand({large=false}:{large?:boolean}) {
  return <Link href="/" aria-label="Trippy Airdrop home" className="inline-flex items-center gap-3">
    <img src="/trippy-emblem.svg" alt="" className={large ? "h-12 w-12 rounded-full shadow-lg" : "h-10 w-10 rounded-full shadow-md"} />
    <span className="leading-none"><span className={large ? "block text-xl font-black tracking-[.17em] text-teak-950" : "block text-lg font-black tracking-[.17em] text-teak-950"}>TRIPPY</span><span className="mt-1 block text-[9px] font-bold tracking-[.42em] text-teak-600">A I R D R O P</span></span>
  </Link>;
}

export default async function Home() {
  // Returning members with a valid X session should bypass the public welcome page.
  const xUserId = await getCurrentXUserId();
  if (xUserId) {
    const { data: profile } = await getSupabaseAdmin()
      .from("trippy_profiles")
      .select("onboarding_completed_at")
      .eq("x_user_id", xUserId)
      .maybeSingle();
    if (profile) redirect(profile.onboarding_completed_at ? "/dashboard" : "/onboarding");
  }

  return (
    <main className="min-h-screen overflow-hidden">
      <header className="relative z-20 mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8 sm:py-5">
        <Brand />
        <nav className="hidden items-center gap-8 text-sm font-semibold text-teak-800 md:flex" aria-label="Main navigation">
          <a href="#how-it-works" className="transition hover:text-teak-500">How it works</a>
          <Link href="/docs" className="transition hover:text-teak-500">Docs</Link>
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/login" className="inline-flex items-center gap-2 rounded-full bg-teak-900 px-4 py-3 text-sm font-bold text-white transition hover:bg-teak-700 sm:px-5">Join Trippy <ArrowUpRight size={16} /></Link>
          <details className="group relative md:hidden">
            <summary aria-label="Open navigation menu" className="grid h-11 w-11 cursor-pointer list-none place-items-center rounded-full border border-teak-900/15 bg-white text-teak-900 shadow-sm [&::-webkit-details-marker]:hidden"><Menu size={19}/></summary>
            <nav aria-label="Mobile navigation" className="absolute right-0 top-14 w-56 rounded-2xl border border-teak-900/10 bg-[#fffdf9] p-2 shadow-2xl">
              <a href="#how-it-works" className="block rounded-xl px-4 py-3 text-sm font-semibold text-teak-900 hover:bg-teak-100">How it works</a>
              <Link href="/docs" className="block rounded-xl px-4 py-3 text-sm font-semibold text-teak-900 hover:bg-teak-100">Documentation</Link>
              <Link href="/terms" className="block rounded-xl px-4 py-3 text-sm font-semibold text-teak-900 hover:bg-teak-100">Terms of Service</Link>
              <Link href="/privacy" className="block rounded-xl px-4 py-3 text-sm font-semibold text-teak-900 hover:bg-teak-100">Privacy Policy</Link>
            </nav>
          </details>
        </div>
      </header>

      <section className="px-4 pb-14 pt-3 sm:px-8 sm:pb-20">
        <div className="hero-glow grain relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] px-6 py-14 text-white shadow-2xl sm:px-12 sm:py-20 lg:px-20 lg:py-24">
          <div className="pointer-events-none absolute -right-24 top-8 h-80 w-80 rounded-full border border-white/10 sm:right-8 sm:h-[32rem] sm:w-[32rem]"/>
          <div className="pointer-events-none absolute -right-8 top-24 h-64 w-64 rounded-full border border-teak-300/20 sm:right-24 sm:h-80 sm:w-80"/>
          <div className="relative max-w-2xl">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-teak-300/30 bg-white/5 px-4 py-2 text-xs font-bold uppercase tracking-[.2em] text-teak-100"><Sparkles size={14}/> Your reputation. Your rewards.</div>
            <h1 className="text-5xl font-black leading-[1.04] tracking-tight sm:text-7xl">Make your <span className="text-teak-300">presence</span> count.</h1>
            <p className="mt-7 max-w-xl text-base leading-8 text-white/75 sm:text-lg">Trippy turns your X presence into a starting point for rewards. Connect your account, confirm your profile and take part in the community.</p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link href="/login" className="inline-flex items-center justify-center gap-3 rounded-full bg-teak-100 px-7 py-4 font-extrabold text-teak-950 transition hover:bg-white">Join Trippy <ArrowRight size={18}/></Link>
              <Link href="/docs" className="inline-flex items-center justify-center rounded-full border border-white/25 px-7 py-4 font-bold text-white transition hover:bg-white/10">Read the docs</Link>
            </div>
            <p className="mt-5 text-xs leading-5 text-white/45">X sign-in and reward features will activate after their secure integrations are configured.</p>
          </div>
          <div className="relative mt-14 grid max-w-2xl grid-cols-3 gap-2 sm:mt-20 sm:gap-3">
            <div className="rounded-2xl border border-white/10 bg-white/[.07] p-3 backdrop-blur sm:p-4"><Users className="mb-3 text-teak-300" size={20}/><p className="text-sm font-bold">Community</p><p className="mt-1 text-xs text-white/50">Grow together</p></div>
            <div className="rounded-2xl border border-white/10 bg-white/[.07] p-3 backdrop-blur sm:p-4"><Zap className="mb-3 text-teak-300" size={20}/><p className="text-sm font-bold">Quests</p><p className="mt-1 text-xs text-white/50">One-time tasks</p></div>
            <div className="rounded-2xl border border-white/10 bg-white/[.07] p-3 backdrop-blur sm:p-4"><ShieldCheck className="mb-3 text-teak-300" size={20}/><p className="text-sm font-bold">Fair play</p><p className="mt-1 text-xs text-white/50">Verified actions</p></div>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="mx-auto max-w-7xl scroll-mt-8 px-5 py-14 sm:px-8 sm:py-20">
        <div className="max-w-xl"><p className="text-xs font-black uppercase tracking-[.25em] text-teak-600">The journey</p><h2 className="mt-4 text-3xl font-black tracking-tight text-teak-950 sm:text-5xl">Three steps into Trippy.</h2><p className="mt-4 leading-7 text-teak-700">A simple onboarding flow gets every member set up before the dashboard opens.</p></div>
        <div className="mt-12 grid gap-5 md:grid-cols-3">{steps.map(step=><article key={step.n} className="rounded-3xl border border-teak-900/10 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"><span className="text-sm font-black tracking-widest text-teak-500">{step.n}</span><h3 className="mt-8 text-xl font-extrabold text-teak-950">{step.title}</h3><p className="mt-3 leading-7 text-teak-700">{step.body}</p></article>)}</div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-16 sm:px-8 sm:pb-20">
        <div className="flex flex-col justify-between gap-6 rounded-3xl bg-teak-100 p-8 sm:flex-row sm:items-center sm:p-12">
          <div><p className="text-xs font-black uppercase tracking-[.22em] text-teak-600">Start here</p><h2 className="mt-3 text-3xl font-black text-teak-950">Ready to join the journey?</h2><p className="mt-2 text-teak-700">Explore the docs or begin your Trippy onboarding.</p></div>
          <Link href="/login" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-teak-900 px-7 py-4 font-bold text-white hover:bg-teak-700">Join Trippy <ArrowRight size={17}/></Link>
        </div>
      </section>

      <footer className="border-t border-teak-900/10 bg-[#f4eee5] px-5 py-8 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <Brand />
          <div className="flex flex-wrap gap-x-6 gap-y-3 text-sm text-teak-600"><Link href="/docs" className="hover:text-teak-900">Docs</Link><Link href="/terms" className="hover:text-teak-900">Terms</Link><Link href="/privacy" className="hover:text-teak-900">Privacy</Link></div>
          <p className="text-xs text-teak-500">© {new Date().getFullYear()} Trippy Airdrop. All rights reserved.</p>
        </div>
      </footer>
    </main>
  );
}