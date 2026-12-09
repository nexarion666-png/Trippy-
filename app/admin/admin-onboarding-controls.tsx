"use client";

import { useState } from "react";

type Activity={x_user_id:string;task_key:string;completed_at?:string;opened_at?:string;trippy_profiles?:{x_username?:string|null;onboarding_completed_at?:string|null}|null};
const tasks=["follow_x","repost_post","like_post","comment_post","join_telegram"];

export default function AdminOnboardingControls(){
 const [completed,setCompleted]=useState<Activity[]>([]);
 const [opened,setOpened]=useState<Activity[]>([]);
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState("");
 async function load(){
  setBusy(true);setNotice("");
  try{const r=await fetch("/api/admin/onboarding",{cache:"no-store"});const p=await r.json();if(!r.ok)throw new Error(p.error||"Unable to load onboarding activity.");setCompleted(p.completed??[]);setOpened(p.opened??[]);}
  catch(e){setNotice(e instanceof Error?e.message:"Unable to load onboarding activity.");}finally{setBusy(false);}
 }
 const ids=[...new Set([...completed.map(x=>x.x_user_id),...opened.map(x=>x.x_user_id)])];
 return <section className="mt-8 rounded-3xl border border-[#2b1a12]/10 bg-white p-5 sm:p-7">
  <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-black">Onboarding activity</h2><p className="mt-1 text-sm text-[#765b49]">Compare completed task confirmations with recorded task-link opens. Opening a link is not proof of completion.</p></div><button type="button" onClick={load} disabled={busy} className="rounded-xl border px-4 py-2 text-sm font-bold">{busy?"Loading…":"Load activity"}</button></div>
  {notice&&<p role="status" className="mt-3 rounded-xl bg-[#f8f5f0] p-3 text-sm">{notice}</p>}
  <div className="mt-5 space-y-4">
   {ids.map(id=>{
    const done=new Set(completed.filter(x=>x.x_user_id===id).map(x=>x.task_key));
    const visits=new Set(opened.filter(x=>x.x_user_id===id).map(x=>x.task_key));
    const profile=completed.find(x=>x.x_user_id===id)?.trippy_profiles??opened.find(x=>x.x_user_id===id)?.trippy_profiles;
    return <div key={id} className="rounded-2xl border border-[#2b1a12]/10 p-4"><div className="flex flex-wrap justify-between gap-2"><p className="font-black">@{profile?.x_username??"unknown"}</p><span className="text-xs text-[#765b49]">{profile?.onboarding_completed_at?"Account confirmed":"Not yet confirmed"}</span></div><p className="mt-1 break-all text-xs text-[#9a8779]">{id}</p><div className="mt-3 grid gap-2 sm:grid-cols-2">{tasks.map(task=><div key={task} className="flex items-center justify-between gap-2 rounded-xl bg-[#f8f5f0] px-3 py-2 text-xs"><span>{task.replaceAll("_"," ")}</span><span className="font-bold">{done.has(task)?"Completed":visits.has(task)?"Link opened":"No activity"}</span></div>)}</div></div>;
   })}
   {!ids.length&&<p className="rounded-xl bg-[#f8f5f0] p-4 text-sm text-[#765b49]">Load activity to inspect onboarding records.</p>}
  </div>
 </section>;
}
