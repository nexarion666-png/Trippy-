"use client";

import { useState } from "react";

type Referral={id:string;status:string;qualified_at:string;rewarded_at:string|null;reward_usdt:number;reward_trippy_tokens:number;referrer?:{x_username:string|null}|null;referred?:{x_username:string|null;onboarding_completed_at:string|null}|null};

export default function AdminReferralControls(){
 const [rows,setRows]=useState<Referral[]>([]);const [busy,setBusy]=useState(false);const [notice,setNotice]=useState("");
 async function load(){setBusy(true);setNotice("");try{const r=await fetch("/api/admin/referrals",{cache:"no-store"});const p=await r.json();if(!r.ok)throw new Error(p.error||"Unable to load referrals.");setRows(p.referrals??[]);}catch(e){setNotice(e instanceof Error?e.message:"Unable to load referrals.");}finally{setBusy(false);}}
 const rewarded=rows.filter(r=>r.status==="rewarded").length;
 return <section className="mt-8 rounded-3xl border border-[#2b1a12]/10 bg-white p-5 sm:p-7">
  <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-black">Referral administration</h2><p className="mt-1 text-sm text-[#765b49]">Inspect successful referral attribution and reward status. Payouts are handled by the qualification and reward ledger workflow.</p></div><button type="button" onClick={load} disabled={busy} className="rounded-xl border px-4 py-2 text-sm font-bold">{busy?"Loading…":"Load referral records"}</button></div>
  {notice&&<p role="status" className="mt-3 rounded-xl bg-[#f8f5f0] p-3 text-sm">{notice}</p>}
  <div className="mt-4 grid grid-cols-2 gap-3"><div className="rounded-2xl bg-[#f8f5f0] p-4"><p className="text-xs text-[#765b49]">Records loaded</p><p className="mt-1 text-2xl font-black">{rows.length}</p></div><div className="rounded-2xl bg-[#f8f5f0] p-4"><p className="text-xs text-[#765b49]">Rewarded</p><p className="mt-1 text-2xl font-black">{rewarded}</p></div></div>
  <div className="mt-4 space-y-2">{rows.map(r=><div key={r.id} className="rounded-2xl border border-[#2b1a12]/10 p-4"><div className="flex flex-wrap justify-between gap-2"><p className="font-black">@{r.referrer?.x_username??"Unknown"} referred @{r.referred?.x_username??"Unknown"}</p><span className="text-xs font-bold">{r.status}</span></div><p className="mt-1 text-xs text-[#765b49]">Qualified: {new Date(r.qualified_at).toLocaleString()}</p><p className="mt-1 text-xs text-[#765b49]">Reward: {"$"}{Number(r.reward_usdt).toFixed(2)} USDT · {Number(r.reward_trippy_tokens).toLocaleString()} TRIPPY</p>{r.rewarded_at&&<p className="mt-1 text-xs text-[#9a8779]">Paid: {new Date(r.rewarded_at).toLocaleString()}</p>}</div>)}{!rows.length&&<p className="rounded-xl bg-[#f8f5f0] p-4 text-sm text-[#765b49]">Load referral records to inspect referral activity.</p>}</div>
 </section>;
}
