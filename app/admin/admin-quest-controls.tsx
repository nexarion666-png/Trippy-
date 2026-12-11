"use client";

import { useState } from "react";
import type { FormEvent } from "react";

type Quest = { id:string; task_type:"like"|"repost"|"follow"|"comment"|"website"; slug:string; title:string; description:string; task_url:string|null; reward_usdt:number; reward_trippy_tokens:number; verification_type:"manual"|"admin"|"system"|"x_like"|"x_follow"; is_active:boolean; starts_at:string|null; ends_at:string|null };

export default function AdminQuestControls() {
 const [quests,setQuests]=useState<Quest[]>([]);
 const [editingId,setEditingId]=useState("");
 const [slug,setSlug]=useState(""); const [title,setTitle]=useState(""); const [description,setDescription]=useState(""); const [taskUrl,setTaskUrl]=useState("");
 const [rewardUsdt,setRewardUsdt]=useState("0"); const [rewardTokens,setRewardTokens]=useState("0");
 const [isActive,setIsActive]=useState(false); const [taskType,setTaskType]=useState<Quest["task_type"]>("like");
 const [startsAt,setStartsAt]=useState(""); const [endsAt,setEndsAt]=useState("");
 const [busy,setBusy]=useState(false); const [notice,setNotice]=useState("");

 async function load() {
  setBusy(true); setNotice("");
  try { const r=await fetch("/api/admin/quests",{cache:"no-store"}); const p=await r.json(); if(!r.ok) throw new Error(p.error||"Unable to load quests."); setQuests(p.quests??[]); }
  catch(e){setNotice(e instanceof Error?e.message:"Unable to load quests.");} finally{setBusy(false);}
 }
 function edit(q:Quest){setEditingId(q.id);setSlug(q.slug);setTitle(q.title);setDescription(q.description);setTaskUrl(q.task_url??"");setRewardUsdt(String(q.reward_usdt));setRewardTokens(String(q.reward_trippy_tokens));setIsActive(q.is_active);setTaskType(q.task_type??"like");setStartsAt(q.starts_at?q.starts_at.slice(0,16):"");setEndsAt(q.ends_at?q.ends_at.slice(0,16):"");}
 function clear(){setEditingId("");setSlug("");setTitle("");setDescription("");setTaskUrl("");setRewardUsdt("0");setRewardTokens("0");setIsActive(false);setTaskType("like");setStartsAt("");setEndsAt("");}
 async function save(e:FormEvent){e.preventDefault();setBusy(true);setNotice("");try{
  const r=await fetch("/api/admin/quests",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:editingId||undefined,slug,title,description,taskUrl,rewardUsdt:Number(rewardUsdt),rewardTokens:Number(rewardTokens),verificationType:"system",taskType,isActive,startsAt:startsAt?new Date(startsAt).toISOString():null,endsAt:endsAt?new Date(endsAt).toISOString():null})});
  const p=await r.json();if(!r.ok)throw new Error(p.error||"Unable to save quest.");setNotice(editingId?"Quest updated.":"Quest created.");clear();await load();
 }catch(e){setNotice(e instanceof Error?e.message:"Unable to save quest.");}finally{setBusy(false);}}
 async function deleteQuest(q:Quest){
  if(!window.confirm(`Delete "${q.title}"? This also removes its quest submissions. Already-paid rewards and reward ledger history will be preserved.`))return;
  setBusy(true);setNotice("");
  try{
   const r=await fetch("/api/admin/quests",{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:q.id})});
   const p=await r.json();if(!r.ok)throw new Error(p.error||"Unable to delete quest.");
   if(editingId===q.id)clear();
   setNotice("Quest deleted. Existing reward history was preserved.");await load();
  }catch(e){setNotice(e instanceof Error?e.message:"Unable to delete quest.");}finally{setBusy(false);}
 }
 return <section className="mt-8 rounded-3xl border border-[#2b1a12]/10 bg-white p-5 sm:p-7">
  <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-black">Quest management</h2><p className="mt-1 text-sm text-[#765b49]">Create and edit quests, set rewards, publish or pause quests. Choose whether users submit a screenshot or a direct X comment link. Screenshot tasks use AI checks when available; uncertain cases go to admin review.</p></div><button type="button" onClick={load} disabled={busy} className="rounded-xl border px-4 py-2 text-sm font-bold">{busy?"Loading…":"Load quest data"}</button></div>
  {notice&&<p role="status" className="mt-3 rounded-xl bg-[#f8f5f0] p-3 text-sm">{notice}</p>}
  <div className="mt-5 grid gap-5 lg:grid-cols-2">
   <form onSubmit={save} className="space-y-3 rounded-2xl bg-[#f8f5f0] p-4">
    <div className="flex justify-between"><h3 className="font-black">{editingId?"Edit quest":"Create quest"}</h3>{editingId&&<button type="button" onClick={clear} className="text-xs underline">New quest</button>}</div>
    <label className="block text-xs font-bold">URL slug<input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={slug} onChange={e=>setSlug(e.target.value)} className="mt-1 w-full rounded-xl border bg-white px-3 py-2 text-sm"/></label>
    <label className="block text-xs font-bold">Title<input required minLength={3} maxLength={100} value={title} onChange={e=>setTitle(e.target.value)} className="mt-1 w-full rounded-xl border bg-white px-3 py-2 text-sm"/></label>
    <label className="block text-xs font-bold">Task link (where users complete this quest)<input type="url" maxLength={2048} value={taskUrl} onChange={e=>setTaskUrl(e.target.value)} placeholder="https://x.com/your-post or https://example.com/task" className="mt-1 w-full rounded-xl border bg-white px-3 py-2 text-sm"/></label>
    <label className="block text-xs font-bold">Task type<select value={taskType} onChange={e=>setTaskType(e.target.value as Quest["task_type"])} className="mt-1 w-full rounded-xl border bg-white px-3 py-2 text-sm"><option value="like">Like (screenshot)</option><option value="repost">Repost (screenshot)</option><option value="follow">Follow (screenshot)</option><option value="comment">Comment (direct X link)</option><option value="website">Website (screenshot)</option></select></label>
    <label className="block text-xs font-bold">Description<textarea required minLength={5} maxLength={2000} rows={3} value={description} onChange={e=>setDescription(e.target.value)} className="mt-1 w-full rounded-xl border bg-white px-3 py-2 text-sm"/></label>
    <div className="rounded-xl border border-[#2b1a12]/10 bg-white p-3">
     <h4 className="text-sm font-black">Task reward</h4>
     <p className="mt-1 text-xs font-normal text-[#765b49]">Set what a user earns when this quest submission is approved. You can reward USDT, TRIPPY tokens, or both.</p>
     <div className="mt-3 grid grid-cols-2 gap-3">
      <label className="block text-xs font-bold">USDT reward<input type="number" min="0" max="1000000" step="0.01" inputMode="decimal" value={rewardUsdt} onChange={e=>setRewardUsdt(e.target.value)} className="mt-1 w-full rounded-xl border bg-white px-3 py-2 text-sm" placeholder="0.00"/></label>
      <label className="block text-xs font-bold">TRIPPY token reward<input type="number" min="0" max="1000000000000" step="1" inputMode="numeric" value={rewardTokens} onChange={e=>setRewardTokens(e.target.value)} className="mt-1 w-full rounded-xl border bg-white px-3 py-2 text-sm" placeholder="0"/></label>
     </div>
    </div>
    <div className="grid grid-cols-2 gap-3"><label className="block text-xs font-bold">Starts at<input type="datetime-local" value={startsAt} onChange={e=>setStartsAt(e.target.value)} className="mt-1 w-full rounded-xl border bg-white px-2 py-2 text-xs"/></label><label className="block text-xs font-bold">Ends at<input type="datetime-local" value={endsAt} onChange={e=>setEndsAt(e.target.value)} className="mt-1 w-full rounded-xl border bg-white px-2 py-2 text-xs"/></label></div>
    <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" checked={isActive} onChange={e=>setIsActive(e.target.checked)}/>Publish this quest</label>
    <button disabled={busy} className="w-full rounded-xl bg-[#2b1a12] px-4 py-3 text-sm font-bold text-white">{editingId?"Save quest changes":"Create quest"}</button>
   </form>
   <div className="space-y-3"><h3 className="font-black">Quest catalogue ({quests.length})</h3>{quests.map(q=><div key={q.id} className="rounded-2xl border p-4"><div className="flex justify-between gap-2"><div><p className="font-black">{q.title}</p><p className="text-xs text-[#765b49]">{q.slug} · {q.task_type??"like"}</p></div><span className="text-xs font-bold">{q.is_active?"Published":"Paused"}</span></div>{q.task_url&&<a href={q.task_url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs font-bold underline">Open task link</a>}<p className="mt-2 text-xs text-[#765b49]">{"$"}{Number(q.reward_usdt).toFixed(2)} USDT · {Number(q.reward_trippy_tokens).toLocaleString()} TRIPPY</p><div className="mt-3 flex gap-4"><button type="button" disabled={busy} onClick={()=>edit(q)} className="text-xs font-bold underline">Edit quest</button><button type="button" disabled={busy} onClick={()=>deleteQuest(q)} className="text-xs font-bold text-red-700 underline">Delete quest</button></div></div>)}{!quests.length&&<p className="rounded-xl bg-[#f8f5f0] p-4 text-sm">Load quest data to view existing quests.</p>}</div>
  </div>
 </section>;
}
