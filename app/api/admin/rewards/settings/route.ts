import { NextRequest, NextResponse } from "next/server";
import { getCurrentTrippyAdmin, recordAdminAction } from "@/lib/admin-auth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
 const admin=await getCurrentTrippyAdmin();
 if(!admin)return NextResponse.json({error:"Super Admin access required."},{status:403});
 const db=getSupabaseAdmin();
 const [daily,referral]=await Promise.all([
  db.from("trippy_reward_settings").select("daily_checkin_usdt,daily_checkin_trippy_tokens").eq("id",true).maybeSingle(),
  db.from("trippy_referral_settings").select("reward_usdt,reward_trippy_tokens").eq("id",true).maybeSingle()
 ]);
 if(daily.error||referral.error)return NextResponse.json({error:"Unable to load reward settings."},{status:500});
 return NextResponse.json({daily:daily.data,referral:referral.data},{headers:{"Cache-Control":"private, no-store"}});
}

export async function POST(request:NextRequest) {
 const admin=await getCurrentTrippyAdmin();
 if(!admin)return NextResponse.json({error:"Super Admin access required."},{status:403});
 let body:{dailyUsdt?:unknown;dailyTokens?:unknown;referralUsdt?:unknown;referralTokens?:unknown};
 try{body=await request.json();}catch{return NextResponse.json({error:"Invalid request body."},{status:400});}
 const dailyUsdt=Number(body.dailyUsdt),dailyTokens=Number(body.dailyTokens);
 const referralUsdt=Number(body.referralUsdt),referralTokens=Number(body.referralTokens);
 if(!Number.isFinite(dailyUsdt)||!Number.isFinite(referralUsdt)||dailyUsdt<0||referralUsdt<0||
    dailyUsdt>1000000||referralUsdt>1000000||!Number.isSafeInteger(dailyTokens)||!Number.isSafeInteger(referralTokens)||
    dailyTokens<0||referralTokens<0||dailyTokens>1000000000000||referralTokens>1000000000000){
  return NextResponse.json({error:"Enter valid non-negative reward amounts within the allowed limits."},{status:400});
 }
 const {error}=await getSupabaseAdmin().rpc("trippy_admin_update_reward_settings",{
  p_daily_usdt:dailyUsdt,p_daily_tokens:dailyTokens,p_referral_usdt:referralUsdt,p_referral_tokens:referralTokens
 });
 if(error){console.error("Admin reward settings update failed:",error);return NextResponse.json({error:"Unable to save reward settings."},{status:400});}
 await recordAdminAction(admin,"update_reward_settings",null,{daily_usdt:dailyUsdt,daily_tokens:dailyTokens,referral_usdt:referralUsdt,referral_tokens:referralTokens});
 return NextResponse.json({success:true});
}
