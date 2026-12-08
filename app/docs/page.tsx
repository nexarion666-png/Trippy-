import Link from "next/link";
import { ArrowLeft, BookOpen, CheckCircle2, CircleHelp, Coins, Flame, Link2, ShieldCheck, Target, UserRound } from "lucide-react";

const sections = [
  { icon: UserRound, title: "What is Trippy?", text: "Trippy is a community rewards platform designed to recognize social presence and encourage genuine participation. Members use an X account to create their Trippy identity and access member features." },
  { icon: BookOpen, title: "Mission and vision", text: "Our mission is to make online community participation more meaningful through transparent reputation, quests and referrals. Our vision is a community where genuine contributions matter and reward rules are clear." },
  { icon: ShieldCheck, title: "Joining and account confirmation", text: "Registration is designed around X sign-in. After connecting X, members review their reputation result, complete the required onboarding actions and confirm their account. The dashboard is available after successful confirmation." },
  { icon: Target, title: "How X Reputation works", text: "Trippy plans a one-time assessment with a maximum score of 1,000. Potential signals include account age, follower count and available account activity or authenticity indicators. The final calculation depends on data access, X API permissions and anti-abuse checks. A score is a platform assessment, not an endorsement by X." },
  { icon: CheckCircle2, title: "Onboarding tasks", text: "The planned confirmation checklist includes following Trippy's official X account, reposting and liking the official announcement, commenting on that announcement and joining the official Telegram channel. Each action must be verified through a supported integration or an explicitly documented fallback." },
  { icon: Coins, title: "USDT and $TRIPPY rewards", text: "The platform is designed to display separate USDT and $TRIPPY balances. Reward amounts, eligibility, funding, token availability, claim methods and any applicable limits must be published in the official campaign rules before rewards become active. A displayed balance is not a promise of an immediate cash or token transfer." },
  { icon: BookOpen, title: "Quests", text: "Quests are published and managed by Trippy administrators. Eligible members can complete each quest once. Rewards are credited only after the required completion checks succeed. If an action cannot be verified automatically, the quest instructions will explain the approved alternative." },
  { icon: Link2, title: "Referrals", text: "Each member receives a unique referral link and may invite multiple people. A referral becomes eligible only after the invited person connects X, completes all mandatory onboarding tasks and confirms their account. A click, registration or X connection alone does not qualify. Self-referrals and suspicious accounts may be rejected." },
  { icon: Flame, title: "Daily streak", text: "The planned daily streak follows a repeating seven-day cycle: 100, 200, 300, 400, 500, 600 and 700 $TRIPPY. After day seven, the cycle returns to day one. A missed full day resets the streak. Claims use the platform's UTC server clock and are limited to one per UTC day." },
  { icon: UserRound, title: "Accounts, deletion and FAQ", text: "One X account is linked to one Trippy account at a time, and members can reconnect that account. Members may request deletion. Registering again later starts from zero: previous rewards, referral rewards, quest progress and leaderboard position do not carry over, subject to applicable law and the final deletion policy." },
];

const faqs = [
  ["Can I join without a wallet?", "Yes. Wallet connection is intended to be optional for joining and using the dashboard. A wallet may be required later for supported on-chain claims."],
  ["Can I recalculate my X score?", "The current product design uses a one-time score snapshot rather than automatic ongoing recalculation."],
  ["Does a referral count as soon as someone clicks my link?", "No. The invited person must connect X, complete every mandatory onboarding task and confirm their account."],
  ["Are all features live today?", "Not yet. X sign-in, automated verification, reward transfers and wallet claims require their integrations, permissions, testing and launch configuration."],
];

export default function DocsPage() {
  return <main className="min-h-screen bg-[#f8f5f0]">
    <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-6"><Link href="/" className="font-black tracking-[.18em] text-teak-900">TRIPPY</Link><Link href="/" className="inline-flex items-center gap-2 text-sm font-bold text-teak-700 hover:text-teak-950"><ArrowLeft size={16}/> Home</Link></header>
    <section className="mx-auto max-w-5xl px-5 pb-20 pt-10">
      <div className="max-w-2xl"><p className="text-xs font-black uppercase tracking-[.25em] text-teak-600">Trippy documentation</p><h1 className="mt-4 text-5xl font-black tracking-tight text-teak-950">The guide to Trippy.</h1><p className="mt-5 text-lg leading-8 text-teak-700">Everything members need to understand the platform, from account setup and reputation to quests, referrals and rewards.</p></div>
      <div className="mt-12 grid gap-4 sm:grid-cols-2">
        {sections.map(({icon: Icon, title, text}, i) => <article key={title} className="rounded-3xl border border-teak-900/10 bg-white p-6"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-teak-100 text-teak-800"><Icon size={19}/></span><span className="text-xs font-black text-teak-400">{String(i+1).padStart(2,"0")}</span></div><h2 className="mt-5 text-xl font-extrabold text-teak-950">{title}</h2><p className="mt-3 text-sm leading-7 text-teak-700">{text}</p></article>)}
      </div>
      <div className="mt-14"><p className="text-xs font-black uppercase tracking-[.25em] text-teak-600">Helpful answers</p><h2 className="mt-3 text-3xl font-black text-teak-950">Frequently asked questions</h2><div className="mt-6 divide-y divide-teak-900/10 rounded-3xl border border-teak-900/10 bg-white px-6">{faqs.map(([q,a])=><article key={q} className="py-5"><h3 className="font-bold text-teak-950">{q}</h3><p className="mt-2 text-sm leading-7 text-teak-700">{a}</p></article>)}</div></div>
      <p className="mt-8 rounded-2xl bg-teak-100 p-5 text-sm leading-7 text-teak-800">These pages describe Trippy's intended product design and are not a guarantee that every feature is currently available. Final campaign terms, privacy disclosures, integrations and verification methods will be published before launch.</p>
    </section>
  </main>;
}