import { supabase } from "@/lib/supabase/client";
import type { VehicleStatus } from "@/types/domain";

export interface ConnectDriverParams {
  vehicleId: string;
  gpsLat?: number | null;
  gpsLng?: number | null;
  connectedVia: "qr_scan" | "manual";
  overrideReason?: string | null;
  driverMembershipId?: string | null;
}

export interface ConnectDriverResult {
  assignment_id: string;
  new_status: VehicleStatus;
  requires_pre_trip_inspection: boolean;
  override_applied: boolean;
}

/** The class of error connect_driver_to_vehicle() raises for an unresolved
 * critical defect — checked by message prefix so the UI can offer the
 * supervisor-override path instead of just showing a generic failure. */
export const CRITICAL_DEFECT_BLOCK_PREFIX = "CRITICAL_DEFECT_BLOCK:";

export async function connectDriverToVehicle(params: ConnectDriverParams): Promise<ConnectDriverResult> {
  const { data, error } = await supabase
    .rpc("connect_driver_to_vehicle", {
      p_vehicle_id: params.vehicleId,
      p_gps_lat: params.gpsLat ?? null,
      p_gps_lng: params.gpsLng ?? null,
      p_connected_via: params.connectedVia,
      p_override_reason: params.overrideReason ?? null,
      p_driver_membership_id: params.driverMembershipId ?? null,
    })
    .single();
  if (error) throw error;
  return data;
}

export function isCriticalDefectBlock(error: unknown): boolean {
  return error instanceof Error && error.message.startsWith(CRITICAL_DEFECT_BLOCK_PREFIX);
}
