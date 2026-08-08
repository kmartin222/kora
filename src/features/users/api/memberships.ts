import { supabase } from "@/lib/supabase/client";
import type { Company, CompanyLocation, UserCompanyMembership, UserProfile, UserRole } from "@/types/database";
import type { MembershipStatus, Role } from "@/types/domain";

export interface MembershipWithRelations extends UserCompanyMembership {
  // Full profile, not a narrow Pick — the detail page's General Info /
  // Emergency Contact / avatar sections all need fields (preferred_language,
  // timezone, middle_name, ...) beyond what the list view uses.
  user_profiles: UserProfile | null;
  user_roles: Pick<UserRole, "id" | "code" | "name"> | null;
  company_locations: Pick<CompanyLocation, "id" | "name"> | null;
}

// user_company_memberships has several FKs into user_profiles (user_id,
// approved_by, invited_by, suspended_by, terminated_by, ...), so the embed
// must be disambiguated by FK name — PostgREST rejects an ambiguous
// "user_profiles(...)" embed outright rather than guessing.
const MEMBERSHIP_SELECT = `
  *,
  user_profiles!user_company_memberships_user_id_fkey ( * ),
  user_roles ( id, code, name ),
  company_locations ( id, name )
`;

/** All of the current user's (non-deleted) memberships, across any company. v1 UI assumes one, but the query never does. */
export async function fetchMyMemberships(userId: string): Promise<MembershipWithRelations[]> {
  const { data, error } = await supabase
    .from("user_company_memberships")
    .select(MEMBERSHIP_SELECT)
    .eq("user_id", userId)
    .is("deleted_at", null)
    .order("created_at", { ascending: true });

  if (error) throw error;
  return (data ?? []) as unknown as MembershipWithRelations[];
}

export interface EmployeeListFilters {
  status?: MembershipStatus;
  roleCode?: Role;
  locationId?: string;
  search?: string;
}

export async function fetchCompanyMembers(
  companyId: string,
  filters: EmployeeListFilters = {},
): Promise<MembershipWithRelations[]> {
  let query = supabase
    .from("user_company_memberships")
    .select(MEMBERSHIP_SELECT)
    .eq("company_id", companyId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  if (filters.status) query = query.eq("status", filters.status);
  if (filters.locationId) query = query.eq("primary_location_id", filters.locationId);

  const { data, error } = await query;
  if (error) throw error;

  let rows = (data ?? []) as unknown as MembershipWithRelations[];

  // Role and free-text search are filtered client-side — they touch embedded
  // relations PostgREST can't cheaply filter on in one round trip at this scale.
  if (filters.roleCode) {
    rows = rows.filter((r) => r.user_roles?.code === filters.roleCode);
  }
  if (filters.search) {
    const q = filters.search.trim().toLowerCase();
    rows = rows.filter((r) => {
      const p = r.user_profiles;
      if (!p) return false;
      const name = `${p.first_name} ${p.last_name} ${p.preferred_name ?? ""}`.toLowerCase();
      return name.includes(q) || p.email.toLowerCase().includes(q);
    });
  }

  return rows;
}

export async function fetchMembershipDetail(membershipId: string): Promise<MembershipWithRelations | null> {
  const { data, error } = await supabase
    .from("user_company_memberships")
    .select(MEMBERSHIP_SELECT)
    .eq("id", membershipId)
    .maybeSingle();

  if (error) throw error;
  return data as unknown as MembershipWithRelations | null;
}

export async function fetchCompanyRoles(): Promise<UserRole[]> {
  const { data, error } = await supabase.from("user_roles").select("*").order("name");
  if (error) throw error;
  return data ?? [];
}

export async function fetchCompanyLocations(companyId: string): Promise<CompanyLocation[]> {
  const { data, error } = await supabase
    .from("company_locations")
    .select("*")
    .eq("company_id", companyId)
    .is("deleted_at", null)
    .order("name");
  if (error) throw error;
  return data ?? [];
}

export async function fetchCompany(companyId: string): Promise<Company | null> {
  const { data, error } = await supabase.from("companies").select("*").eq("id", companyId).maybeSingle();
  if (error) throw error;
  return data;
}

/** Candidate supervisors for a "Supervisor" picker — any active member of the company. */
export async function fetchSupervisorCandidates(companyId: string): Promise<MembershipWithRelations[]> {
  const { data, error } = await supabase
    .from("user_company_memberships")
    .select(MEMBERSHIP_SELECT)
    .eq("company_id", companyId)
    .eq("status", "active")
    .is("deleted_at", null)
    .order("created_at");
  if (error) throw error;
  return (data ?? []) as unknown as MembershipWithRelations[];
}

// --- Admin actions on a membership -----------------------------------------
// Each is a plain RLS-governed UPDATE; the stamp_membership_transition
// trigger fills approved_by/suspended_by/terminated_by server-side from the
// caller, and audit_log_trigger records the change automatically.

export async function approveMembership(membershipId: string) {
  const { error } = await supabase.from("user_company_memberships").update({ status: "active" }).eq("id", membershipId);
  if (error) throw error;
}

export async function rejectMembership(membershipId: string) {
  const { error } = await supabase.from("user_company_memberships").update({ status: "rejected" }).eq("id", membershipId);
  if (error) throw error;
}

export async function suspendMembership(membershipId: string, reason: string) {
  const { error } = await supabase
    .from("user_company_memberships")
    .update({ status: "suspended", suspension_reason: reason })
    .eq("id", membershipId);
  if (error) throw error;
}

export async function reactivateMembership(membershipId: string) {
  const { error } = await supabase
    .from("user_company_memberships")
    .update({ status: "active", suspension_reason: null })
    .eq("id", membershipId);
  if (error) throw error;
}

export async function terminateMembership(membershipId: string) {
  const { error } = await supabase.from("user_company_memberships").update({ status: "terminated" }).eq("id", membershipId);
  if (error) throw error;
}

export async function assignRole(membershipId: string, roleId: string) {
  const { error } = await supabase.from("user_company_memberships").update({ role_id: roleId }).eq("id", membershipId);
  if (error) throw error;
}

export async function changeLocation(membershipId: string, locationId: string | null) {
  const { error } = await supabase
    .from("user_company_memberships")
    .update({ primary_location_id: locationId })
    .eq("id", membershipId);
  if (error) throw error;
}
