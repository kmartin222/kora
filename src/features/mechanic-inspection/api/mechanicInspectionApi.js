import { backendClient } from "@/lib/api/backendClient";

export function fetchActiveTemplate(category = "mechanic_readiness") {
  return backendClient.get(`/inspection-templates/active?category=${encodeURIComponent(category)}`);
}

export function startInspection({ vehicleId, templateId }) {
  return backendClient.post("/mechanic-inspections/start", { vehicleId, templateId });
}

export function fetchDraft(vehicleId) {
  return backendClient.get(`/mechanic-inspections/draft?vehicleId=${encodeURIComponent(vehicleId)}`);
}

export function fetchInspection(id) {
  return backendClient.get(`/mechanic-inspections/${id}`);
}

export function fetchReview(id) {
  return backendClient.get(`/mechanic-inspections/${id}/review`);
}

export function saveItemResponse(id, response) {
  return backendClient.patch(`/mechanic-inspections/${id}/draft`, { response });
}

export function saveInspectionFields(id, fields) {
  return backendClient.patch(`/mechanic-inspections/${id}/draft`, fields);
}

/** Metadata-only media capture — no binary object storage is wired up for
 * this new backend (none was specified), matching the spec's own wording
 * ("Upload/store media metadata"). storagePath is a client-generated
 * placeholder describing where the file *would* live. */
export function addMedia(id, { itemId, storagePath, fileName, mimeType, sizeBytes }) {
  return backendClient.post(`/mechanic-inspections/${id}/media`, { itemId, storagePath, fileName, mimeType, sizeBytes });
}

export function applyItemAction(id, { itemId, action, payload }) {
  return backendClient.post(`/mechanic-inspections/${id}/item-actions`, { itemId, action, payload });
}

export function submitInspection(id, body) {
  return backendClient.post(`/mechanic-inspections/${id}/submit`, body);
}

export function fetchHistory(vehicleId) {
  return backendClient.get(`/mechanic-inspections/history?vehicleId=${encodeURIComponent(vehicleId)}`);
}

export function fetchVehicleStatus(vehicleId) {
  return backendClient.get(`/vehicles/${vehicleId}/status`);
}

/**
 * @param {string} vehicleId
 * @param {{ status: string, driverInspectionId?: string | null, reason?: string | null }} params
 */
export function setDriverPreTripStatus(vehicleId, { status, driverInspectionId = null, reason = null }) {
  return backendClient.patch(`/vehicles/${vehicleId}/driver-pretrip-status`, { status, driverInspectionId, reason });
}

export function setMechanicReadiness(vehicleId, { status, reason = null, outOfServiceReason = null }) {
  return backendClient.patch(`/vehicles/${vehicleId}/mechanic-readiness`, { status, reason, outOfServiceReason });
}

export function recordSupervisorOverride(vehicleId, { reason, newMechanicStatus = null }) {
  return backendClient.post(`/vehicles/${vehicleId}/supervisor-override`, { reason, newMechanicStatus });
}

export function fetchDefects(vehicleId, status) {
  const q = status ? `&status=${encodeURIComponent(status)}` : "";
  return backendClient.get(`/defects?vehicleId=${encodeURIComponent(vehicleId)}${q}`);
}

export function fetchWorkOrders(vehicleId, status) {
  const q = status ? `&status=${encodeURIComponent(status)}` : "";
  return backendClient.get(`/work-orders?vehicleId=${encodeURIComponent(vehicleId)}${q}`);
}
