import {NextRequest,NextResponse} from "next/server";
import {getCurrentXUserId} from "@/lib/auth-session";
import {getSupabaseAdmin} from "@/lib/supabase-admin";
export const runtime="nodejs"; export const dynamic="force-dynamic";
export async function POST(request:NextRequest){
 const xUserId=await getCurrentXUserId();if(!xUserId)return NextResponse.json({error:"Unauthorized"},{status:401});
 const body=await request.json().catch(()=>null) as {questId?:unknown}|null;
 if(typeof body?.questId!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.questId))return NextResponse.json({error:"A valid quest is required."},{status:400});
 const {data,error}=await getSupabaseAdmin().rpc("trippy_complete_quest",{p_x_user_id:xUserId,p_quest_id:body.questId});
 if(error){const m=error.message||"";const status=/already been completed/i.test(m)?409:/open this task link/i.test(m)?400:/not currently available/i.test(m)?404:500;if(status===500)console.error("Quest completion RPC failed:",error);return NextResponse.json({error:status===500?"We could not confirm this quest. Please try again.":m},{status});}
 const result=Array.isArray(data)?data[0]:data;return NextResponse.json(result??{completed:true});
}