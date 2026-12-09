import { NextResponse } from "next/server";
import { getCurrentTrippyAdmin, recordAdminAction } from "@/lib/admin-auth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export const runtime="nodejs";
export const dynamic="force-dynamic";

export async function GET(){
 const admin=await getCurrentTrippyAdmin();
 if(!admin)return NextResponse.json({error:"Super Admin access required."},{status:403});
 const db=getSupabaseAdmin();
 const [completed,opened]=await Promise.all([
  db.from("trippy_onboarding_progress").select("x_user_id,task_key,completed_at,trippy_profiles(x_username,onboarding_completed_at)").order("completed_at",{ascending:false}).limit(1000),
  db.from("trippy_onboarding_task_opens").select("x_user_id,task_key,opened_at,trippy_profiles(x_username,onboarding_completed_at)").order("opened_at",{ascending:false}).limit(1000)
 ]);
 if(completed.error||opened.error){console.error("Admin onboarding query failed:",completed.error||opened.error);return NextResponse.json({error:"Unable to load onboarding task activity."},{status:500});}
 await recordAdminAction(admin,"view_onboarding_activity");
 return NextResponse.json({completed:completed.data??[],opened:opened.data??[]},{headers:{"Cache-Control":"private, no-store"}});
}
