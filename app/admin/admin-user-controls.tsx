"use client";

import { useState } from "react";
import type { FormEvent } from "react";

type AdminUser = {
  x_user_id: string;
  x_username: string | null;
  display_name: string | null;
  score: number | null;
  usdt_balance: number | null;
  trippy_token_balance: number | null;
  onboarding_completed_at: string | null;
  is_suspended: boolean;
  suspension_reason: string | null;
};

export default function AdminUserControls() {
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [selected, setSelected] = useState<AdminUser | null>(null);
  const [usdtDelta, setUsdtDelta] = useState("0");
  const [tokenDelta, setTokenDelta] = useState("0");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  async function searchUsers(event?: FormEvent) {
    event?.preventDefault();
    setBusy(true); setNotice("");
    try {
      const response = await fetch(`/api/admin/users?q=${encodeURIComponent(query)}`, { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "User search failed.");
      setUsers(payload.users ?? []);
      setSelected(null);
    } catch (error) { setNotice(error instanceof Error ? error.message : "User search failed."); }
    finally { setBusy(false); }
  }

  async function adjustBalance(event: React.FormEvent) {
    event.preventDefault();
    if (!selected) return;
    if (!window.confirm(`Confirm balance adjustment for @${selected.x_username}?`)) return;
    setBusy(true); setNotice("");
    try {
      const response = await fetch("/api/admin/balance", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetXUserId: selected.x_user_id,
          usdtDelta: Number(usdtDelta),
          tokenDelta: Number(tokenDelta),
          reason,
          confirmation: "CONFIRM"
        })
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Balance adjustment failed.");
      setNotice("Balance adjustment completed and recorded in the reward ledger.");
      setReason(""); setUsdtDelta("0"); setTokenDelta("0");
      await searchUsers();
    } catch (error) { setNotice(error instanceof Error ? error.message : "Balance adjustment failed."); }
    finally { setBusy(false); }
  }

  async function setSuspension(action: "suspend" | "unsuspend") {
    if (!selected) return;
    if (reason.trim().length < 5) { setNotice("Enter a reason of at least five characters first."); return; }
    if (!window.confirm(`${action === "suspend" ? "Suspend" : "Restore"} @${selected.x_username}?`)) return;
    setBusy(true); setNotice("");
    try {
      const response = await fetch("/api/admin/users", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetXUserId: selected.x_user_id, action, reason })
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Account status update failed.");
      setNotice(action === "suspend" ? "Account suspended. Existing sessions will be rejected." : "Account restored.");
      await searchUsers();
    } catch (error) { setNotice(error instanceof Error ? error.message : "Account status update failed."); }
    finally { setBusy(false); }
  }

  return (
    <section className="mt-8 rounded-3xl border border-[#2b1a12]/10 bg-white p-5 sm:p-7">
      <div>
        <h2 className="text-xl font-black">User management</h2>
        <p className="mt-1 text-sm text-[#765b49]">Search by X username or exact X user ID, inspect account status, adjust balances, or suspend an account.</p>
      </div>
      <form onSubmit={searchUsers} className="mt-5 flex flex-col gap-2 sm:flex-row">
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search X username or X user ID" className="min-w-0 flex-1 rounded-xl border border-[#2b1a12]/15 px-4 py-3 text-sm outline-none focus:border-[#9a6847]" />
        <button disabled={busy} className="rounded-xl bg-[#2b1a12] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{busy ? "Working…" : "Search users"}</button>
      </form>
      {notice && <p role="status" className="mt-3 rounded-xl bg-[#f8f5f0] p-3 text-sm">{notice}</p>}
      <div className="mt-5 grid gap-4 lg:grid-cols-[1.1fr_.9fr]">
        <div className="max-h-[480px] space-y-2 overflow-y-auto">
          {users.map((user) => (
            <button type="button" key={user.x_user_id} onClick={() => setSelected(user)} className={`w-full rounded-2xl border p-4 text-left ${selected?.x_user_id === user.x_user_id ? "border-[#9a6847] bg-[#f8f5f0]" : "border-[#2b1a12]/10 bg-white"}`}>
              <div className="flex items-center justify-between gap-3">
                <span className="font-black">@{user.x_username ?? "unknown"}</span>
                <span className={`rounded-full px-2 py-1 text-[10px] font-bold ${user.is_suspended ? "bg-red-100 text-red-800" : "bg-green-100 text-green-800"}`}>{user.is_suspended ? "Suspended" : "Active"}</span>
              </div>
              <p className="mt-1 break-all text-xs text-[#765b49]">{user.x_user_id}</p>
              <p className="mt-2 text-xs text-[#765b49]">Score {Number(user.score ?? 0)}/1000 · ${Number(user.usdt_balance ?? 0).toFixed(2)} USDT · {Number(user.trippy_token_balance ?? 0).toLocaleString()} TRIPPY</p>
            </button>
          ))}
          {!users.length && <p className="rounded-xl bg-[#f8f5f0] p-4 text-sm text-[#765b49]">Search for a user to begin. Search results appear here.</p>}
        </div>
        <div className="rounded-2xl bg-[#f8f5f0] p-4">
          {!selected ? <p className="text-sm text-[#765b49]">Select a user to view available controls.</p> : <>
            <h3 className="font-black">@{selected.x_username ?? "unknown"}</h3>
            <p className="mt-1 break-all text-xs text-[#765b49]">{selected.x_user_id}</p>
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-xl bg-white p-3"><p className="text-[#9a8779]">USDT balance</p><p className="mt-1 font-black">${Number(selected.usdt_balance ?? 0).toFixed(2)}</p></div>
              <div className="rounded-xl bg-white p-3"><p className="text-[#9a8779]">TRIPPY balance</p><p className="mt-1 font-black">{Number(selected.trippy_token_balance ?? 0).toLocaleString()}</p></div>
            </div>
            <p className="mt-3 text-xs text-[#765b49]">Onboarding: {selected.onboarding_completed_at ? "Completed" : "Pending"}</p>
            <form onSubmit={adjustBalance} className="mt-5 space-y-3">
              <h4 className="font-black">Adjust balances</h4>
              <p className="text-xs text-[#765b49]">Use positive numbers to add and negative numbers to deduct. Zero means no change.</p>
              <label className="block text-xs font-bold">USDT change<input type="number" step="0.000001" value={usdtDelta} onChange={(event) => setUsdtDelta(event.target.value)} className="mt-1 w-full rounded-xl border border-[#2b1a12]/15 bg-white px-3 py-2 text-sm" /></label>
              <label className="block text-xs font-bold">$TRIPPY token change<input type="number" step="1" value={tokenDelta} onChange={(event) => setTokenDelta(event.target.value)} className="mt-1 w-full rounded-xl border border-[#2b1a12]/15 bg-white px-3 py-2 text-sm" /></label>
              <label className="block text-xs font-bold">Reason<textarea required minLength={5} maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} className="mt-1 w-full rounded-xl border border-[#2b1a12]/15 bg-white px-3 py-2 text-sm" rows={2} /></label>
              <button disabled={busy} className="w-full rounded-xl bg-[#2b1a12] px-4 py-3 text-sm font-bold text-white disabled:opacity-50">Confirm balance adjustment</button>
            </form>
            <div className="mt-5 border-t border-[#2b1a12]/10 pt-4">
              <h4 className="font-black">Account access</h4>
              <p className="mt-1 text-xs text-[#765b49]">Suspending blocks authenticated requests. Super Admin accounts are protected.</p>
              <div className="mt-3 flex gap-2">
                {selected.is_suspended
                  ? <button type="button" disabled={busy} onClick={() => setSuspension("unsuspend")} className="flex-1 rounded-xl bg-green-700 px-3 py-3 text-xs font-bold text-white disabled:opacity-50">Restore account</button>
                  : <button type="button" disabled={busy} onClick={() => setSuspension("suspend")} className="flex-1 rounded-xl bg-red-700 px-3 py-3 text-xs font-bold text-white disabled:opacity-50">Suspend account</button>}
              </div>
            </div>
          </>}
        </div>
      </div>
    </section>
  );
}
