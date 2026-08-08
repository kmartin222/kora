import { supabase } from "@/lib/supabase/client";
import type { AuditLog, UserProfile } from "@/types/database";

export interface AuditLogWithActor extends AuditLog {
  user_profiles: Pick<UserProfile, "first_name" | "last_name"> | null;
}

/** Company-wide audit trail — same audit_logs table and RLS (supervisor/
 * company_admin only) as the per-employee activity view. */
export async function fetchCompanyAuditLog(companyId: string): Promise<AuditLogWithActor[]> {
  const { data, error } = await supabase
    .from("audit_logs")
    .select("*, user_profiles ( first_name, last_name )")
    .eq("company_id", companyId)
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw error;
  return (data ?? []) as unknown as AuditLogWithActor[];
}
