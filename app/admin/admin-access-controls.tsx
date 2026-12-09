"use client";

import { useState } from "react";

type AdminAccount={x_username:string;x_user_id:string|null;role:string;is_active:boolean;bound_at:string|null};

export default function AdminAccessControls(){
 const [admins,setAdmins]=useState<AdminAccount[]>([]);
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState("");
 async function load(){setBusy(true);setNotice("");try{const r=await fetch("/api/admin/admins",{cache:"no-store"});const p=await r.json();if(!r.ok)throw new Error(p.error||"Unable to load admin accounts.");setAdmins(p.admins??[]);}catch(e){setNotice(e instanceof Error?e.message:"Unable to load admin accounts.");}finally{setBusy(false);}}
 async function change(account:AdminAccount,active:boolean){if(!window.confirm(`${active?"Enable":"Disable"} Super Admin access for @${account.x_username}?`))return;setBusy(true);setNotice("");try{const r=await fetch("/api/admin/admins",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:account.x_username,active})});const p=await r.json();if(!r.ok)throw new Error(p.error||"Unable to update admin access.");setNotice(`Super Admin access ${active?"enabled":"disabled"} for @${account.x_username}.`);await load();}catch(e){setNotice(e instanceof Error?e.message:"Unable to update admin access.");}finally{setBusy(false);}}
 return <section className="mt-8 rounded-3xl border border-[#2b1a12]/10 bg-white p-5 sm:p-7">
  <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-black">Super Admin access</h2><p className="mt-1 text-sm text-[#765b49]">Manage the three pre-approved Super Admin accounts. At least one active admin must remain.</p></div><button type="button" onClick={load} disabled={busy} className="rounded-xl border px-4 py-2 text-sm font-bold">{busy?"Loading…":"Load admin accounts"}</button></div>
  {notice&&<p role="status" className="mt-3 rounded-xl bg-[#f8f5f0] p-3 text-sm">{notice}</p>}
  <div className="mt-4 grid gap-3 md:grid-cols-3">{admins.map(a=><div key={a.x_username} className="rounded-2xl bg-[#f8f5f0] p-4"><p className="font-black">@{a.x_username}</p><p className="mt-1 text-xs text-[#765b49]">{a.x_user_id?"X identity bound":"Waiting for first X sign-in"}</p><p className="mt-2 text-xs font-bold">{a.is_active?"Active Super Admin":"Access disabled"}</p><button type="button" disabled={busy} onClick={()=>change(a,!a.is_active)} className={`mt-3 w-full rounded-xl px-3 py-2 text-xs font-bold text-white ${a.is_active?"bg-red-700":"bg-green-700"}`}>{a.is_active?"Disable access":"Enable access"}</button></div>)}</div>
  {!admins.length&&<p className="mt-4 text-sm text-[#765b49]">Load admin accounts to manage access.</p>}
 </section>;
}
