export default function DashboardLoading() {
  return (
    <main
      className="trippy-forest-page min-h-screen px-5 pt-10 pb-28"
      aria-label="Loading dashboard section"
      aria-busy="true"
    >
      <div className="mx-auto max-w-4xl animate-pulse">
        <div className="h-5 w-28 rounded bg-[#d9bd8c]/40" />
        <div className="mt-8 h-9 w-44 rounded-lg bg-[#d9bd8c]/45" />
        <div className="mt-6 h-44 rounded-[2rem] border-4 border-[#987044]/60 bg-[#68482c]/70" />
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="h-28 rounded-3xl border-4 border-[#987044]/50 bg-[#d9bd8c]/35" />
          <div className="h-28 rounded-3xl border-4 border-[#987044]/50 bg-[#d9bd8c]/35" />
        </div>
        <div className="mt-6 h-56 rounded-3xl border-4 border-[#987044]/50 bg-[#d9bd8c]/30" />
        <p className="mt-5 text-center text-sm font-semibold text-[#f1dfb6]">Opening your next adventure…</p>
      </div>
    </main>
  );
}
