import Link from "next/link";
import { ArrowRight, ArrowUpRight, CheckCircle2, ShieldCheck, Sparkles, Users, Zap } from "lucide-react";

const steps = [
  { n: "01", title: "Connect your X account", body: "Sign in securely with X. Your public profile details help create your Trippy identity." },
  { n: "02", title: "Confirm your account", body: "Complete the required onboarding actions before entering your personal dashboard." },
  { n: "03", title: "Explore and earn", body: "Take part in one-time quests, invite friends and build your Trippy rewards." },
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden">
      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <Link href="/" className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-teak-900 text-lg font-black text-teak-100 shadow-lg">T</span>
          <span className="text-xl font-black tracking-[.16em] text-teak-950">TRIPPY</span>
        </Link>
        <nav className="hidden items-center gap-8 text-sm font-semibold text-teak-800 md:flex">
          <a href="#how-it-works" className="hover:text-teak-500">How it works</a>
          <Link href="/docs" className="hover:text-teak-500">Docs</Link>
        </nav>
        <Link href="/login" className="inline-flex items-center gap-2 rounded-full bg-teak-900 px-5 py-3 text-sm font-bold text-white transition hover:bg-teak-700">
          Join Trippy <ArrowUpRight size={16} />
        </Link>
      </header>

      <section className="px-4 pb-16 pt-5 sm:px-8 sm:pb-24">
        <div className="hero-glow grain relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] px-6 py-16 text-white shadow-2xl sm:px-12 sm:py-24 lg:px-20">
          <div className="absolute -right-20 top-10 h-80 w-80 rounded-full border border-white/10 sm:right-10 sm:h-[28rem] sm:w-[28rem]" />
          <div className="absolute -right-5 top-24 h-64 w-64 rounded-full border border-teak-300/20 sm:right-24 sm:h-80 sm:w-80" />
          <div className="relative max-w-2xl">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-teak-300/30 bg-white/5 px-4 py-2 text-xs font-bold uppercase tracking-[.2em] text-teak-100">
              <Sparkles size={14} /> Your reputation. Your rewards.
            </div>
            <h1 className="text-5xl font-black leading-[1.04] tracking-tight sm:text-7xl">Make your <span className="text-teak-300">presence</span> count.</h1>
            <p className="mt-7 max-w-xl text-base leading-8 text-white/75 sm:text-lg">Trippy turns your X presence into a starting point for rewards. Connect your account, confirm your profile and take part in the community.</p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link href="/login" className="inline-flex items-center justify-center gap-3 rounded-full bg-teak-100 px-7 py-4 font-extrabold text-teak-950 transition hover:bg-white">Join Trippy <ArrowRight size={18} /></Link>
              <Link href="/docs" className="inline-flex items-center justify-center rounded-full border border-white/25 px-7 py-4 font-bold text-white transition hover:bg-white/10">Read the docs</Link>
            </div>
            <p className="mt-5 text-xs text-white/45">X sign-in and reward features will activate after their secure integrations are configured.</p>
          </div>
          <div className="relative mt-16 grid max-w-2xl grid-cols-3 gap-3 sm:mt-20">
            <div className="rounded-2xl border border-white/10 bg-white/[.07] p-4 backdrop-blur"><Users className="mb-3 text-teak-300" size={20}/><p className="text-sm font-bold">Community</p><p className="mt-1 text-xs text-white/50">Grow together</p></div>
            <div className="rounded-2xl border border-white/10 bg-white/[.07] p-4 backdrop-blur"><Zap className="mb-3 text-teak-300" size={20}/><p className="text-sm font-bold">Quests</p><p className="mt-1 text-xs text-white/50">One-time tasks</p></div>
            <div className="rounded-2xl border border-white/10 bg-white/[.07] p-4 backdrop-blur"><ShieldCheck className="mb-3 text-teak-300" size={20}/><p className="text-sm font-bold">Fair play</p><p className="mt-1 text-xs text-white/50">Verified actions</p></div>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-20">
        <div className="max-w-xl">
          <p className="text-xs font-black uppercase tracking-[.25em] text-teak-600">The journey</p>
          <h2 className="mt-4 text-3xl font-black tracking-tight text-teak-950 sm:text-5xl">Three steps into Trippy.</h2>
          <p className="mt-4 leading-7 text-teak-700">A simple onboarding flow gets every member set up before the dashboard opens.</p>
        </div>
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {steps.map((step) => <article key={step.n} className="rounded-3xl border border-teak-900/10 bg-white p-7 shadow-sm">
            <span className="text-sm font-black tracking-widest text-teak-500">{step.n}</span>
            <h3 className="mt-8 text-xl font-extrabold text-teak-950">{step.title}</h3>
            <p className="mt-3 leading-7 text-teak-700">{step.body}</p>
          </article>)}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-20 sm:px-8">
        <div className="flex flex-col justify-between gap-6 rounded-3xl bg-teak-100 p-8 sm:flex-row sm:items-center sm:p-12">
          <div><p className="text-xs font-black uppercase tracking-[.22em] text-teak-600">Start here</p><h2 className="mt-3 text-3xl font-black text-teak-950">Ready to join the journey?</h2><p className="mt-2 text-teak-700">Explore the docs or begin your Trippy onboarding.</p></div>
          <Link href="/login" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-teak-900 px-7 py-4 font-bold text-white hover:bg-teak-700">Join Trippy <ArrowRight size={17}/></Link>
        </div>
      </section>

      <footer className="border-t border-teak-900/10 px-5 py-8 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 text-sm text-teak-600 sm:flex-row">
          <p className="font-black tracking-[.18em] text-teak-900">TRIPPY</p>
          <div className="flex gap-6"><Link href="/docs" className="hover:text-teak-900">Docs</Link><Link href="/terms" className="hover:text-teak-900">Terms</Link><Link href="/privacy" className="hover:text-teak-900">Privacy</Link></div>
          <p>© {new Date().getFullYear()} Trippy. All rights reserved.</p>
        </div>
      </footer>
    </main>
  );
}