import { CheckCircle2Icon, OctagonAlertIcon, TriangleAlertIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  DRIVER_PRETRIP_LABELS,
  FINAL_RELEASE_LABELS,
  MECHANIC_READINESS_LABELS,
} from "@/features/mechanic-inspection/constants";

const TONE_ICON = { pass: CheckCircle2Icon, flagged: TriangleAlertIcon, fail: OctagonAlertIcon };

function nextActionFor(finalReleaseStatus) {
  switch (finalReleaseStatus) {
    case "released":
      return "Vehicle may be released for driver pre-trip / trip start.";
    case "released_with_restrictions":
      return "Vehicle may operate only within its recorded restrictions.";
    case "awaiting_driver_pretrip":
      return "Vehicle is mechanically cleared — awaiting a driver pre-trip inspection.";
    case "awaiting_supervisor_decision":
      return "A supervisor must review this vehicle before it can be released.";
    case "out_of_service":
      return "Vehicle must not be driven. Schedule repair before any further inspection.";
    default:
      return "No further action recommended yet.";
  }
}

function ResultScreen({ vehicle, inspection, vehicleStatus, review }) {
  const Icon = TONE_ICON[inspection.result] ?? CheckCircle2Icon;

  return (
    <Card>
      <CardContent className="space-y-5 py-8">
        <div className="flex flex-col items-center gap-3 text-center">
          <Icon className={inspection.result === "pass" ? "size-14 text-success" : inspection.result === "fail" ? "size-14 text-destructive" : "size-14 text-warning"} />
          <div>
            <p className="text-lg font-semibold text-foreground">Mechanic readiness inspection submitted</p>
            <p className="text-sm text-muted-foreground">Unit {vehicle.unit_number}</p>
          </div>
        </div>

        <Separator />

        <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs tracking-wide text-muted-foreground uppercase">Mechanic Readiness</p>
            <p className="font-medium text-foreground">{MECHANIC_READINESS_LABELS[vehicleStatus.mechanicReadinessStatus]}</p>
          </div>
          <div>
            <p className="text-xs tracking-wide text-muted-foreground uppercase">Driver Pre-Trip Status</p>
            <p className="font-medium text-foreground">{DRIVER_PRETRIP_LABELS[vehicleStatus.driverPreTripStatus]}</p>
          </div>
          <div>
            <p className="text-xs tracking-wide text-muted-foreground uppercase">Final Release Status</p>
            <p className="font-medium text-foreground">{FINAL_RELEASE_LABELS[vehicleStatus.finalReleaseStatus]}</p>
          </div>
          <div>
            <p className="text-xs tracking-wide text-muted-foreground uppercase">Supervisor Review</p>
            <p className="font-medium text-foreground">
              {vehicleStatus.mechanicReadinessStatus === "supervisor_review_required" || vehicleStatus.finalReleaseStatus === "awaiting_supervisor_decision"
                ? "Required"
                : "Not required"}
            </p>
          </div>
          <div>
            <p className="text-xs tracking-wide text-muted-foreground uppercase">Defects Created</p>
            <p className="font-medium text-foreground">{review.defectsCreated.length}</p>
          </div>
          <div>
            <p className="text-xs tracking-wide text-muted-foreground uppercase">Work Orders Created</p>
            <p className="font-medium text-foreground">{review.workOrdersCreated.length}</p>
          </div>
        </div>

        <Separator />

        <div className="rounded-md bg-muted/50 p-3 text-sm">
          <p className="font-medium text-foreground">Recommended next action</p>
          <p className="text-muted-foreground">{nextActionFor(vehicleStatus.finalReleaseStatus)}</p>
        </div>

        <div className="flex justify-center gap-2">
          <Button asChild>
            <Link to="/mechanic">Back to dashboard</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to={`/vehicles/${vehicle.id}`}>View vehicle</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export { ResultScreen };
