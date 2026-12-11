import Link from "next/link";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const sections=[
["User management","Search members, inspect accounts, adjust balances and manage suspensions.","/admin/users"],
["Quest management","Create, edit, publish and reward quests.","/admin/quests"],
["Quest submissions","Review proof submissions and AI review outcomes.","/admin/submissions"],
["Reward settings","Configure daily check-in and referral rewards.","/admin/rewards"],
["Onboarding activity","Inspect onboarding task activity.","/admin/onboarding"],
["Referral management","Inspect referral qualification and payout status.","/admin/referrals"],
["Super Admin access","Enable or disable approved administrator accounts.","/admin/access"],
["Platform statistics","View Trippy platform record counts.","/admin/statistics"],
["Authorized admins","Review approved Super Admin identities.","/admin/authorized-admins"],
["Recent users","Browse the latest registered profiles.","/admin/recent-users"],
["Referral activity","Review referral attribution records.","/admin/referral-activity"],
["Reward ledger","Inspect recorded reward transactions.","/admin/reward-ledger"],
["Admin audit log","Review administrative actions and access events.","/admin/audit-log"]];
export default async function AdminPage(){
 const db=getSupabaseAdmin();
 const q=await Promise.all([
 db.from("trippy_profiles").select("x_user_id",{count:"exact",head:true}),
 db.from("trippy_profiles").select("x_user_id",{count:"exact",head:true}).not("onboarding_completed_at","is",null),
 db.from("trippy_quests").select("id",{count:"exact",head:true}),
 db.from("trippy_quest_submissions").select("id",{count:"exact",head:true}).eq("status","pending"),
 db.from("trippy_referrals").select("id",{count:"exact",head:true}),
 db.from("trippy_reward_ledger").select("id",{count:"exact",head:true})]);
 const labels=["Registered users","Onboarded users","Quests","Pending submissions","Referrals","Reward records"];
 return <main className="mx-auto max-w-7xl px-4 py-7 pb-16 sm:px-6"><p className="text-xs font-bold uppercase tracking-[.18em] text-[#9a6847]">Control centre</p><h1 className="mt-1 text-3xl font-black">Admin dashboard</h1><p className="mt-2 text-sm text-[#765b49]">Open a feature below or use the three-line menu at the top right. Every admin section has its own page.</p><section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">{labels.map((v,i)=><div key={v} className="rounded-2xl border border-[#2b1a12]/10 bg-white p-4"><p className="text-xs text-[#765b49]">{v}</p><p className="mt-2 text-2xl font-black">{q[i].count??"—"}</p></div>)}</section><section className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{sections.map(([title,desc,href])=><Link key={href} href={href} className="rounded-3xl border border-[#2b1a12]/10 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-[#9a6847]/50 hover:shadow-md"><span className="text-xl text-[#9a6847]">↗</span><h2 className="mt-3 text-lg font-black">{title}</h2><p className="mt-2 text-sm leading-6 text-[#765b49]">{desc}</p><p className="mt-4 text-xs font-black text-[#9a6847]">Open section →</p></Link>)}</section></main>;
}