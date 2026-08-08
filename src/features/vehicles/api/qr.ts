import { supabase } from "@/lib/supabase/client";
import { fetchVehicleDetail, type VehicleWithRelations } from "@/features/vehicles/api/vehicles";

export interface ActiveQrCode {
  id: string;
  code: string;
  created_at: string;
}

export async function fetchActiveQrCode(vehicleId: string): Promise<ActiveQrCode | null> {
  const { data, error } = await supabase
    .from("vehicle_qr_codes")
    .select("id, code, created_at")
    .eq("vehicle_id", vehicleId)
    .eq("is_active", true)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export interface RegenerateQrResult {
  qr_id: string;
  code: string;
}

export async function regenerateVehicleQr(vehicleId: string): Promise<RegenerateQrResult> {
  const { data, error } = await supabase.rpc("regenerate_vehicle_qr", { p_vehicle_id: vehicleId }).single();
  if (error) throw error;
  return data;
}

/**
 * The read side of the QR scan: resolve a scanned/typed code to a vehicle.
 * RLS on both vehicle_qr_codes and vehicles already scopes this to the
 * caller's own company — a code from another company simply resolves to no
 * rows, the same "not found" a driver would see for a mistyped code.
 */
export async function resolveVehicleByQrCode(code: string): Promise<VehicleWithRelations | null> {
  const { data, error } = await supabase
    .from("vehicle_qr_codes")
    .select("vehicle_id")
    .eq("code", code.trim().toUpperCase())
    .eq("is_active", true)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  return fetchVehicleDetail(data.vehicle_id);
}
