"use client";

import { useState } from "react";

export default function AdminRewardSettings() {
 const [dailyUsdt,setDailyUsdt]=useState("0");
 const [dailyTokens,setDailyTokens]=useState("0");
 const [referralUsdt,setReferralUsdt]=useState("0");
 const [referralTokens,setReferralTokens]=useState("500");
 const [loaded,setLoaded]=useState(false);
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState("");

 async function load(){
  setBusy(true);setNotice("");
  try{const r=await fetch("/api/admin/rewards/settings",{cache:"no-store"});const p=await r.json();if(!r.ok)throw new Error(p.error||"Unable to load reward settings.");setDailyUsdt(String(p.daily?.daily_checkin_usdt??0));setDailyTokens(String(p.daily?.daily_checkin_trippy_tokens??0));setReferralUsdt(String(p.referral?.reward_usdt??0));setReferralTokens(String(p.referral?.reward_trippy_tokens??0));setLoaded(true);}
  catch(e){setNotice(e instanceof Error?e.message:"Unable to load reward settings.");}finally{setBusy(false);}
 }
 async function save(){
  if(!loaded){setNotice("Load current settings before changing them.");return;}
  if(!window.confirm("Save these reward settings? Referral changes may immediately pay already-qualified referrals."))return;
  setBusy(true);setNotice("");
  try{const r=await fetch("/api/admin/rewards/settings",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({dailyUsdt:Number(dailyUsdt),dailyTokens:Number(dailyTokens),referralUsdt:Number(referralUsdt),referralTokens:Number(referralTokens)})});const p=await r.json();if(!r.ok)throw new Error(p.error||"Unable to save settings.");setNotice("Reward settings saved. Qualified referrals were processed using the updated referral reward.");}
  catch(e){setNotice(e instanceof Error?e.message:"Unable to save settings.");}finally{setBusy(false);}
 }
 return <section className="mt-8 rounded-3xl border border-[#2b1a12]/10 bg-white p-5 sm:p-7">
  <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-black">Reward configuration</h2><p className="mt-1 text-sm text-[#765b49]">Set daily check-in and successful referral rewards. Referral changes can trigger payouts for previously qualified referrals.</p></div><button type="button" onClick={load} disabled={busy} className="rounded-xl border px-4 py-2 text-sm font-bold">{busy?"Loading…":"Load current settings"}</button></div>
  {notice&&<p role="status" className="mt-3 rounded-xl bg-[#f8f5f0] p-3 text-sm">{notice}</p>}
  <div className="mt-5 grid gap-5 md:grid-cols-2">
   <div className="rounded-2xl bg-[#f8f5f0] p-4"><h3 className="font-black">Daily check-in</h3><label className="mt-3 block text-xs font-bold">USDT per day<input type="number" min="0" step="0.000001" value={dailyUsdt} onChange={e=>setDailyUsdt(e.target.value)} className="mt-1 w-full rounded-xl border bg-white px-3 py-2 text-sm"/></label><label className="mt-3 block text-xs font-bold">$TRIPPY tokens per day<input type="number" min="0" step="1" value={dailyTokens} onChange={e=>setDailyTokens(e.target.value)} className="mt-1 w-full rounded-xl border bg-white px-3 py-2 text-sm"/></label></div>
   <div className="rounded-2xl bg-[#f8f5f0] p-4"><h3 className="font-black">Successful referral</h3><label className="mt-3 block text-xs font-bold">USDT per qualified referral<input type="number" min="0" step="0.000001" value={referralUsdt} onChange={e=>setReferralUsdt(e.target.value)} className="mt-1 w-full rounded-xl border bg-white px-3 py-2 text-sm"/></label><label className="mt-3 block text-xs font-bold">$TRIPPY tokens per qualified referral<input type="number" min="0" step="1" value={referralTokens} onChange={e=>setReferralTokens(e.target.value)} className="mt-1 w-full rounded-xl border bg-white px-3 py-2 text-sm"/></label></div>
  </div>
  <button type="button" onClick={save} disabled={busy||!loaded} className="mt-5 rounded-xl bg-[#2b1a12] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">Save reward settings</button>
 </section>;
}
