// The three release-related status systems. They are intentionally kept as
// separate vocabularies (never merged into one enum) because a driver
// pre-trip pass must never be allowed to silently imply a mechanic
// clearance, and vice versa — see services/statusService.js for the
// computation that combines them into a final release decision.

export const MECHANIC_READINESS_STATUSES = [
  "not_inspected",
  "inspection_in_progress",
  "ready",
  "ready_with_advisory",
  "restricted",
  "out_of_service",
  "supervisor_review_required",
];

export const DRIVER_PRETRIP_STATUSES = [
  "not_started",
  "in_progress",
  "passed",
  "failed",
  "override_required",
  "completed_with_defects",
];

export const FINAL_RELEASE_STATUSES = [
  "not_eligible",
  "awaiting_mechanic_inspection",
  "awaiting_driver_pretrip",
  "awaiting_supervisor_decision",
  "released",
  "released_with_restrictions",
  "out_of_service",
];

export const INSPECTION_ITEM_RESULTS = ["pass", "fail", "restricted", "not_applicable"];

export const SEVERITIES = ["low", "medium", "high", "critical"];

export const INSPECTION_STATUSES = ["draft", "submitted"];

export const DEFECT_STATUSES = ["open", "in_progress", "resolved", "deferred"];

export const WORK_ORDER_STATUSES = ["open", "in_progress", "completed", "cancelled"];

export const ROLES = ["driver", "mechanic", "dispatcher", "supervisor", "company_admin", "super_admin"];

export function assertOneOf(value, allowed, fieldName) {
  if (value !== undefined && value !== null && !allowed.includes(value)) {
    const error = new Error(`Invalid ${fieldName}: "${value}". Expected one of: ${allowed.join(", ")}`);
    error.status = 400;
    throw error;
  }
}
