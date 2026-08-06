/**
 * Shared domain vocabulary. These unions are the single source of truth for
 * role names, statuses, and severities used across RLS policies (mirrored in
 * SQL), the permission matrix, and every feature module — changing a value
 * here is a schema-affecting decision, not just a UI tweak.
 */

export const ROLES = [
  "driver",
  "mechanic",
  "dispatcher",
  "supervisor",
  "company_admin",
  "super_admin",
] as const;
export type Role = (typeof ROLES)[number];

export const PROFILE_STATUSES = [
  "invited",
  "pending_approval",
  "active",
  "suspended",
  "rejected",
] as const;
export type ProfileStatus = (typeof PROFILE_STATUSES)[number];

export const INVITATION_STATUSES = ["pending", "accepted", "revoked", "expired"] as const;
export type InvitationStatus = (typeof INVITATION_STATUSES)[number];

export const VEHICLE_STATUSES = ["active", "in_shop", "out_of_service", "retired"] as const;
export type VehicleStatus = (typeof VEHICLE_STATUSES)[number];

export const INSPECTION_TYPES = ["pre_trip", "post_trip"] as const;
export type InspectionType = (typeof INSPECTION_TYPES)[number];

export const INSPECTION_STATUSES = [
  "in_progress",
  "submitted",
  "flagged",
  "reviewed",
] as const;
export type InspectionStatus = (typeof INSPECTION_STATUSES)[number];

export const CHECK_RESULTS = ["pass", "fail", "not_applicable"] as const;
export type CheckResult = (typeof CHECK_RESULTS)[number];

export const SEVERITIES = ["low", "medium", "high", "critical"] as const;
export type Severity = (typeof SEVERITIES)[number];

export const DEFECT_STATUSES = ["open", "in_progress", "resolved", "deferred"] as const;
export type DefectStatus = (typeof DEFECT_STATUSES)[number];

export const WORK_ORDER_STATUSES = [
  "open",
  "assigned",
  "in_progress",
  "on_hold",
  "completed",
  "cancelled",
] as const;
export type WorkOrderStatus = (typeof WORK_ORDER_STATUSES)[number];

export const BREAKDOWN_STATUSES = [
  "reported",
  "acknowledged",
  "dispatched",
  "on_site",
  "resolved",
  "cancelled",
] as const;
export type BreakdownStatus = (typeof BREAKDOWN_STATUSES)[number];

export const DAMAGE_REVIEW_DECISIONS = ["pending", "confirmed", "disputed", "dismissed"] as const;
export type DamageReviewDecision = (typeof DAMAGE_REVIEW_DECISIONS)[number];

export const NOTIFICATION_TYPES = [
  "breakdown_reported",
  "mechanic_dispatched",
  "work_order_updated",
  "damage_review_needed",
  "inspection_flagged",
  "invitation_received",
  "approval_needed",
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const AI_REVIEW_STATUSES = ["unreviewed", "confirmed", "overridden"] as const;
export type AiReviewStatus = (typeof AI_REVIEW_STATUSES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  driver: "Driver",
  mechanic: "Mechanic",
  dispatcher: "Dispatcher",
  supervisor: "Fleet Manager",
  company_admin: "Company Administrator",
  super_admin: "Platform Administrator",
};
