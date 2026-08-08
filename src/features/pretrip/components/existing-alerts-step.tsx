import { ShieldAlertIcon } from "lucide-react";
import { EmptyState } from "@/components/domain/empty-state";
import { SeverityBadge } from "@/components/domain/severity-badge";
import { StatusBadge } from "@/components/domain/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { WizardFooter } from "@/features/pretrip/components/wizard-footer";
import type { VehicleAlert } from "@/features/pretrip/api/pretrip";

interface ExistingAlertsStepProps {
  alerts: VehicleAlert[];
  isLoading: boolean;
  onBack: () => void;
  onContinue: () => void;
}

/** Review-only step: shows the driver every open defect already on file for
 * this vehicle before they start checking things off, so a pre-existing
 * issue doesn't look like something they just found. */
function ExistingAlertsStep({ alerts, isLoading, onBack, onContinue }: ExistingAlertsStepProps) {
  return (
    <div className="space-y-4">
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading open alerts…</p>
      ) : alerts.length === 0 ? (
        <EmptyState icon={ShieldAlertIcon} title="No open alerts" description="This vehicle has no unresolved defect reports on file." />
      ) : (
        <Card>
          <CardContent className="divide-y divide-border p-0">
            {alerts.map((alert) => (
              <div key={alert.id} className="space-y-1.5 p-4">
                <div className="flex items-center justify-between gap-2">
                  <SeverityBadge severity={alert.severity} />
                  <StatusBadge status={alert.status} />
                </div>
                <p className="text-sm text-foreground">{alert.description}</p>
                <p className="text-xs text-muted-foreground">Reported {new Date(alert.created_at).toLocaleDateString()}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
      <WizardFooter onBack={onBack} onContinue={onContinue} />
    </div>
  );
}

export { ExistingAlertsStep };
