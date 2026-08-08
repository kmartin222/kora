import { Badge } from "@/components/ui/badge";
import type {
  BreakdownStatus,
  DamageReviewDecision,
  DefectStatus,
  InspectionStatus,
  MembershipStatus,
  VehicleStatus,
  WorkOrderStatus,
} from "@/types/domain";

type KnownStatus =
  | VehicleStatus
  | InspectionStatus
  | WorkOrderStatus
  | BreakdownStatus
  | DefectStatus
  | DamageReviewDecision
  | MembershipStatus;

type BadgeVariant = "success" | "warning" | "destructive" | "info" | "secondary" | "outline";

const STATUS_CONFIG: Record<string, { label: string; variant: BadgeVariant }> = {
  // Vehicles
  available: { label: "Available", variant: "success" },
  in_use: { label: "In Use", variant: "info" },
  inspection_required: { label: "Inspection Required", variant: "warning" },
  maintenance_due: { label: "Maintenance Due", variant: "warning" },
  out_of_service: { label: "Out of Service", variant: "destructive" },
  breakdown_reported: { label: "Breakdown Reported", variant: "destructive" },
  awaiting_repair: { label: "Awaiting Repair", variant: "warning" },
  being_repaired: { label: "Being Repaired", variant: "info" },
  awaiting_parts: { label: "Awaiting Parts", variant: "warning" },
  tow_required: { label: "Tow Required", variant: "destructive" },
  retired: { label: "Retired", variant: "secondary" },

  // Inspections
  in_progress: { label: "In Progress", variant: "info" },
  submitted: { label: "Submitted", variant: "secondary" },
  flagged: { label: "Flagged", variant: "warning" },
  reviewed: { label: "Reviewed", variant: "success" },

  // Work orders / defects (shared keys)
  open: { label: "Open", variant: "warning" },
  assigned: { label: "Assigned", variant: "info" },
  on_hold: { label: "On Hold", variant: "secondary" },
  completed: { label: "Completed", variant: "success" },
  cancelled: { label: "Cancelled", variant: "secondary" },
  resolved: { label: "Resolved", variant: "success" },
  deferred: { label: "Deferred", variant: "secondary" },

  // Breakdowns
  reported: { label: "Reported", variant: "destructive" },
  acknowledged: { label: "Acknowledged", variant: "warning" },
  dispatched: { label: "Dispatched", variant: "info" },
  on_site: { label: "On Site", variant: "info" },

  // Damage review
  pending: { label: "Pending Review", variant: "warning" },
  confirmed: { label: "Confirmed", variant: "destructive" },
  disputed: { label: "Disputed", variant: "warning" },
  dismissed: { label: "Dismissed", variant: "secondary" },

  // Membership (employment status)
  invited: { label: "Invited", variant: "secondary" },
  pending_approval: { label: "Pending Approval", variant: "warning" },
  suspended: { label: "Suspended", variant: "destructive" },
  terminated: { label: "Terminated", variant: "destructive" },
  rejected: { label: "Rejected", variant: "destructive" },
};

/**
 * Renders any FleetGuard status enum as a consistent, unambiguous badge.
 * Centralizing the label/color mapping here means a new status value is a
 * one-line addition, not a find-and-replace across every page.
 */
function StatusBadge({ status, className }: { status: KnownStatus | string; className?: string }) {
  const config = STATUS_CONFIG[status] ?? { label: humanize(status), variant: "outline" as const };

  return (
    <Badge variant={config.variant} className={className}>
      {config.label}
    </Badge>
  );
}

function humanize(value: string) {
  return value
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export { StatusBadge };
