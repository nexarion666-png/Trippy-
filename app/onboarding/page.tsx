"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
const tasks=[
{key:"follow_x",title:"Follow Trippy on X",detail:"Follow our official X account.",url:"https://x.com/trippyofficia11"},
{key:"repost_post",title:"Repost the announcement",detail:"Repost the official Trippy announcement.",url:"https://x.com/trippyofficia11/status/2130626726187204631"},
{key:"like_post",title:"Like the announcement",detail:"Like the same announcement post.",url:"https://x.com/trippyofficia11/status/2130626726187204631"},
{key:"comment_post",title:"Comment on the announcement",detail:"Leave a comment on the announcement.",url:"https://x.com/trippyofficia11/status/2130626726187204631"},
{key:"join_telegram",title:"Join Trippy Telegram",detail:"Join our official Telegram community.",url:"https://t.me/trippyiofficial"}] as const;
type Data={completed:boolean;score:number;score_breakdown:Record<string,number>;estimated_usdt:number;estimated_trippy_tokens:number;tasks:{key:string;done:boolean;opened:boolean}[]};
export default function OnboardingPage(){
 const [data,setData]=useState<Data|null>(null),[confirming,setConfirming]=useState<string|null>(null),[busy,setBusy]=useState(false),[opening,setOpening]=useState<string|null>(null),[message,setMessage]=useState("");
 async function load(){const r=await fetch("/api/onboarding",{cache:"no-store"}),d=await r.json();if(!r.ok)throw Error(d.error||"Unable to load onboarding.");if(d.completed){window.location.replace("/dashboard");return;}setData(d);}
 useEffect(()=>{load().catch(e=>setMessage(e.message));},[]);
 async function markOpened(key:string){setOpening(key);setMessage("");try{const r=await fetch("/api/onboarding/open",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({taskKey:key})}),d=await r.json();if(!r.ok)throw Error(d.error||"Could not record task link.");setData(current=>current?{...current,tasks:current.tasks.map(task=>task.key===key?{...task,opened:true}:task)}:current);}catch(e){setMessage(e instanceof Error?e.message:"Could not record task link.");}finally{setOpening(null);}}
 async function markDone(key:string){setBusy(true);setMessage("");try{const r=await fetch("/api/onboarding",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({taskKey:key})}),d=await r.json();if(!r.ok)throw Error(d.error||"Could not save.");setConfirming(null);await load();}catch(e){setMessage(e instanceof Error?e.message:"Could not save.");}finally{setBusy(false);}}
 async function finish(){setBusy(true);try{const r=await fetch("/api/onboarding/confirm",{method:"POST"}),d=await r.json();if(!r.ok)throw Error(d.error);window.location.href="/dashboard?onboarding=complete";}catch(e){setMessage(e instanceof Error?e.message:"Confirmation failed.");setBusy(false);}}
 if(!data)return <main className="trippy-forest-page min-h-screen p-8 text-[#2b1a12]">Loading your onboarding…</main>;
 return <main className="trippy-forest-page min-h-screen px-5 py-10 text-[#2b1a12]"><div className="mx-auto max-w-2xl"><header className="flex items-center justify-between"><Link href="/" className="text-lg font-black tracking-[.17em]">TRIPPY</Link><span className="text-xs font-bold text-green-800">X CONNECTED</span></header>
 <section className="trippy-wood-panel mt-8 rounded-3xl p-7"><p className="text-xs font-bold uppercase tracking-[.2em] text-[#d1a77c]">One-time X snapshot</p><h1 className="mt-2 text-3xl font-black">Finish setting up Trippy</h1><p className="mt-3 text-sm text-white/70">Your score is already calculated. Complete all five tasks, then confirm your account to move your snapshot reward into your main balance.</p><div className="mt-6 text-center"><p className="text-4xl font-black tabular-nums">{data.score}</p><p className="text-xs text-white/60">Reputation score</p></div></section>
 <section className="trippy-wood-panel mt-6 rounded-3xl p-6">
  <h2 className="text-xl font-black">Your reputation breakdown</h2>
  <div className="mt-4 space-y-3">
   {[
    ["Account age","accountAge"],
    ["Followers","followers"],
    ["Posts","posts"],
    ["Engagement","engagement"],
    ["Activity & quality","activityQuality"],
   ].map(([label,key],index)=><div key={key} className="flex items-start justify-between gap-4 rounded-xl border border-white/10 bg-white/5 p-3" style={{animation:"scoreReveal .55s ease both",animationDelay:`${index*180}ms`}}><div><h3 className="font-bold">{label}</h3></div><span className="shrink-0 rounded-lg bg-[#d5b47b]/20 px-3 py-2 text-sm font-black text-[#f0dfb8]">{Number(data.score_breakdown?.[key]??0)} pts</span></div>)}
  </div>
 </section>
 <section className="trippy-parchment mt-6 rounded-3xl p-6"><h2 className="text-xl font-black">Onboarding tasks</h2><p className="mt-1 text-sm text-[#765b49]">Open each task link first. Return here, tap Done, then confirm a second time.</p><div className="mt-5 space-y-3">{tasks.map((task,i)=>{const status=data.tasks.find(t=>t.key===task.key);const done=!!status?.done;const opened=!!status?.opened;return <article key={task.key} className="rounded-2xl border border-[#2b1a12]/10 p-4"><div className="flex items-start gap-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#f5eee7] text-sm font-black">{done?"✓":i+1}</span><div className="min-w-0 flex-1"><h3 className="font-black">{task.title}</h3><p className="mt-1 text-sm text-[#765b49]">{task.detail}</p><a href={task.url} target="_blank" rel="noreferrer" onClick={()=>markOpened(task.key)} className="mt-2 inline-block text-sm font-bold text-[#9a6847] underline">Open task</a>{opening===task.key&&<p className="mt-1 text-xs text-[#765b49]">Recording link opened…</p>}{done?<p className="mt-2 text-xs font-bold text-green-700">Confirmed complete</p>:confirming===task.key?<div className="mt-3 rounded-xl bg-[#f8f5f0] p-3"><p className="text-sm font-semibold">Have you completed this task?</p><div className="mt-2 flex gap-2"><button onClick={()=>markDone(task.key)} disabled={busy} className="rounded-lg bg-[#2b1a12] px-3 py-2 text-xs font-bold text-white disabled:opacity-40">Yes, I completed it</button><button onClick={()=>setConfirming(null)} className="rounded-lg border px-3 py-2 text-xs font-bold">Cancel</button></div></div>:<button onClick={()=>{if(!opened){setMessage("Please open this task link first.");return;}setConfirming(task.key);}} disabled={!opened||busy} className="mt-3 rounded-lg border border-[#9a6847] px-3 py-2 text-xs font-bold disabled:opacity-40">{opened?"Done":"Open task first"}</button>}</div></div></article>;})}</div>
 <button onClick={finish} disabled={busy||data.tasks.some(t=>!t.done)} className="mt-6 w-full rounded-xl bg-[#2b1a12] px-5 py-4 text-sm font-black text-white disabled:opacity-40">{busy?"Confirming account…":"Confirm Account & Credit Snapshot Reward"}</button>{message&&<p role="status" className="mt-4 text-sm font-semibold text-red-700">{message}</p>}
 </section></div></main>;
}
