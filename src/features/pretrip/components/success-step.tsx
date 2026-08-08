import { CheckCircle2Icon, TriangleAlertIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface SuccessStepProps {
  vehicleUnit: string;
  status: "submitted" | "flagged";
  overrideApplied: boolean;
}

function SuccessStep({ vehicleUnit, status, overrideApplied }: SuccessStepProps) {
  const flagged = status === "flagged";

  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
        {flagged ? <TriangleAlertIcon className="size-14 text-warning" /> : <CheckCircle2Icon className="size-14 text-success" />}
        <div className="space-y-1.5">
          <p className="text-lg font-semibold text-foreground">Pre-trip inspection submitted</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            {flagged
              ? `Unit ${vehicleUnit}'s inspection was recorded with flagged items — a supervisor has been notified.`
              : `Unit ${vehicleUnit} passed its pre-trip inspection. You're clear to start the trip.`}
            {overrideApplied && " A supervisor override was recorded for the critical failure."}
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild>
            <Link to="/driver">Back to dashboard</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/scan-vehicle">Scan another vehicle</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export { SuccessStep };
