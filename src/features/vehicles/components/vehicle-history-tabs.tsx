import { ActivityTimeline } from "@/components/domain/activity-timeline";
import { EmptyState } from "@/components/domain/empty-state";
import { ErrorMessage } from "@/components/domain/error-message";
import { TableSkeleton } from "@/components/domain/loading-skeleton";
import {
  useVehicleAssignmentHistory,
  useVehicleDamageHistory,
  useVehicleInspectionHistory,
  useVehicleMaintenanceHistory,
  useVehicleStatusHistory,
  useVehicleTripHistory,
} from "@/features/vehicles/hooks/use-vehicles";
import { displayName } from "@/lib/format";
import { VEHICLE_STATUS_LABELS, type VehicleStatus } from "@/types/domain";

function actorLabel(profile: { first_name: string; last_name: string } | null | undefined) {
  return profile ? displayName(profile) : "System";
}

function StatusHistoryTab({ vehicleId }: { vehicleId: string }) {
  const { data, isLoading, isError, refetch } = useVehicleStatusHistory(vehicleId);
  if (isLoading) return <TableSkeleton rows={3} />;
  if (isError) return <ErrorMessage onRetry={() => void refetch()} />;
  if (!data || data.length === 0) return <EmptyState title="No status changes yet" />;

  return (
    <ActivityTimeline
      events={data.map((row) => ({
        id: row.id,
        title: row.previous_status
          ? `${VEHICLE_STATUS_LABELS[row.previous_status as VehicleStatus] ?? row.previous_status} → ${VEHICLE_STATUS_LABELS[row.new_status as VehicleStatus] ?? row.new_status}`
          : `Set to ${VEHICLE_STATUS_LABELS[row.new_status as VehicleStatus] ?? row.new_status}`,
        description: row.reason ?? undefined,
        actorName: actorLabel(row.changed_by_profile),
        timestamp: new Date(row.changed_at).toLocaleString(),
      }))}
    />
  );
}

function InspectionHistoryTab({ vehicleId }: { vehicleId: string }) {
  const { data, isLoading, isError, refetch } = useVehicleInspectionHistory(vehicleId);
  if (isLoading) return <TableSkeleton rows={3} />;
  if (isError) return <ErrorMessage onRetry={() => void refetch()} />;
  if (!data || data.length === 0) return <EmptyState title="No inspections recorded for this vehicle" />;

  return (
    <ActivityTimeline
      events={data.map((row) => ({
        id: row.id,
        title: `${row.category.replace("_", "-")} inspection — ${row.status}`,
        description: row.odometer != null ? `${row.odometer.toLocaleString()} mi` : undefined,
        actorName: actorLabel(row.inspector?.user_profiles),
        timestamp: new Date(row.submitted_at ?? row.started_at).toLocaleString(),
        tone: row.status === "flagged" ? "warning" : row.status === "reviewed" ? "success" : "default",
      }))}
    />
  );
}

function MaintenanceHistoryTab({ vehicleId }: { vehicleId: string }) {
  const { data, isLoading, isError, refetch } = useVehicleMaintenanceHistory(vehicleId);
  if (isLoading) return <TableSkeleton rows={3} />;
  if (isError) return <ErrorMessage onRetry={() => void refetch()} />;
  if (!data || data.length === 0) return <EmptyState title="No maintenance recorded for this vehicle" />;

  return (
    <ActivityTimeline
      events={data.map((row) => ({
        id: row.id,
        title: row.maintenance_type?.name ?? "Maintenance",
        description: [
          row.odometer != null ? `${row.odometer.toLocaleString()} mi` : null,
          row.cost != null ? `$${row.cost.toFixed(2)}` : null,
          row.notes,
        ]
          .filter(Boolean)
          .join(" · "),
        actorName: actorLabel(row.performed_by?.user_profiles),
        timestamp: new Date(row.performed_at).toLocaleString(),
        tone: "success",
      }))}
    />
  );
}

function DamageHistoryTab({ vehicleId }: { vehicleId: string }) {
  const { data, isLoading, isError, refetch } = useVehicleDamageHistory(vehicleId);
  if (isLoading) return <TableSkeleton rows={3} />;
  if (isError) return <ErrorMessage onRetry={() => void refetch()} />;
  if (!data || data.length === 0) return <EmptyState title="No damage reports for this vehicle" />;

  return (
    <ActivityTimeline
      events={data.map((row) => ({
        id: row.id,
        title: row.description,
        description: row.estimated_cost != null ? `Estimated cost: $${row.estimated_cost.toFixed(2)}` : undefined,
        timestamp: new Date(row.created_at).toLocaleString(),
        tone: row.decision === "confirmed" ? "destructive" : row.decision === "dismissed" ? "default" : "warning",
      }))}
    />
  );
}

function TripHistoryTab({ vehicleId }: { vehicleId: string }) {
  const { data, isLoading, isError, refetch } = useVehicleTripHistory(vehicleId);
  if (isLoading) return <TableSkeleton rows={3} />;
  if (isError) return <ErrorMessage onRetry={() => void refetch()} />;
  if (!data || data.length === 0) return <EmptyState title="No trips recorded for this vehicle" />;

  return (
    <ActivityTimeline
      events={data.map((row) => ({
        id: row.id,
        title: row.route_name ?? "Trip",
        description:
          row.start_odometer != null && row.end_odometer != null
            ? `${row.start_odometer.toLocaleString()} → ${row.end_odometer.toLocaleString()} mi`
            : undefined,
        actorName: actorLabel(row.driver?.user_profiles),
        timestamp: new Date(row.started_at).toLocaleString(),
        tone: row.status === "completed" ? "success" : row.status === "cancelled" ? "default" : "default",
      }))}
    />
  );
}

function AssignmentHistoryTab({ vehicleId }: { vehicleId: string }) {
  const { data, isLoading, isError, refetch } = useVehicleAssignmentHistory(vehicleId);
  if (isLoading) return <TableSkeleton rows={3} />;
  if (isError) return <ErrorMessage onRetry={() => void refetch()} />;
  if (!data || data.length === 0) return <EmptyState title="No employees have been assigned to this vehicle" />;

  return (
    <ActivityTimeline
      events={data.map((row) => ({
        id: row.id,
        title: actorLabel(row.driver?.user_profiles),
        description: [
          row.end_date ? `${row.start_date} → ${row.end_date}` : `Since ${row.start_date}`,
          row.connected_via === "qr_scan" ? "Connected via QR scan" : "Connected manually",
          row.critical_defect_override_reason ? `Supervisor override: ${row.critical_defect_override_reason}` : null,
        ]
          .filter(Boolean)
          .join(" · "),
        timestamp: row.end_date ? "Ended" : "Active",
        tone: row.end_date ? "default" : "success",
      }))}
    />
  );
}

export {
  StatusHistoryTab,
  InspectionHistoryTab,
  MaintenanceHistoryTab,
  DamageHistoryTab,
  TripHistoryTab,
  AssignmentHistoryTab,
};
