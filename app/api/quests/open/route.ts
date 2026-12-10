import {NextRequest,NextResponse} from "next/server";
import {getCurrentXUserId} from "@/lib/auth-session";
import {getSupabaseAdmin} from "@/lib/supabase-admin";
export const runtime="nodejs"; export const dynamic="force-dynamic";
export async function POST(request:NextRequest){
 const xUserId=await getCurrentXUserId();if(!xUserId)return NextResponse.json({error:"Unauthorized"},{status:401});
 const body=await request.json().catch(()=>null) as {questId?:unknown}|null;
 if(typeof body?.questId!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.questId))return NextResponse.json({error:"A valid quest is required."},{status:400});
 const db=getSupabaseAdmin();const {data:profile}=await db.from("trippy_profiles").select("onboarding_completed_at").eq("x_user_id",xUserId).maybeSingle();
 if(!profile?.onboarding_completed_at)return NextResponse.json({error:"Complete onboarding first."},{status:403});
 const {data:quest,error}=await db.from("trippy_quests").select("id,is_active,starts_at,ends_at,task_url").eq("id",body.questId).maybeSingle();
 if(error)return NextResponse.json({error:"Unable to verify this task."},{status:500});
 const now=Date.now();if(!quest||!quest.is_active||!quest.task_url||(quest.starts_at&&new Date(quest.starts_at).getTime()>now)||(quest.ends_at&&new Date(quest.ends_at).getTime()<=now))return NextResponse.json({error:"This task is not currently available."},{status:404});
 const {error:saveError}=await db.from("trippy_user_quests").upsert({x_user_id:xUserId,quest_id:body.questId,opened_at:new Date().toISOString()},{onConflict:"x_user_id,quest_id"});
 if(saveError){console.error("Quest task-open tracking failed:",saveError);return NextResponse.json({error:"Could not record that you opened this task."},{status:500});}
 return NextResponse.json({opened:true});
}