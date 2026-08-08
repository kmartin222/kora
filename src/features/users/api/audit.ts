import { supabase } from "@/lib/supabase/client";
import type { AuditLog } from "@/types/database";

/**
 * "Review account activity": every administrative change to this
 * membership — approvals, suspensions, terminations, role/location
 * changes — captured by trg_audit_user_company_memberships
 * (supabase/migrations/20260101000015_triggers.sql). Only visible to
 * supervisor/company_admin per audit_logs' RLS policy, same as everywhere
 * else audit_logs is read.
 */
export async function fetchMembershipActivity(membershipId: string): Promise<AuditLog[]> {
  const { data, error } = await supabase
    .from("audit_logs")
    .select("*")
    .eq("entity_type", "user_company_memberships")
    .eq("entity_id", membershipId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}
