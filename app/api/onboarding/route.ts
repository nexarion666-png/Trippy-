import { NextRequest, NextResponse } from "next/server";
import { getCurrentXUserId } from "@/lib/auth-session";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const TASKS = ["follow_x","repost_post","like_post","comment_post","join_telegram"] as const;
export async function GET() {
 const id=await getCurrentXUserId(); if(!id)return NextResponse.json({error:"Unauthorized"},{status:401});
 const db=getSupabaseAdmin();
 const [p,t]=await Promise.all([db.from("trippy_profiles").select("onboarding_completed_at,score,estimated_usdt,estimated_trippy_tokens").eq("x_user_id",id).maybeSingle(),db.from("trippy_onboarding_progress").select("task_key").eq("x_user_id",id)]);
 if(p.error||t.error||!p.data)return NextResponse.json({error:"Could not load onboarding."},{status:500});
 return NextResponse.json({completed:!!p.data.onboarding_completed_at,score:p.data.score??0,estimated_usdt:p.data.estimated_usdt??0,estimated_trippy_tokens:p.data.estimated_trippy_tokens??0,tasks:TASKS.map(key=>({key,done:(t.data??[]).some(x=>x.task_key===key)}))},{headers:{"Cache-Control":"private, no-store"}});
}
export async function POST(req:NextRequest) {
 const id=await getCurrentXUserId(); if(!id)return NextResponse.json({error:"Unauthorized"},{status:401});
 const body=await req.json().catch(()=>null) as {taskKey?:string}|null;
 if(!body?.taskKey||!TASKS.includes(body.taskKey as typeof TASKS[number]))return NextResponse.json({error:"Invalid task."},{status:400});
 const {error}=await getSupabaseAdmin().from("trippy_onboarding_progress").upsert({x_user_id:id,task_key:body.taskKey,completed_at:new Date().toISOString()},{onConflict:"x_user_id,task_key"});
 if(error)return NextResponse.json({error:"Could not save task confirmation."},{status:500});
 return NextResponse.json({saved:true});
}