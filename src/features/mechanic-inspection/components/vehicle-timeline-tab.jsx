import { UserIcon, WrenchIcon } from "lucide-react";
import { ActivityTimeline } from "@/components/domain/activity-timeline";
import { EmptyState } from "@/components/domain/empty-state";
import { ErrorMessage } from "@/components/domain/error-message";
import { TableSkeleton } from "@/components/domain/loading-skeleton";
import { useVehicleInspectionHistory } from "@/features/vehicles/hooks/use-vehicles";
import { useBackendAuth } from "@/lib/api/backendAuth";
import { useMechanicInspectionHistory } from "@/features/mechanic-inspection/hooks/useMechanicInspection";
import { MECHANIC_READINESS_LABELS } from "@/features/mechanic-inspection/constants";
import { displayName } from "@/lib/format";

const DRIVER_TONE = { flagged: "warning", reviewed: "success", submitted: "default", in_progress: "default" };
const MECHANIC_TONE = { ready: "success", ready_with_advisory: "warning", restricted: "warning", out_of_service: "destructive", supervisor_review_required: "warning" };

/**
 * Driver pre-trip/post-trip inspections (still Postgres-hosted) and
 * mechanic readiness inspections (this new MongoDB-hosted system) as one
 * chronological trail — deliberately never merged into a single "type",
 * each event stays clearly labeled by which system it came from.
 */
function VehicleTimelineTab({ vehicleId }) {
  const backendAuth = useBackendAuth();
  const driverHistory = useVehicleInspectionHistory(vehicleId);
  const mechanicHistory = useMechanicInspectionHistory(backendAuth.ready ? vehicleId : undefined);

  if (driverHistory.isLoading || !backendAuth.ready || mechanicHistory.isLoading) return <TableSkeleton rows={3} />;
  if (driverHistory.isError) return <ErrorMessage onRetry={() => void driverHistory.refetch()} />;
  if (mechanicHistory.isError) return <ErrorMessage onRetry={() => void mechanicHistory.refetch()} />;

  const driverEvents = (driverHistory.data ?? [])
    .filter((row) => row.category === "pre_trip" || row.category === "post_trip")
    .map((row) => ({
      id: `driver-${row.id}`,
      title: `Driver ${row.category.replace("_", "-")} inspection — ${row.status}`,
      description: row.odometer != null ? `${row.odometer.toLocaleString()} mi` : undefined,
      actorName: row.inspector?.user_profiles ? displayName(row.inspector.user_profiles) : "Driver",
      timestamp: new Date(row.submitted_at ?? row.started_at).toLocaleString(),
      sortAt: row.submitted_at ?? row.started_at,
      icon: UserIcon,
      tone: DRIVER_TONE[row.status] ?? "default",
    }));

  const mechanicEvents = (mechanicHistory.data ?? []).map((row) => ({
    id: `mechanic-${row.id}`,
    title: `Mechanic readiness inspection — ${row.status === "draft" ? "in progress" : MECHANIC_READINESS_LABELS[row.mechanicReadinessStatus] ?? row.status}`,
    description: row.mileage != null ? `${row.mileage.toLocaleString()} mi` : undefined,
    actorName: "Mechanic",
    timestamp: new Date(row.completedAt ?? row.startedAt).toLocaleString(),
    sortAt: row.completedAt ?? row.startedAt,
    icon: WrenchIcon,
    tone: row.status === "draft" ? "default" : (MECHANIC_TONE[row.mechanicReadinessStatus] ?? "default"),
  }));

  const events = [...driverEvents, ...mechanicEvents].sort((a, b) => new Date(b.sortAt) - new Date(a.sortAt));

  if (events.length === 0) return <EmptyState title="No inspections recorded for this vehicle" />;

  return <ActivityTimeline events={events} />;
}

export { VehicleTimelineTab };
