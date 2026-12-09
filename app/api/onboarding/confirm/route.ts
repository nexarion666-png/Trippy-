import { NextResponse } from "next/server";
import { getCurrentXUserId } from "@/lib/auth-session";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function POST() {
 const id=await getCurrentXUserId(); if(!id)return NextResponse.json({error:"Unauthorized"},{status:401});
 const db=getSupabaseAdmin();
 const {count,error:taskError}=await db.from("trippy_onboarding_progress").select("task_key",{count:"exact",head:true}).eq("x_user_id",id);
 if(taskError){console.error("Onboarding task check failed",taskError);return NextResponse.json({error:"We couldn't check your onboarding tasks. Please try again."},{status:500});}
 if((count??0)<5)return NextResponse.json({error:"Please complete all five onboarding tasks first."},{status:400});
 const {data,error}=await db.rpc("trippy_confirm_onboarding",{p_x_user_id:id});
 if(error){console.error("Onboarding confirmation RPC failed",error);return NextResponse.json({error:"We couldn't confirm your account just now. Please try again shortly."},{status:500});}
 return NextResponse.json(Array.isArray(data)?data[0]:data);
}
