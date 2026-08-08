import { supabase } from "@/lib/supabase/client";
import type {
  DriverDetail,
  EmployeeDetail,
  MaintenanceType,
  MechanicCertification,
  MechanicDetail,
  MechanicRepairCategory,
} from "@/types/database";

export interface EmployeeProfileBundle {
  employeeDetail: EmployeeDetail | null;
  driverDetail: DriverDetail | null;
  mechanicDetail: MechanicDetail | null;
  certifications: MechanicCertification[];
  repairCategories: (MechanicRepairCategory & { maintenance_types: Pick<MaintenanceType, "id" | "name"> | null })[];
}

/**
 * Everything role-specific for one membership, in parallel. RLS already
 * restricts each of these to "self, or a supervisor/admin of the company" —
 * see docs/RLS_MODEL.md — so a peer employee querying this for someone
 * else's membership simply gets empty results back, not an error.
 */
export async function fetchEmployeeProfileBundle(membershipId: string): Promise<EmployeeProfileBundle> {
  const [employeeRes, driverRes, mechanicRes, certsRes, categoriesRes] = await Promise.all([
    supabase.from("employee_details").select("*").eq("membership_id", membershipId).maybeSingle(),
    supabase.from("driver_details").select("*").eq("membership_id", membershipId).maybeSingle(),
    supabase.from("mechanic_details").select("*").eq("membership_id", membershipId).maybeSingle(),
    supabase.from("mechanic_certifications").select("*").eq("membership_id", membershipId).is("deleted_at", null).order("expires_on"),
    supabase
      .from("mechanic_repair_categories")
      .select("*, maintenance_types ( id, name )")
      .eq("membership_id", membershipId),
  ]);

  for (const res of [employeeRes, driverRes, mechanicRes, certsRes, categoriesRes]) {
    if (res.error) throw res.error;
  }

  return {
    employeeDetail: employeeRes.data,
    driverDetail: driverRes.data,
    mechanicDetail: mechanicRes.data,
    certifications: certsRes.data ?? [],
    repairCategories: (categoriesRes.data ?? []) as EmployeeProfileBundle["repairCategories"],
  };
}

export async function upsertEmployeeDetail(
  membershipId: string,
  companyId: string,
  patch: Partial<Omit<EmployeeDetail, "id" | "membership_id" | "company_id">>,
) {
  const { error } = await supabase
    .from("employee_details")
    .upsert({ membership_id: membershipId, company_id: companyId, ...patch }, { onConflict: "membership_id" });
  if (error) throw error;
}

export async function upsertDriverDetail(
  membershipId: string,
  companyId: string,
  patch: Partial<Omit<DriverDetail, "id" | "membership_id" | "company_id">>,
) {
  const { error } = await supabase
    .from("driver_details")
    .upsert({ membership_id: membershipId, company_id: companyId, ...patch }, { onConflict: "membership_id" });
  if (error) throw error;
}

export async function upsertMechanicDetail(
  membershipId: string,
  companyId: string,
  patch: Partial<Omit<MechanicDetail, "id" | "membership_id" | "company_id">>,
) {
  const { error } = await supabase
    .from("mechanic_details")
    .upsert({ membership_id: membershipId, company_id: companyId, ...patch }, { onConflict: "membership_id" });
  if (error) throw error;
}

export async function fetchMaintenanceTypes(companyId: string): Promise<MaintenanceType[]> {
  const { data, error } = await supabase
    .from("maintenance_types")
    .select("*")
    .or(`company_id.eq.${companyId},company_id.is.null`)
    .eq("status", "active")
    .order("name");
  if (error) throw error;
  return data ?? [];
}
