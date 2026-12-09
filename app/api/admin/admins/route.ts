import { NextRequest,NextResponse } from "next/server";
import { getCurrentTrippyAdmin,recordAdminAction } from "@/lib/admin-auth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export const runtime="nodejs";
export const dynamic="force-dynamic";

export async function GET(){
 const admin=await getCurrentTrippyAdmin();if(!admin)return NextResponse.json({error:"Super Admin access required."},{status:403});
 const {data,error}=await getSupabaseAdmin().from("trippy_admin_allowlist").select("x_username,x_user_id,role,is_active,bound_at").order("x_username");
 if(error)return NextResponse.json({error:"Unable to load admin accounts."},{status:500});
 return NextResponse.json({admins:data??[]},{headers:{"Cache-Control":"private, no-store"}});
}

export async function POST(request:NextRequest){
 const admin=await getCurrentTrippyAdmin();if(!admin)return NextResponse.json({error:"Super Admin access required."},{status:403});
 let body:{username?:unknown;active?:unknown};try{body=await request.json();}catch{return NextResponse.json({error:"Invalid request body."},{status:400});}
 const username=typeof body.username==="string"?body.username.trim().toLowerCase():"";
 if(!/^[a-z0-9_]{1,30}$/.test(username)||typeof body.active!=="boolean")return NextResponse.json({error:"Choose a valid admin account and status."},{status:400});
 const db=getSupabaseAdmin();
 const {data:target,error:lookupError}=await db.from("trippy_admin_allowlist").select("x_username,x_user_id,is_active").eq("x_username",username).maybeSingle();
 if(lookupError||!target)return NextResponse.json({error:"Admin account not found."},{status:404});
 if(target.x_user_id===admin.x_user_id&&!body.active)return NextResponse.json({error:"You cannot disable your own Super Admin access."},{status:400});
 if(!body.active){
  const {count,error}=await db.from("trippy_admin_allowlist").select("x_username",{count:"exact",head:true}).eq("is_active",true);
  if(error||Number(count??0)<=1)return NextResponse.json({error:"At least one active Super Admin must remain."},{status:400});
 }
 const {data,error}=await db.from("trippy_admin_allowlist").update({is_active:body.active}).eq("x_username",username).select("x_username,x_user_id,role,is_active").single();
 if(error)return NextResponse.json({error:"Unable to update admin access."},{status:500});
 await recordAdminAction(admin,body.active?"enable_super_admin":"disable_super_admin",target.x_user_id,{target_username:username});
 return NextResponse.json({admin:data});
}
