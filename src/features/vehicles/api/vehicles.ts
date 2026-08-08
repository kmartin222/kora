import type { VehicleFormValues } from "@/features/vehicles/schemas";
import { supabase } from "@/lib/supabase/client";
import type { CompanyLocation, UserProfile, Vehicle } from "@/types/database";
import type { FuelType, Role, SweeperType, VehicleStatus, VehicleType } from "@/types/domain";

export interface VehicleWithRelations extends Vehicle {
  company_locations: Pick<CompanyLocation, "id" | "name"> | null;
  assigned_mechanic: {
    id: string;
    user_profiles: Pick<UserProfile, "first_name" | "last_name"> | null;
  } | null;
}

// vehicles.assigned_mechanic_membership_id and vehicles.home_location_id are
// each the only FK from this table to their target, so neither embed needs
// disambiguation — unlike user_company_memberships' several FKs into
// user_profiles (see MEMBERSHIP_SELECT in features/users/api/memberships.ts).
const VEHICLE_SELECT = `
  *,
  company_locations ( id, name ),
  assigned_mechanic:user_company_memberships!vehicles_assigned_mechanic_membership_id_fkey (
    id,
    user_profiles!user_company_memberships_user_id_fkey ( first_name, last_name )
  )
`;

export interface VehicleListFilters {
  status?: VehicleStatus;
  vehicleType?: VehicleType;
  locationId?: string;
  search?: string;
}

export async function fetchVehicles(companyId: string, filters: VehicleListFilters = {}): Promise<VehicleWithRelations[]> {
  let query = supabase
    .from("vehicles")
    .select(VEHICLE_SELECT)
    .eq("company_id", companyId)
    .is("deleted_at", null)
    .order("unit_number");

  if (filters.status) query = query.eq("status", filters.status);
  if (filters.vehicleType) query = query.eq("vehicle_type", filters.vehicleType);
  if (filters.locationId) query = query.eq("home_location_id", filters.locationId);

  const { data, error } = await query;
  if (error) throw error;

  let rows = (data ?? []) as unknown as VehicleWithRelations[];

  if (filters.search) {
    const q = filters.search.trim().toLowerCase();
    rows = rows.filter((v) =>
      [v.unit_number, v.vin, v.license_plate, v.make, v.model].filter(Boolean).join(" ").toLowerCase().includes(q),
    );
  }

  return rows;
}

export async function fetchVehicleDetail(vehicleId: string): Promise<VehicleWithRelations | null> {
  const { data, error } = await supabase.from("vehicles").select(VEHICLE_SELECT).eq("id", vehicleId).maybeSingle();
  if (error) throw error;
  return data as unknown as VehicleWithRelations | null;
}

/** Lightweight rows for the QR-scan workflow's manual search fallback. */
export interface VehicleSearchResult {
  id: string;
  unit_number: string;
  make: string | null;
  model: string | null;
  vin: string | null;
  license_plate: string | null;
  status: VehicleStatus;
}

export async function searchVehiclesToConnect(companyId: string, query: string): Promise<VehicleSearchResult[]> {
  const q = query.trim();
  if (!q) return [];
  const { data, error } = await supabase
    .from("vehicles")
    .select("id, unit_number, make, model, vin, license_plate, status")
    .eq("company_id", companyId)
    .is("deleted_at", null)
    .or(`unit_number.ilike.%${q}%,vin.ilike.%${q}%,license_plate.ilike.%${q}%`)
    .order("unit_number")
    .limit(20);
  if (error) throw error;
  return data ?? [];
}

export interface VehicleInput {
  unit_number: string;
  vin?: string | null;
  license_plate?: string | null;
  plate_state?: string | null;
  make?: string | null;
  model?: string | null;
  year?: number | null;
  vehicle_type: VehicleType;
  sweeper_type?: SweeperType | null;
  fuel_type?: FuelType | null;
  home_location_id?: string | null;
  assigned_mechanic_membership_id?: string | null;
  current_odometer?: number | null;
  current_engine_hours?: number | null;
  in_service_date?: string | null;
  registration_expiration?: string | null;
  insurance_expiration?: string | null;
  next_service_mileage?: number | null;
  next_service_engine_hours?: number | null;
  next_service_date?: string | null;
  notes?: string | null;
}

function toNumberOrNull(value: string | undefined): number | null {
  return value && value.trim() !== "" ? Number(value) : null;
}

/** VehicleFormValues (react-hook-form's string-for-every-field convention)
 * -> VehicleInput (Postgres null-for-unset, real numeric types). Shared by
 * the create and edit forms so the two don't drift on this conversion. */
export function toVehicleInput(values: VehicleFormValues): VehicleInput {
  return {
    ...values,
    vin: values.vin || null,
    license_plate: values.license_plate || null,
    plate_state: values.plate_state || null,
    make: values.make || null,
    model: values.model || null,
    sweeper_type: values.sweeper_type || null,
    fuel_type: values.fuel_type || null,
    home_location_id: values.home_location_id || null,
    assigned_mechanic_membership_id: values.assigned_mechanic_membership_id || null,
    in_service_date: values.in_service_date || null,
    registration_expiration: values.registration_expiration || null,
    insurance_expiration: values.insurance_expiration || null,
    next_service_date: values.next_service_date || null,
    notes: values.notes || null,
    year: toNumberOrNull(values.year),
    current_odometer: toNumberOrNull(values.current_odometer),
    current_engine_hours: toNumberOrNull(values.current_engine_hours),
    next_service_mileage: toNumberOrNull(values.next_service_mileage),
    next_service_engine_hours: toNumberOrNull(values.next_service_engine_hours),
  };
}

export async function createVehicle(companyId: string, input: VehicleInput): Promise<Vehicle> {
  const { data, error } = await supabase
    .from("vehicles")
    .insert({ ...input, company_id: companyId })
    .select("*")
    .single();
  if (error) throw error;

  // The vehicle needs a QR sticker from day one — generated as part of
  // creation rather than a separate manual step an admin could forget.
  const { error: qrError } = await supabase.rpc("regenerate_vehicle_qr", { p_vehicle_id: data.id });
  if (qrError) throw qrError;

  return data;
}

export async function updateVehicle(vehicleId: string, patch: Partial<VehicleInput>): Promise<void> {
  const { error } = await supabase.from("vehicles").update(patch).eq("id", vehicleId);
  if (error) throw error;
}

export interface MemberCandidate {
  id: string;
  user_profiles: Pick<UserProfile, "first_name" | "last_name"> | null;
  user_roles: { code: Role } | null;
}

async function fetchMembersByRole(companyId: string, role: Role): Promise<MemberCandidate[]> {
  const { data, error } = await supabase
    .from("user_company_memberships")
    .select("id, user_profiles!user_company_memberships_user_id_fkey ( first_name, last_name ), user_roles ( code )")
    .eq("company_id", companyId)
    .eq("status", "active")
    .is("deleted_at", null);
  if (error) throw error;
  return ((data ?? []) as unknown as MemberCandidate[]).filter((m) => m.user_roles?.code === role);
}

/** Active mechanics in the company — for the "assigned mechanic" picker. */
export function fetchMechanicCandidates(companyId: string) {
  return fetchMembersByRole(companyId, "mechanic");
}

/** Active drivers in the company — for a supervisor/dispatcher connecting a
 * vehicle on a driver's behalf (see the QR-connect workflow's manual/office path). */
export function fetchDriverCandidates(companyId: string) {
  return fetchMembersByRole(companyId, "driver");
}

export interface CurrentDriverAssignment {
  id: string;
  driver_membership_id: string;
  start_date: string;
  connected_via: string;
  driver: { user_profiles: Pick<UserProfile, "first_name" | "last_name"> | null } | null;
}

export async function fetchCurrentAssignment(vehicleId: string): Promise<CurrentDriverAssignment | null> {
  const { data, error } = await supabase
    .from("vehicle_assignments")
    .select(
      "id, driver_membership_id, start_date, connected_via, driver:user_company_memberships!vehicle_assignments_driver_membership_id_fkey ( user_profiles!user_company_memberships_user_id_fkey ( first_name, last_name ) )",
    )
    .eq("vehicle_id", vehicleId)
    .is("end_date", null)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) throw error;
  return data as unknown as CurrentDriverAssignment | null;
}

/** The "vehicle status controls" action — role-gated server-side by
 * set_vehicle_status() (mechanic/dispatcher/supervisor/company_admin), which
 * also releases any open assignment when the new status is available,
 * out_of_service, or retired. See supabase/migrations/20260101000021. */
export async function setVehicleStatus(vehicleId: string, status: VehicleStatus, reason?: string): Promise<void> {
  const { error } = await supabase.rpc("set_vehicle_status", {
    p_vehicle_id: vehicleId,
    p_new_status: status,
    p_reason: reason || null,
  });
  if (error) throw error;
}

export async function fetchMyOpenAssignment(membershipId: string): Promise<(CurrentDriverAssignment & { vehicle: VehicleWithRelations }) | null> {
  const { data, error } = await supabase
    .from("vehicle_assignments")
    .select(`id, driver_membership_id, start_date, connected_via, vehicle:vehicles ( ${VEHICLE_SELECT} )`)
    .eq("driver_membership_id", membershipId)
    .is("end_date", null)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) throw error;
  return data as unknown as (CurrentDriverAssignment & { vehicle: VehicleWithRelations }) | null;
}
