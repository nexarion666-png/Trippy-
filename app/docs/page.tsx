import Link from "next/link";
import { ArrowLeft, BookOpen, CheckCircle2, CircleHelp, Coins, Flame, Link2, ShieldCheck, Target, UserRound } from "lucide-react";

const sections = [
  { icon: UserRound, title: "Getting started", text: "Trippy uses X account sign-in. Your display name, profile picture and available public profile details are sourced from the connected X account." },
  { icon: ShieldCheck, title: "Onboarding and confirmation", text: "After connecting X, new members must complete the required onboarding actions and confirm their account before the dashboard becomes available." },
  { icon: Target, title: "X Reputation", text: "Trippy plans a one-time account assessment with a maximum score of 1,000. The exact metrics depend on the X API access and data that can be reliably obtained." },
  { icon: Coins, title: "Rewards", text: "The platform is designed to display USDT and $TRIPPY balances. Reward rules, eligibility, funding and claim availability must be published clearly before rewards are activated." },
  { icon: BookOpen, title: "Quests", text: "Quests are created by Trippy admins, are available to eligible members and can be completed once. Automatic verification is used where a trusted integration supports it." },
  { icon: Link2, title: "Referrals", text: "Each member receives a unique referral link. A referral only qualifies after the invited person connects X, completes onboarding and confirms their account." },
  { icon: Flame, title: "Daily streak", text: "The daily streak uses a repeating seven-day cycle. The planned rewards are 100, 200, 300, 400, 500, 600 and 700 $TRIPPY, with the cycle resetting after day seven. A missed day resets the streak." },
  { icon: CircleHelp, title: "Account rules", text: "One X account is linked to one Trippy account at a time. Reconnection is supported. Members can request account deletion; a returning account starts over and forfeits its previous rewards and progress, subject to the published deletion policy." },
];

export default function DocsPage() {
  return <main className="min-h-screen bg-[#f8f5f0]">
    <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-6"><Link href="/" className="font-black tracking-[.18em] text-teak-900">TRIPPY</Link><Link href="/" className="inline-flex items-center gap-2 text-sm font-bold text-teak-700 hover:text-teak-950"><ArrowLeft size={16}/> Home</Link></header>
    <section className="mx-auto max-w-5xl px-5 pb-20 pt-10">
      <div className="max-w-2xl"><p className="text-xs font-black uppercase tracking-[.25em] text-teak-600">Trippy documentation</p><h1 className="mt-4 text-5xl font-black tracking-tight text-teak-950">The guide to Trippy.</h1><p className="mt-5 text-lg leading-8 text-teak-700">Learn how the platform is intended to work, from X sign-in and onboarding to quests, referrals and daily streaks.</p></div>
      <div className="mt-12 grid gap-4 sm:grid-cols-2">
        {sections.map(({icon: Icon, title, text}, i) => <article key={title} className="rounded-3xl border border-teak-900/10 bg-white p-6"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-teak-100 text-teak-800"><Icon size={19}/></span><span className="text-xs font-black text-teak-400">0{i+1}</span></div><h2 className="mt-5 text-xl font-extrabold text-teak-950">{title}</h2><p className="mt-3 text-sm leading-7 text-teak-700">{text}</p></article>)}
      </div>
      <p className="mt-8 rounded-2xl bg-teak-100 p-5 text-sm leading-7 text-teak-800">These docs describe the planned product. Features involving X, blockchain, reward transfers or automated verification are not live until the required services, permissions and security checks are completed.</p>
    </section>
  </main>;
}