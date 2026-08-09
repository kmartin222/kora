import { AlertTriangleIcon, CheckCircle2Icon, ClipboardListIcon, WrenchIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { WarningBanner } from "@/components/layout/warning-banner";
import { WizardFooter } from "@/features/pretrip/components/wizard-footer";
import { MECHANIC_READINESS_LABELS } from "@/features/mechanic-inspection/constants";
import { getMaintenanceConcerns } from "@/features/mechanic-inspection/lib/utils";

function ItemList({ rows, tone }) {
  if (rows.length === 0) return <p className="text-sm text-muted-foreground">None.</p>;
  return (
    <ul className="space-y-1 text-sm">
      {rows.map(({ item, response }) => (
        <li key={item.itemId} className="flex items-center justify-between gap-2">
          <span>{item.label}</span>
          {tone !== "plain" && <Badge variant={tone}>{response.severity ?? item.severity}</Badge>}
        </li>
      ))}
    </ul>
  );
}

function ReviewScreen({ review, vehicle, onBack, onContinue }) {
  const { passed, failed, restricted, missingRequired, missingPhotos, defectsCreated, workOrdersCreated, recommendedMechanicReadinessStatus } = review;
  const { overdue } = getMaintenanceConcerns(vehicle);
  const canContinue = missingRequired.length === 0 && missingPhotos.length === 0;

  return (
    <div className="space-y-4">
      {!canContinue && (
        <WarningBanner
          variant="critical"
          title="Missing required information"
          description={[...missingRequired.map((l) => `Missing: ${l}`), ...missingPhotos.map((l) => `Missing photo: ${l}`)].join(" · ")}
        />
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recommended Vehicle Status</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-lg font-semibold text-foreground">{MECHANIC_READINESS_LABELS[recommendedMechanicReadinessStatus]}</p>
          <p className="text-sm text-muted-foreground">Based on item results — you'll make the final call on the next screen.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <CheckCircle2Icon className="size-4 text-success" />
            Passed ({passed.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ItemList rows={passed} tone="plain" />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <AlertTriangleIcon className="size-4 text-destructive" />
            Failed ({failed.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ItemList rows={failed} tone="destructive" />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <AlertTriangleIcon className="size-4 text-warning" />
            Restricted ({restricted.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ItemList rows={restricted} tone="warning" />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ClipboardListIcon className="size-4" />
            Defects & Work Orders Created
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-1 text-sm">
          <p>{defectsCreated.length} defect report(s) created</p>
          <p>{workOrdersCreated.length} work order(s) created</p>
        </CardContent>
      </Card>

      {overdue.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <WrenchIcon className="size-4 text-destructive" />
              Maintenance Concerns
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm text-destructive">
            {overdue.map((m) => (
              <p key={m.label}>
                Overdue — {m.label}: {m.detail}
              </p>
            ))}
          </CardContent>
        </Card>
      )}

      <WizardFooter onBack={onBack} onContinue={onContinue} continueLabel="Continue to final decision" continueDisabled={!canContinue} />
    </div>
  );
}

export { ReviewScreen };
