import { NextResponse } from "next/server";
import { getCurrentTrippyAdmin,recordAdminAction } from "@/lib/admin-auth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export const runtime="nodejs";
export const dynamic="force-dynamic";

export async function GET(){
 const admin=await getCurrentTrippyAdmin();if(!admin)return NextResponse.json({error:"Super Admin access required."},{status:403});
 const db=getSupabaseAdmin();
 const {data:referrals,error}=await db.from("trippy_referrals").select("*").order("qualified_at",{ascending:false}).limit(500);
 if(error){console.error("Admin referrals query failed:",error);return NextResponse.json({error:"Unable to load referral records."},{status:500});}
 const ids=[...new Set((referrals??[]).flatMap(r=>[r.referrer_x_user_id,r.referred_x_user_id]))];
 const profiles=ids.length?await db.from("trippy_profiles").select("x_user_id,x_username,created_at,onboarding_completed_at").in("x_user_id",ids):{data:[],error:null};
 if(profiles.error)return NextResponse.json({error:"Unable to load referral user details."},{status:500});
 const byId=new Map((profiles.data??[]).map(p=>[p.x_user_id,p]));
 await recordAdminAction(admin,"view_referral_management",null,{records:referrals?.length??0});
 return NextResponse.json({referrals:(referrals??[]).map(r=>({...r,referrer:byId.get(r.referrer_x_user_id)??null,referred:byId.get(r.referred_x_user_id)??null}))},{headers:{"Cache-Control":"private, no-store"}});
}
