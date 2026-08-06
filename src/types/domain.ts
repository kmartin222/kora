/**
 * App-facing domain vocabulary. The underlying string unions are re-exported
 * from `./database` (generated from the live schema — see
 * supabase/local-dev/regenerate-types.sh) so these can never silently drift
 * from what Postgres actually enforces; this file's job is runtime const
 * arrays for iteration (`ROLES.map(...)`) and UI-facing labels, not
 * redefining the values themselves. The `satisfies readonly X[]` checks
 * below mean adding an enum value in a migration without updating the
 * matching array here is a compile error, not a silent gap.
 */

import type {
  AiReviewStatus,
  BreakdownStatus,
  CheckResult,
  CdlStatus,
  DamageReviewDecision,
  DefectStatus,
  DriverOperationalStatus,
  InspectionCategory,
  InspectionStatus,
  InvitationStatus,
  MembershipStatus,
  NotificationType,
  SeverityLevel,
  ShiftType,
  TrainingStatus,
  UserRoleCode,
  VehicleStatus,
  VehicleType,
  WorkOrderStatus,
} from "./database";

export type {
  AiReviewStatus,
  BreakdownStatus,
  CheckResult,
  CdlStatus,
  DamageReviewDecision,
  DefectStatus,
  DriverOperationalStatus,
  InspectionCategory,
  InspectionStatus,
  InvitationStatus,
  MembershipStatus,
  NotificationType,
  SeverityLevel as Severity,
  ShiftType,
  TrainingStatus,
  VehicleStatus,
  VehicleType,
  WorkOrderStatus,
};

export type Role = UserRoleCode;
export const ROLES = [
  "driver",
  "mechanic",
  "dispatcher",
  "supervisor",
  "company_admin",
  "super_admin",
] as const satisfies readonly Role[];

/** A user's account lifecycle within one company — see user_company_memberships.status. */
export const MEMBERSHIP_STATUSES = [
  "invited",
  "pending_approval",
  "active",
  "suspended",
  "terminated",
  "rejected",
] as const satisfies readonly MembershipStatus[];

export const INVITATION_STATUSES = [
  "pending",
  "accepted",
  "revoked",
  "expired",
] as const satisfies readonly InvitationStatus[];

export const VEHICLE_STATUSES = [
  "active",
  "in_shop",
  "out_of_service",
  "retired",
] as const satisfies readonly VehicleStatus[];

export const VEHICLE_TYPES = [
  "street_sweeper",
  "support_truck",
  "pickup",
  "trailer",
  "other",
] as const satisfies readonly VehicleType[];

/** Driver-facing inspection type — deliberately excludes 'mechanical' (see InspectionCategory). */
export const INSPECTION_TYPES = ["pre_trip", "post_trip"] as const;
export type InspectionType = (typeof INSPECTION_TYPES)[number];

export const INSPECTION_CATEGORIES = [
  "pre_trip",
  "post_trip",
  "mechanical",
] as const satisfies readonly InspectionCategory[];

export const INSPECTION_STATUSES = [
  "in_progress",
  "submitted",
  "flagged",
  "reviewed",
] as const satisfies readonly InspectionStatus[];

export const CHECK_RESULTS = ["pass", "fail", "not_applicable"] as const satisfies readonly CheckResult[];

export const SEVERITIES = ["low", "medium", "high", "critical"] as const satisfies readonly SeverityLevel[];

export const DEFECT_STATUSES = [
  "open",
  "in_progress",
  "resolved",
  "deferred",
] as const satisfies readonly DefectStatus[];

export const WORK_ORDER_STATUSES = [
  "open",
  "assigned",
  "in_progress",
  "on_hold",
  "completed",
  "cancelled",
] as const satisfies readonly WorkOrderStatus[];

export const BREAKDOWN_STATUSES = [
  "reported",
  "acknowledged",
  "dispatched",
  "on_site",
  "resolved",
  "cancelled",
] as const satisfies readonly BreakdownStatus[];

export const DAMAGE_REVIEW_DECISIONS = [
  "pending",
  "confirmed",
  "disputed",
  "dismissed",
] as const satisfies readonly DamageReviewDecision[];

export const NOTIFICATION_TYPES = [
  "breakdown_reported",
  "mechanic_dispatched",
  "work_order_updated",
  "damage_review_needed",
  "inspection_flagged",
  "defect_reported",
  "service_call_updated",
  "invitation_received",
  "approval_needed",
  "comment_added",
] as const satisfies readonly NotificationType[];

export const AI_REVIEW_STATUSES = ["unreviewed", "confirmed", "overridden"] as const satisfies readonly AiReviewStatus[];

export const SHIFT_TYPES = ["day", "night", "swing", "weekend", "rotating"] as const satisfies readonly ShiftType[];
export const CDL_STATUSES = ["none", "permit", "licensed"] as const satisfies readonly CdlStatus[];
export const TRAINING_STATUSES = [
  "not_started",
  "in_progress",
  "completed",
] as const satisfies readonly TrainingStatus[];
export const DRIVER_OPERATIONAL_STATUSES = [
  "active",
  "restricted",
  "out_of_service",
] as const satisfies readonly DriverOperationalStatus[];

export const ROLE_LABELS: Record<Role, string> = {
  driver: "Driver",
  mechanic: "Mechanic",
  dispatcher: "Dispatcher",
  supervisor: "Fleet Manager",
  company_admin: "Company Administrator",
  super_admin: "Platform Administrator",
};

export const MEMBERSHIP_STATUS_LABELS: Record<MembershipStatus, string> = {
  invited: "Invited",
  pending_approval: "Pending Approval",
  active: "Active",
  suspended: "Suspended",
  terminated: "Terminated",
  rejected: "Rejected",
};

export const SHIFT_LABELS: Record<ShiftType, string> = {
  day: "Day",
  night: "Night",
  swing: "Swing",
  weekend: "Weekend",
  rotating: "Rotating",
};
