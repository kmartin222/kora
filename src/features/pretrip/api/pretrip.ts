import { supabase } from "@/lib/supabase/client";
import type { Inspection, InspectionMedia, InspectionResponse, InspectionStatus, InspectionTemplate } from "@/types/database";
import type { CheckResult, Severity } from "@/types/domain";

export async function fetchActivePreTripTemplate(companyId: string): Promise<InspectionTemplate | null> {
  const { data, error } = await supabase
    .from("inspection_templates")
    .select("*")
    .eq("category", "pre_trip")
    .eq("is_active", true)
    .or(`company_id.eq.${companyId},company_id.is.null`)
    .is("deleted_at", null);
  if (error) throw error;
  const rows = data ?? [];
  return rows.find((t) => t.company_id === companyId) ?? rows.find((t) => t.company_id === null) ?? null;
}

export interface VehicleAlert {
  id: string;
  severity: Severity;
  status: string;
  description: string;
  created_at: string;
}

export async function fetchVehicleAlerts(vehicleId: string): Promise<VehicleAlert[]> {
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

export interface VehicleDamageRecord {
  id: string;
  description: string;
  decision: string;
  estimated_cost: number | null;
  created_at: string;
}

export async function fetchVehicleDamage(vehicleId: string): Promise<VehicleDamageRecord[]> {
  const { data, error } = await supabase
    .from("damage_reports")
    .select("id, description, decision, estimated_cost, created_at")
    .eq("vehicle_id", vehicleId)
    .in("decision", ["pending", "confirmed"])
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(10);
  if (error) throw error;
  return data ?? [];
}

/** Resume-in-progress support: a driver who backgrounds the app mid-
 * inspection should come back to the same inspection, not a duplicate. */
export async function findInProgressInspection(vehicleId: string, inspectorMembershipId: string): Promise<Inspection | null> {
  const { data, error } = await supabase
    .from("inspections")
    .select("*")
    .eq("vehicle_id", vehicleId)
    .eq("inspector_membership_id", inspectorMembershipId)
    .eq("category", "pre_trip")
    .eq("status", "in_progress")
    .is("deleted_at", null)
    .order("started_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data;
}

/** Supervisor/company_admin override entry point: finds the vehicle's
 * blocked in-progress pre-trip inspection regardless of who the inspector
 * was, so a supervisor arriving to override a critical failure doesn't need
 * the driver's membership id — just the vehicle. */
export async function findInProgressInspectionByVehicle(vehicleId: string): Promise<Inspection | null> {
  const { data, error } = await supabase
    .from("inspections")
    .select("*")
    .eq("vehicle_id", vehicleId)
    .eq("category", "pre_trip")
    .eq("status", "in_progress")
    .is("deleted_at", null)
    .order("started_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export interface StartInspectionInput {
  companyId: string;
  vehicleId: string;
  templateId: string;
  inspectorMembershipId: string;
  gpsLat?: number | null;
  gpsLng?: number | null;
  deviceStartedAt: string;
}

export async function startInspection(input: StartInspectionInput): Promise<Inspection> {
  const { data, error } = await supabase
    .from("inspections")
    .insert({
      company_id: input.companyId,
      vehicle_id: input.vehicleId,
      template_id: input.templateId,
      inspector_membership_id: input.inspectorMembershipId,
      category: "pre_trip",
      gps_lat: input.gpsLat ?? null,
      gps_lng: input.gpsLng ?? null,
      device_started_at: input.deviceStartedAt,
    })
    .select("*")
    .single();
  if (error) throw error;
  return data;
}

/** Persists the driver-entered odometer/engine-hours reading onto the
 * structured `inspections` columns, in addition to the corresponding
 * checklist item response saved separately via saveResponse() — the review
 * screen and vehicle-history views read the structured columns, while the
 * response row is what the checklist/photo/notes machinery operates on. */
export async function updateInspectionReadings(inspectionId: string, patch: { odometer?: number; engineHours?: number }): Promise<void> {
  const update: { odometer?: number; engine_hours?: number } = {};
  if (patch.odometer !== undefined) update.odometer = patch.odometer;
  if (patch.engineHours !== undefined) update.engine_hours = patch.engineHours;
  if (Object.keys(update).length === 0) return;
  const { error } = await supabase.from("inspections").update(update).eq("id", inspectionId);
  if (error) throw error;
}

export async function fetchResponses(inspectionId: string): Promise<InspectionResponse[]> {
  const { data, error } = await supabase.from("inspection_responses").select("*").eq("inspection_id", inspectionId);
  if (error) throw error;
  return data ?? [];
}

export interface SaveResponseInput {
  inspectionId: string;
  companyId: string;
  templateItemId: string;
  result?: CheckResult | null;
  numericValue?: number | null;
  textValue?: string | null;
  booleanValue?: boolean | null;
  notes?: string | null;
  severity?: Severity | null;
}

export async function saveResponse(input: SaveResponseInput): Promise<InspectionResponse> {
  const { data, error } = await supabase
    .from("inspection_responses")
    .upsert(
      {
        inspection_id: input.inspectionId,
        company_id: input.companyId,
        template_item_id: input.templateItemId,
        result: input.result ?? null,
        numeric_value: input.numericValue ?? null,
        text_value: input.textValue ?? null,
        boolean_value: input.booleanValue ?? null,
        notes: input.notes ?? null,
        severity: input.severity ?? null,
      },
      { onConflict: "inspection_id,template_item_id" },
    )
    .select("*")
    .single();
  if (error) throw error;
  return data;
}

export async function fetchInspectionMedia(inspectionId: string): Promise<InspectionMedia[]> {
  const { data, error } = await supabase.from("inspection_media").select("*").eq("inspection_id", inspectionId).is("deleted_at", null);
  if (error) throw error;
  return data ?? [];
}

export interface UploadInspectionPhotoParams {
  companyId: string;
  inspectionId: string;
  file: File | Blob;
  responseId?: string | null;
  photoSlot?: string | null;
  gpsLat?: number | null;
  gpsLng?: number | null;
}

export async function uploadInspectionPhoto(params: UploadInspectionPhotoParams): Promise<InspectionMedia> {
  const path = `${params.companyId}/${params.inspectionId}/${Date.now()}-${crypto.randomUUID()}.jpg`;
  const { error: uploadError } = await supabase.storage.from("inspection-media").upload(path, params.file, { upsert: true });
  if (uploadError) throw uploadError;

  const { data, error } = await supabase
    .from("inspection_media")
    .insert({
      inspection_id: params.inspectionId,
      company_id: params.companyId,
      storage_path: path,
      response_id: params.responseId ?? null,
      photo_slot: params.photoSlot ?? null,
      gps_lat: params.gpsLat ?? null,
      gps_lng: params.gpsLng ?? null,
      captured_at_client: new Date().toISOString(),
    })
    .select("*")
    .single();
  if (error) throw error;
  return data;
}

export async function getSignedMediaUrl(storagePath: string): Promise<string | null> {
  const { data } = await supabase.storage.from("inspection-media").createSignedUrl(storagePath, 60 * 60);
  return data?.signedUrl ?? null;
}

export interface SubmitInspectionParams {
  inspectionId: string;
  signatureData?: string | null;
  gpsLat?: number | null;
  gpsLng?: number | null;
  deviceSubmittedAt: string;
  overrideReason?: string | null;
}

export interface SubmitInspectionResult {
  new_status: InspectionStatus;
  override_applied: boolean;
}

/** The class of error submit_inspection() raises when the inspection is
 * missing a required response/signature/GPS/photo — distinct from a
 * critical-failure block, so the UI can point the driver back at what's
 * actually missing instead of a generic failure. */
export const INCOMPLETE_PREFIX = "INCOMPLETE:";
/** The class of error for a critical failure blocking submission until a
 * supervisor/company_admin overrides it. */
export const CRITICAL_FAILURE_BLOCK_PREFIX = "CRITICAL_FAILURE_BLOCK:";

export function isIncomplete(error: unknown): boolean {
  return error instanceof Error && error.message.startsWith(INCOMPLETE_PREFIX);
}

export function isCriticalFailureBlock(error: unknown): boolean {
  return error instanceof Error && error.message.startsWith(CRITICAL_FAILURE_BLOCK_PREFIX);
}

export async function submitInspection(params: SubmitInspectionParams): Promise<SubmitInspectionResult> {
  const { data, error } = await supabase
    .rpc("submit_inspection", {
      p_inspection_id: params.inspectionId,
      p_signature_data: params.signatureData ?? null,
      p_gps_lat: params.gpsLat ?? null,
      p_gps_lng: params.gpsLng ?? null,
      p_device_submitted_at: params.deviceSubmittedAt,
      p_override_reason: params.overrideReason ?? null,
    })
    .single();
  if (error) throw error;
  return data;
}
