import { getCurrentXUserId } from "@/lib/auth-session";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export type TrippyAdmin = {
  x_user_id: string;
  x_username: string;
  role: "super_admin";
};

export async function getCurrentTrippyAdmin(): Promise<TrippyAdmin | null> {
  const xUserId = await getCurrentXUserId();
  if (!xUserId) return null;

  const { data, error } = await getSupabaseAdmin()
    .from("trippy_admin_allowlist")
    .select("x_user_id, x_username, role, is_active")
    .eq("x_user_id", xUserId)
    .eq("is_active", true)
    .maybeSingle();

  if (error || !data || data.role !== "super_admin") return null;
  return { x_user_id: data.x_user_id, x_username: data.x_username, role: data.role };
}

export async function recordAdminAction(
  admin: TrippyAdmin,
  action: string,
  targetXUserId: string | null = null,
  details: Record<string, unknown> = {},
) {
  const { error } = await getSupabaseAdmin()
    .from("trippy_admin_audit_log")
    .insert({
      actor_x_user_id: admin.x_user_id,
      actor_username: admin.x_username,
      action,
      target_x_user_id: targetXUserId,
      details,
    });
  if (error) console.error("Trippy admin audit log write failed:", error);
}
