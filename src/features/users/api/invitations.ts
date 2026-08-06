import { supabase } from "@/lib/supabase/client";
import type { EmployeeInvitation } from "@/types/database";
import type { Role } from "@/types/domain";

export async function fetchPendingInvitations(companyId: string): Promise<EmployeeInvitation[]> {
  const { data, error } = await supabase
    .from("employee_invitations")
    .select("*")
    .eq("company_id", companyId)
    .eq("status", "pending")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

/**
 * Calls the invite_employee() database function (SECURITY DEFINER — see
 * supabase/migrations/20260101000007_rbac_helpers.sql). The raw token comes
 * back exactly once; only its hash is ever persisted. In production this
 * would be handed to an Edge Function to email — there is no email delivery
 * wired up yet (see docs/RLS_MODEL.md §11).
 */
export async function inviteEmployee(companyId: string, email: string, roleCode: Role) {
  const { data, error } = await supabase
    .rpc("invite_employee", { p_company_id: companyId, p_email: email, p_role_code: roleCode })
    .single();
  if (error) throw error;
  return data as { invitation_id: string; token: string };
}

export async function resetInvitation(invitationId: string) {
  const { data, error } = await supabase.rpc("reset_employee_invitation", { p_invitation_id: invitationId }).single();
  if (error) throw error;
  return data as { invitation_id: string; token: string };
}

export async function revokeInvitation(invitationId: string) {
  const { error } = await supabase
    .from("employee_invitations")
    .update({ status: "revoked", revoked_at: new Date().toISOString() })
    .eq("id", invitationId);
  if (error) throw error;
}
