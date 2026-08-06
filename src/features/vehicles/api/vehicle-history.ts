import { supabase } from "@/lib/supabase/client";
import type { UserProfile } from "@/types/database";

type ActorName = Pick<UserProfile, "first_name" | "last_name"> | null;

export interface StatusHistoryRow {
  id: string;
  previous_status: string | null;
  new_status: string;
  reason: string | null;
  changed_at: string;
  changed_by_profile: ActorName;
}

export async function fetchVehicleStatusHistory(vehicleId: string): Promise<StatusHistoryRow[]> {
  const { data, error } = await supabase
    .from("vehicle_status_history")
    .select("id, previous_status, new_status, reason, changed_at, changed_by_profile:user_profiles!vehicle_status_history_changed_by_fkey ( first_name, last_name )")
    .eq("vehicle_id", vehicleId)
    .order("changed_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as StatusHistoryRow[];
}

export interface InspectionHistoryRow {
  id: string;
  category: string;
  status: string;
  odometer: number | null;
  started_at: string;
  submitted_at: string | null;
  inspector: { user_profiles: ActorName } | null;
}

export async function fetchVehicleInspectionHistory(vehicleId: string): Promise<InspectionHistoryRow[]> {
  const { data, error } = await supabase
    .from("inspections")
    .select(
      "id, category, status, odometer, started_at, submitted_at, inspector:user_company_memberships!inspections_inspector_membership_id_fkey ( user_profiles!user_company_memberships_user_id_fkey ( first_name, last_name ) )",
    )
    .eq("vehicle_id", vehicleId)
    .is("deleted_at", null)
    .order("started_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as InspectionHistoryRow[];
}

export interface MaintenanceHistoryRow {
  id: string;
  performed_at: string;
  odometer: number | null;
  cost: number | null;
  notes: string | null;
  maintenance_type: { name: string } | null;
  performed_by: { user_profiles: ActorName } | null;
}

export async function fetchVehicleMaintenanceHistory(vehicleId: string): Promise<MaintenanceHistoryRow[]> {
  const { data, error } = await supabase
    .from("maintenance_records")
    .select(
      "id, performed_at, odometer, cost, notes, maintenance_type:maintenance_types ( name ), performed_by:user_company_memberships!maintenance_records_performed_by_membership_id_fkey ( user_profiles!user_company_memberships_user_id_fkey ( first_name, last_name ) )",
    )
    .eq("vehicle_id", vehicleId)
    .is("deleted_at", null)
    .order("performed_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as MaintenanceHistoryRow[];
}

export interface DamageHistoryRow {
  id: string;
  description: string;
  decision: string;
  estimated_cost: number | null;
  created_at: string;
  decided_at: string | null;
}

export async function fetchVehicleDamageHistory(vehicleId: string): Promise<DamageHistoryRow[]> {
  const { data, error } = await supabase
    .from("damage_reports")
    .select("id, description, decision, estimated_cost, created_at, decided_at")
    .eq("vehicle_id", vehicleId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export interface TripHistoryRow {
  id: string;
  route_name: string | null;
  status: string;
  start_odometer: number | null;
  end_odometer: number | null;
  started_at: string;
  ended_at: string | null;
  driver: { user_profiles: ActorName } | null;
}

export async function fetchVehicleTripHistory(vehicleId: string): Promise<TripHistoryRow[]> {
  const { data, error } = await supabase
    .from("trips")
    .select(
      "id, route_name, status, start_odometer, end_odometer, started_at, ended_at, driver:user_company_memberships!trips_driver_membership_id_fkey ( user_profiles!user_company_memberships_user_id_fkey ( first_name, last_name ) )",
    )
    .eq("vehicle_id", vehicleId)
    .is("deleted_at", null)
    .order("started_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as TripHistoryRow[];
}

export interface AssignmentHistoryRow {
  id: string;
  start_date: string;
  end_date: string | null;
  connected_via: string;
  critical_defect_override_reason: string | null;
  driver: { user_profiles: ActorName } | null;
}

export async function fetchVehicleAssignmentHistory(vehicleId: string): Promise<AssignmentHistoryRow[]> {
  const { data, error } = await supabase
    .from("vehicle_assignments")
    .select(
      "id, start_date, end_date, connected_via, critical_defect_override_reason, driver:user_company_memberships!vehicle_assignments_driver_membership_id_fkey ( user_profiles!user_company_memberships_user_id_fkey ( first_name, last_name ) )",
    )
    .eq("vehicle_id", vehicleId)
    .is("deleted_at", null)
    .order("start_date", { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as AssignmentHistoryRow[];
}

export interface OpenDefectRow {
  id: string;
  severity: string;
  status: string;
  description: string;
  created_at: string;
}

export async function fetchVehicleOpenDefects(vehicleId: string): Promise<OpenDefectRow[]> {
  const { data, error } = await supabase
    .from("defect_reports")
    .select("id, severity, status, description, created_at")
    .eq("vehicle_id", vehicleId)
    .in("status", ["open", "in_progress"])
    .is("deleted_at", null)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

/** One query for the whole fleet list's defect-count badges, instead of a
 * per-card round trip. */
export async function fetchOpenDefectCountsByVehicle(companyId: string): Promise<Record<string, number>> {
  const { data, error } = await supabase
    .from("defect_reports")
    .select("vehicle_id")
    .eq("company_id", companyId)
    .in("status", ["open", "in_progress"])
    .is("deleted_at", null);
  if (error) throw error;

  const counts: Record<string, number> = {};
  for (const row of data ?? []) {
    counts[row.vehicle_id] = (counts[row.vehicle_id] ?? 0) + 1;
  }
  return counts;
}
