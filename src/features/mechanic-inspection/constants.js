// Mirrors server/src/constants/statuses.js — kept as a separate literal
// copy (not imported across the frontend/backend boundary) since the two
// run in different processes/languages contexts.

export const MECHANIC_READINESS_STATUSES = [
  "not_inspected",
  "inspection_in_progress",
  "ready",
  "ready_with_advisory",
  "restricted",
  "out_of_service",
  "supervisor_review_required",
];

export const DRIVER_PRETRIP_STATUSES = ["not_started", "in_progress", "passed", "failed", "override_required", "completed_with_defects"];

export const FINAL_RELEASE_STATUSES = [
  "not_eligible",
  "awaiting_mechanic_inspection",
  "awaiting_driver_pretrip",
  "awaiting_supervisor_decision",
  "released",
  "released_with_restrictions",
  "out_of_service",
];

export const MECHANIC_READINESS_LABELS = {
  not_inspected: "Not Inspected",
  inspection_in_progress: "Inspection In Progress",
  ready: "Ready",
  ready_with_advisory: "Ready (Advisory)",
  restricted: "Restricted",
  out_of_service: "Out of Service",
  supervisor_review_required: "Supervisor Review Required",
};

export const DRIVER_PRETRIP_LABELS = {
  not_started: "Not Started",
  in_progress: "In Progress",
  passed: "Passed",
  failed: "Failed",
  override_required: "Override Required",
  completed_with_defects: "Completed with Defects",
};

export const FINAL_RELEASE_LABELS = {
  not_eligible: "Not Eligible",
  awaiting_mechanic_inspection: "Awaiting Mechanic Inspection",
  awaiting_driver_pretrip: "Awaiting Driver Pre-Trip",
  awaiting_supervisor_decision: "Awaiting Supervisor Decision",
  released: "Released",
  released_with_restrictions: "Released with Restrictions",
  out_of_service: "Out of Service",
};

export const RESULT_LABELS = { pass: "Pass", fail: "Fail", restricted: "Restricted", not_applicable: "N/A" };

export const SEVERITY_LABELS = { low: "Low", medium: "Medium", high: "High", critical: "Critical" };

export const ITEM_ACTIONS = [
  { key: "create_defect", label: "Create defect report" },
  { key: "create_work_order", label: "Create work order" },
  { key: "recommend_supervisor_review", label: "Recommend supervisor review" },
  { key: "restrict_vehicle", label: "Restrict vehicle" },
  { key: "mark_out_of_service", label: "Mark out of service" },
];

export const FINAL_DECISIONS = [
  { key: "ready", label: "Mark Ready" },
  { key: "ready_with_advisory", label: "Mark Ready with Advisory" },
  { key: "restricted", label: "Mark Restricted" },
  { key: "out_of_service", label: "Mark Out of Service" },
  { key: "supervisor_review_required", label: "Request Supervisor Review" },
];
