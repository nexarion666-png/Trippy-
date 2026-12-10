import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpen } from "lucide-react";

const topics = [
 {slug:"what-is-trippy",title:"What is Trippy?",summary:"Understand the Trippy platform, its purpose, its main features and how the member experience fits together."},
 {slug:"mission-and-vision",title:"Mission and vision",summary:"Learn why Trippy exists, the principles behind the community and the direction the project aims to take."},
 {slug:"joining-and-account-confirmation",title:"Joining and account confirmation",summary:"A practical guide to connecting X, completing onboarding and reaching your Trippy dashboard."},
 {slug:"x-reputation",title:"How X Reputation works",summary:"Understand the one-time reputation assessment, the 1,000-point scale and the limits of social account metrics."},
 {slug:"onboarding-tasks",title:"Onboarding tasks",summary:"A detailed explanation of the required welcome actions, proof submissions and completion status."},
 {slug:"usdt-and-trippy-rewards",title:"USDT and $TRIPPY rewards",summary:"Understand reward types, proposed conversion, balances, funding, eligibility and the difference between credits and transfers."},
 {slug:"quests",title:"Quests",summary:"Learn how Trippy quests work, how to complete tasks, submit evidence and follow an administrator review."},
 {slug:"referrals",title:"Referrals",summary:"Understand referral links, attribution, qualification requirements and the 500 $TRIPPY referral reward rule."},
 {slug:"daily-streak",title:"Daily check-in and streaks",summary:"Learn the seven-day check-in schedule, UTC claim window, streak resets and how rewards are credited."},
 {slug:"accounts-deletion-and-faq",title:"Accounts, deletion and frequently asked questions",summary:"Account management, disconnecting X, deletion considerations and answers to common member questions."}
];

export default function DocsPage() {
 return <main className="trippy-forest-page min-h-screen">
  <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5">
   <Link href="/" aria-label="Trippy home" className="inline-flex items-center gap-3"><img src="/trippy-emblem.svg" alt="" className="h-10 w-10 rounded-full"/><span><span className="block text-lg font-black tracking-[.17em] text-teak-950">TRIPPY</span><span className="block text-[9px] font-bold tracking-[.35em] text-teak-600">A I R D R O P</span></span></Link>
   <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm font-bold text-teak-700 hover:text-teak-950"><ArrowLeft size={16}/> Dashboard</Link>
  </header>
  <section className="mx-auto max-w-5xl px-5 pb-20 pt-10">
   <div className="max-w-3xl"><p className="text-xs font-black uppercase tracking-[.25em] text-teak-600">Trippy documentation library</p><h1 className="mt-4 text-5xl font-black tracking-tight text-teak-950">Learn Trippy, one topic at a time.</h1><p className="mt-5 text-lg leading-8 text-teak-700">Each guide has its own page with detailed explanations, practical steps, eligibility rules and answers to common questions. Choose a topic to begin.</p></div>
   <div className="mt-12 grid gap-4 sm:grid-cols-2">
    {topics.map((topic, i) => <Link key={topic.slug} href={`/docs/${topic.slug}`} className="group rounded-3xl border border-teak-900/10 bg-white p-6 transition hover:-translate-y-1 hover:border-teak-700 hover:shadow-lg">
     <div className="flex items-center justify-between"><span className="grid h-11 w-11 place-items-center rounded-xl bg-teak-100 text-teak-800"><BookOpen size={20}/></span><span className="text-xs font-black text-teak-400">{String(i + 1).padStart(2,"0")}</span></div>
     <h2 className="mt-5 text-xl font-extrabold text-teak-950">{topic.title}</h2><p className="mt-3 text-sm leading-7 text-teak-700">{topic.summary}</p>
     <span className="mt-5 inline-flex items-center gap-2 text-sm font-extrabold text-teak-700 group-hover:text-teak-950">Read full guide <ArrowRight size={16}/></span>
    </Link>)}
   </div>
   <p className="mt-10 rounded-2xl bg-teak-100 p-5 text-sm leading-7 text-teak-800">Documentation describes Trippy's current product design and published campaign rules. Feature availability, reward funding and claim methods may change; always check the live dashboard and official announcements for current status.</p>
  </section>
 </main>;
}
