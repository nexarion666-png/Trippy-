import Link from "next/link";

const items = [
  { href: "/dashboard", label: "Dashboard", icon: "⌂" },
  { href: "/dashboard/quests", label: "Quests", icon: "✦" },
  { href: "/dashboard/rewards", label: "Rewards", icon: "◈" },
  { href: "/dashboard/referrals", label: "Referrals", icon: "♧" },
] as const;

export default function DashboardNav({ active }: { active: "dashboard" | "quests" | "rewards" | "referrals" }) {
  return (
    <>
      <details className="fixed right-5 top-4 z-[60]">
        <summary aria-label="Open menu" title="Menu" className="grid h-11 w-11 cursor-pointer list-none place-items-center rounded-full border border-[#2b1a12]/10 bg-[#d9bd8c] text-[#382516] shadow-lg [&::-webkit-details-marker]:hidden">
          <span className="text-2xl leading-none" aria-hidden="true">☰</span>
        </summary>
        <div className="absolute right-0 mt-2 w-52 overflow-hidden rounded-2xl border border-[#2b1a12]/10 bg-white p-2 text-sm text-[#2b1a12] shadow-2xl">
          <Link href="/dashboard/profile" className="block rounded-xl px-4 py-3 font-semibold hover:bg-[#f8f5f0]">Profile</Link>
          <Link href="/docs" className="block rounded-xl px-4 py-3 font-semibold hover:bg-[#f8f5f0]">Docs</Link>
          <div className="my-1 border-t border-[#2b1a12]/10" />
          <form action="/api/auth/logout" method="post">
            <button type="submit" className="w-full rounded-xl px-4 py-3 text-left font-semibold text-red-700 hover:bg-red-50">Disconnect X</button>
          </form>
        </div>
      </details>
      <nav aria-label="Main navigation" className="trippy-forest-nav fixed inset-x-0 bottom-0 z-50 border-t border-[#2b1a12]/10 bg-white/95 px-2 pb-[max(env(safe-area-inset-bottom),10px)] pt-2 shadow-[0_-8px_30px_rgba(43,26,18,.08)] backdrop-blur">
        <div className="mx-auto grid max-w-xl grid-cols-4 gap-1 sm:gap-2">
          {items.map((item) => {
            const selected = item.href === "/dashboard" ? active === "dashboard" : item.href.endsWith("quests") ? active === "quests" : item.href.endsWith("rewards") ? active === "rewards" : active === "referrals";
            return (
              <Link key={item.href} href={item.href} aria-current={selected ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl text-[11px] font-bold transition-colors sm:text-xs ${selected ? "bg-[#2b1a12] text-white" : "text-[#765b49] hover:bg-[#f8f5f0]"}`}>
                <span className="text-xl leading-none" aria-hidden="true">{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
