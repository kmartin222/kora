import { CheckCircle2Icon, ClipboardCheckIcon, ShieldCheckIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useBackendAuth } from "@/lib/api/backendAuth";
import { useVehicleStatus } from "@/features/mechanic-inspection/hooks/useMechanicInspection";
import {
  DRIVER_PRETRIP_LABELS,
  FINAL_RELEASE_LABELS,
  MECHANIC_READINESS_LABELS,
} from "@/features/mechanic-inspection/constants";

const MECHANIC_TONE = {
  not_inspected: "secondary",
  inspection_in_progress: "info",
  ready: "success",
  ready_with_advisory: "warning",
  restricted: "warning",
  out_of_service: "destructive",
  supervisor_review_required: "warning",
};

const DRIVER_TONE = {
  not_started: "secondary",
  in_progress: "info",
  passed: "success",
  failed: "destructive",
  override_required: "warning",
  completed_with_defects: "warning",
};

const FINAL_TONE = {
  not_eligible: "secondary",
  awaiting_mechanic_inspection: "info",
  awaiting_driver_pretrip: "info",
  awaiting_supervisor_decision: "warning",
  released: "success",
  released_with_restrictions: "warning",
  out_of_service: "destructive",
};

/**
 * The three release-related status systems, kept visibly and structurally
 * separate — this is the frontend expression of the "must remain separate"
 * rule from server/src/services/statusService.js. Never collapse these
 * into one badge.
 */
function ReleaseStatusCards({ vehicleId }) {
  const backendAuth = useBackendAuth();
  const { data: status, isLoading } = useVehicleStatus(backendAuth.ready ? vehicleId : undefined);

  if (!backendAuth.ready || isLoading || !status) {
    return (
      <div className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Card key={i}>
            <CardContent className="py-8 text-center text-sm text-muted-foreground">Loading readiness status…</CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-3">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ClipboardCheckIcon className="size-4" />
            Mechanic Readiness
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-1.5">
          <Badge variant={MECHANIC_TONE[status.mechanicReadinessStatus]}>{MECHANIC_READINESS_LABELS[status.mechanicReadinessStatus]}</Badge>
          {status.outOfServiceReason && <p className="text-xs text-destructive">{status.outOfServiceReason}</p>}
          {status.restrictions?.some((r) => r.active) && (
            <p className="text-xs text-muted-foreground">{status.restrictions.filter((r) => r.active).length} active restriction(s)</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <CheckCircle2Icon className="size-4" />
            Driver Pre-Trip
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Badge variant={DRIVER_TONE[status.driverPreTripStatus]}>{DRIVER_PRETRIP_LABELS[status.driverPreTripStatus]}</Badge>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldCheckIcon className="size-4" />
            Final Release Status
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-1.5">
          <Badge variant={FINAL_TONE[status.finalReleaseStatus]}>{FINAL_RELEASE_LABELS[status.finalReleaseStatus]}</Badge>
          {status.supervisorOverride?.active && (
            <p className="text-xs text-muted-foreground">Supervisor override active: {status.supervisorOverride.reason}</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export { ReleaseStatusCards };
