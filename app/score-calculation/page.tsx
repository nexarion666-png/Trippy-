"use client";
import {useEffect,useMemo,useState} from "react";

type ScoreData={completed:boolean;score:number;score_breakdown:Record<string,number>;estimated_usdt:number;estimated_trippy_tokens:number;tasks:{key:string;done:boolean;opened:boolean}[]};
const categories=[
 {key:"accountAge",label:"Account age",detail:"Based on how long your X account has been active."},
 {key:"followers",label:"Followers",detail:"Based on the audience following your X account."},
 {key:"posts",label:"Posts",detail:"Based on the number of posts published from your account."},
 {key:"engagement",label:"Engagement",detail:"Based on the likes your posts have received."},
 {key:"activityQuality",label:"Activity & quality",detail:"Based on your account's community presence and follower-to-following balance."},
];
export default function ScoreCalculationPage(){
 const [data,setData]=useState<ScoreData|null>(null);
 const [visible,setVisible]=useState(0);
 const [shown,setShown]=useState<Record<string,number>>({});
 const [total,setTotal]=useState(0);
 const [error,setError]=useState("");
 const [finished,setFinished]=useState(false);
 const [continuing,setContinuing]=useState(false);
 const targets=useMemo(()=>categories.map(c=>Math.max(0,Number(data?.score_breakdown?.[c.key]??0))),[data]);
 useEffect(()=>{
  let cancelled=false;
  fetch("/api/onboarding",{cache:"no-store"}).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error||"Could not load your X score.");if(!cancelled)setData(d);}).catch(e=>{if(!cancelled)setError(e instanceof Error?e.message:"Could not load your score.");});
  return ()=>{cancelled=true;};
 },[]);
 useEffect(()=>{
  if(!data)return;
  let categoryIndex=0;
  let value=0;
  let totalValue=0;
  const targetTotal=Math.max(0,Number(data.score??0));
  const timers:number[]=[];
  const revealNext=()=>{
   if(categoryIndex>=categories.length){
    const totalTimer=window.setInterval(()=>{
     totalValue=Math.min(targetTotal,totalValue+Math.max(1,Math.ceil(targetTotal/45)));
     setTotal(totalValue);
     if(totalValue>=targetTotal){window.clearInterval(totalTimer);setFinished(true);}
    },24);
    timers.push(totalTimer);
    return;
   }
   const key=categories[categoryIndex].key;
   const target=targets[categoryIndex]??0;
   setVisible(categoryIndex+1);
   value=0;
   const timer=window.setInterval(()=>{
    value=Math.min(target,value+Math.max(1,Math.ceil(target/35)));
    setShown(prev=>({...prev,[key]:value}));
    if(value>=target){
     window.clearInterval(timer);
     categoryIndex++;
     const pause=window.setTimeout(revealNext,420);
     timers.push(pause);
    }
   },26);
   timers.push(timer);
  };
  const start=window.setTimeout(revealNext,350);
  timers.push(start);
  return ()=>timers.forEach(t=>{window.clearInterval(t);window.clearTimeout(t);});
 },[data,targets]);
 async function continueNext(){
  if(!data||continuing)return;
  setContinuing(true);
  window.location.replace(data.completed?"/dashboard":"/onboarding");
 }
 if(error)return <main className="trippy-forest-page min-h-screen p-6 text-white"><p>{error}</p><a className="underline" href="/login">Reconnect X</a></main>;
 return <main className="trippy-forest-page min-h-screen px-5 py-10 text-[#2b1a12]">
  <div className="mx-auto max-w-2xl">
   <header className="text-center"><p className="text-sm font-black tracking-[.25em] text-[#e5c27b]">TRIPPY</p><h1 className="mt-4 text-3xl font-black text-[#f4e6c5] sm:text-4xl">Calculating your X reputation</h1><p className="mt-3 text-sm text-white/70">Reviewing your connected account, one category at a time.</p></header>
   <section className="trippy-wood-panel mt-8 rounded-3xl p-6">
    <div className="text-center"><p className="text-xs font-bold uppercase tracking-[.2em] text-[#e5c27b]">Your reputation score</p><p className="mt-2 text-6xl font-black tabular-nums text-[#fff0ce]">{total}</p></div>
    <div className="mt-6 space-y-3">
     {categories.map((item,index)=><div key={item.key} className={`rounded-2xl border p-4 transition-all duration-500 ${index<visible?"translate-y-0 border-[#d7b77b]/50 bg-white/10 opacity-100":"translate-y-2 border-white/5 bg-black/10 opacity-35"}`}>
      <div className="flex items-start justify-between gap-4"><div><h2 className="font-black text-[#fff0ce]">{item.label}</h2><p className="mt-1 text-sm leading-5 text-white/70">{item.detail}</p></div><span className="shrink-0 rounded-xl bg-[#f0dfb9] px-3 py-2 text-sm font-black tabular-nums text-[#49321d]">{shown[item.key]??0} pts</span></div>
     </div>)}
    </div>
    {finished&&<button onClick={continueNext} disabled={continuing} className="mt-7 w-full rounded-xl bg-[#e4c784] px-5 py-4 font-black text-[#302012] disabled:opacity-60">{continuing?"Opening Trippy…":"Continue"}</button>}
   </section>
  </div>
 </main>;
}
