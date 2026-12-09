import { NextResponse } from "next/server";
import { getCurrentXUserId } from "@/lib/auth-session";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function POST() {
 const id=await getCurrentXUserId(); if(!id)return NextResponse.json({error:"Unauthorized"},{status:401});
 const {data,error}=await getSupabaseAdmin().rpc("trippy_confirm_onboarding",{p_x_user_id:id});
 if(error)return NextResponse.json({error:error.message.includes("Complete all five")?error.message:"Could not confirm your account."},{status:400});
 return NextResponse.json(Array.isArray(data)?data[0]:data);
}