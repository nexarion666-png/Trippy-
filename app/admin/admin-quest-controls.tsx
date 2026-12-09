"use client";

import { useState } from "react";
import type { FormEvent } from "react";

type Quest = { id:string; slug:string; title:string; description:string; task_url:string|null; reward_usdt:number; reward_trippy_tokens:number; verification_type:"manual"|"admin"|"system"; is_active:boolean; starts_at:string|null; ends_at:string|null };
type Submission = { id:string; x_user_id:string; status:string; proof_url:string|null; submitted_at:string|null; trippy_quests?:{title?:string}|null };

export default function AdminQuestControls() {
 const [quests,setQuests]=useState<Quest[]>([]);
 const [submissions,setSubmissions]=useState<Submission[]>([]);
 const [editingId,setEditingId]=useState("");
 const [slug,setSlug]=useState(""); const [title,setTitle]=useState(""); const [description,setDescription]=useState(""); const [taskUrl,setTaskUrl]=useState("");
 const [rewardUsdt,setRewardUsdt]=useState("0"); const [rewardTokens,setRewardTokens]=useState("0");
 const [verificationType,setVerificationType]=useState("manual"); const [isActive,setIsActive]=useState(false);
 const [startsAt,setStartsAt]=useState(""); const [endsAt,setEndsAt]=useState("");
 const [reviewNote,setReviewNote]=useState(""); const [busy,setBusy]=useState(false); const [notice,setNotice]=useState("");

 async function load() {
  setBusy(true); setNotice("");
  try { const r=await fetch("/api/admin/quests",{cache:"no-store"}); const p=await r.json(); if(!r.ok) throw new Error(p.error||"Unable to load quests."); setQuests(p.quests??[]); setSubmissions(p.submissions??[]); }
  catch(e){setNotice(e instanceof Error?e.message:"Unable to load quests.");} finally{setBusy(false);}
 }
 function edit(q:Quest){setEditingId(q.id);setSlug(q.slug);setTitle(q.title);setDescription(q.description);setTaskUrl(q.task_url??"");setRewardUsdt(String(q.reward_usdt));setRewardTokens(String(q.reward_trippy_tokens));setVerificationType(q.verification_type);setIsActive(q.is_active);setStartsAt(q.starts_at?q.starts_at.slice(0,16):"");setEndsAt(q.ends_at?q.ends_at.slice(0,16):"");}
 function clear(){setEditingId("");setSlug("");setTitle("");setDescription("");setTaskUrl("");setRewardUsdt("0");setRewardTokens("0");setVerificationType("manual");setIsActive(false);setStartsAt("");setEndsAt("");}
 async function save(e:FormEvent){e.preventDefault();setBusy(true);setNotice("");try{
  const r=await fetch("/api/admin/quests",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:editingId||undefined,slug,title,description,taskUrl,rewardUsdt:Number(rewardUsdt),rewardTokens:Number(rewardTokens),verificationType,isActive,startsAt:startsAt?new Date(startsAt).toISOString():null,endsAt:endsAt?new Date(endsAt).toISOString():null})});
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
 async function review(s:Submission,decision:"approve"|"reject"){if(reviewNote.trim().length<3){setNotice("Enter a review note of at least three characters.");return;}if(!window.confirm(decision==="approve"?"Approve and pay this submission?":"Reject this submission?"))return;setBusy(true);setNotice("");try{
  const r=await fetch("/api/admin/quests/review",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({submissionId:s.id,decision,reason:reviewNote})});const p=await r.json();if(!r.ok)throw new Error(p.error||"Quest review failed.");setNotice(decision==="approve"?"Submission approved and reward processed.":"Submission rejected.");setReviewNote("");await load();
 }catch(e){setNotice(e instanceof Error?e.message:"Quest review failed.");}finally{setBusy(false);}}

 return <section className="mt-8 rounded-3xl border border-[#2b1a12]/10 bg-white p-5 sm:p-7">
  <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-black">Quest management</h2><p className="mt-1 text-sm text-[#765b49]">Create and edit quests, set rewards, publish or pause quests, and review proof.</p></div><button type="button" onClick={load} disabled={busy} className="rounded-xl border px-4 py-2 text-sm font-bold">{busy?"Loading…":"Load quest data"}</button></div>
  {notice&&<p role="status" className="mt-3 rounded-xl bg-[#f8f5f0] p-3 text-sm">{notice}</p>}
  <div className="mt-5 grid gap-5 lg:grid-cols-2">
   <form onSubmit={save} className="space-y-3 rounded-2xl bg-[#f8f5f0] p-4">
    <div className="flex justify-between"><h3 className="font-black">{editingId?"Edit quest":"Create quest"}</h3>{editingId&&<button type="button" onClick={clear} className="text-xs underline">New quest</button>}</div>
    <label className="block text-xs font-bold">URL slug<input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={slug} onChange={e=>setSlug(e.target.value)} className="mt-1 w-full rounded-xl border bg-white px-3 py-2 text-sm"/></label>
    <label className="block text-xs font-bold">Title<input required minLength={3} maxLength={100} value={title} onChange={e=>setTitle(e.target.value)} className="mt-1 w-full rounded-xl border bg-white px-3 py-2 text-sm"/></label>
    <label className="block text-xs font-bold">Task link (where users complete this quest)<input type="url" maxLength={2048} value={taskUrl} onChange={e=>setTaskUrl(e.target.value)} placeholder="https://x.com/your-post or https://t.me/your-group" className="mt-1 w-full rounded-xl border bg-white px-3 py-2 text-sm"/></label>
    <label className="block text-xs font-bold">Description<textarea required minLength={5} maxLength={2000} rows={3} value={description} onChange={e=>setDescription(e.target.value)} className="mt-1 w-full rounded-xl border bg-white px-3 py-2 text-sm"/></label>
    <div className="grid grid-cols-2 gap-3"><label className="block text-xs font-bold">USDT reward<input type="number" min="0" step="0.000001" value={rewardUsdt} onChange={e=>setRewardUsdt(e.target.value)} className="mt-1 w-full rounded-xl border bg-white px-3 py-2 text-sm"/></label><label className="block text-xs font-bold">TRIPPY reward<input type="number" min="0" step="1" value={rewardTokens} onChange={e=>setRewardTokens(e.target.value)} className="mt-1 w-full rounded-xl border bg-white px-3 py-2 text-sm"/></label></div>
    <label className="block text-xs font-bold">Verification<select value={verificationType} onChange={e=>setVerificationType(e.target.value)} className="mt-1 w-full rounded-xl border bg-white px-3 py-2 text-sm"><option value="manual">Manual review</option><option value="admin">Admin verification</option><option value="system">System verification</option></select></label>
    <div className="grid grid-cols-2 gap-3"><label className="block text-xs font-bold">Starts at<input type="datetime-local" value={startsAt} onChange={e=>setStartsAt(e.target.value)} className="mt-1 w-full rounded-xl border bg-white px-2 py-2 text-xs"/></label><label className="block text-xs font-bold">Ends at<input type="datetime-local" value={endsAt} onChange={e=>setEndsAt(e.target.value)} className="mt-1 w-full rounded-xl border bg-white px-2 py-2 text-xs"/></label></div>
    <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" checked={isActive} onChange={e=>setIsActive(e.target.checked)}/>Publish this quest</label>
    <button disabled={busy} className="w-full rounded-xl bg-[#2b1a12] px-4 py-3 text-sm font-bold text-white">{editingId?"Save quest changes":"Create quest"}</button>
   </form>
   <div className="space-y-3"><h3 className="font-black">Quest catalogue ({quests.length})</h3>{quests.map(q=><div key={q.id} className="rounded-2xl border p-4"><div className="flex justify-between gap-2"><div><p className="font-black">{q.title}</p><p className="text-xs text-[#765b49]">{q.slug}</p></div><span className="text-xs font-bold">{q.is_active?"Published":"Paused"}</span></div>{q.task_url&&<a href={q.task_url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs font-bold underline">Open task link</a>}<p className="mt-2 text-xs text-[#765b49]">{"$"}{Number(q.reward_usdt).toFixed(2)} USDT · {Number(q.reward_trippy_tokens).toLocaleString()} TRIPPY</p><div className="mt-3 flex gap-4"><button type="button" disabled={busy} onClick={()=>edit(q)} className="text-xs font-bold underline">Edit quest</button><button type="button" disabled={busy} onClick={()=>deleteQuest(q)} className="text-xs font-bold text-red-700 underline">Delete quest</button></div></div>)}{!quests.length&&<p className="rounded-xl bg-[#f8f5f0] p-4 text-sm">Load quest data to view existing quests.</p>}</div>
  </div>
  <div className="mt-8 border-t pt-6"><h3 className="text-lg font-black">Pending submissions ({submissions.length})</h3><label className="mt-3 block text-xs font-bold">Review note<textarea value={reviewNote} onChange={e=>setReviewNote(e.target.value)} minLength={3} maxLength={500} rows={2} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm" placeholder="Explain the approval or rejection."/></label>
   <div className="mt-4 space-y-3">{submissions.map(s=><div key={s.id} className="rounded-2xl border p-4"><p className="font-black">{s.trippy_quests?.title??"Quest submission"}</p><p className="mt-1 break-all text-xs text-[#765b49]">X user ID: {s.x_user_id}</p><p className="mt-1 text-xs text-[#765b49]">{s.submitted_at?new Date(s.submitted_at).toLocaleString():"—"}</p>{s.proof_url&&<a href={s.proof_url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs font-bold underline">Open proof</a>}<div className="mt-3 flex gap-2"><button type="button" disabled={busy} onClick={()=>review(s,"approve")} className="flex-1 rounded-xl bg-green-700 px-3 py-2 text-xs font-bold text-white">Approve and pay</button><button type="button" disabled={busy} onClick={()=>review(s,"reject")} className="flex-1 rounded-xl bg-red-700 px-3 py-2 text-xs font-bold text-white">Reject</button></div></div>)}{!submissions.length&&<p className="rounded-xl bg-[#f8f5f0] p-4 text-sm">Load quest data to check submissions.</p>}</div>
  </div>
 </section>;
}
