import { CarIcon } from "lucide-react";
import { EmptyState } from "@/components/domain/empty-state";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { WizardFooter } from "@/features/pretrip/components/wizard-footer";
import type { VehicleDamageRecord } from "@/features/pretrip/api/pretrip";

interface ExistingDamageStepProps {
  damage: VehicleDamageRecord[];
  isLoading: boolean;
  onBack: () => void;
  onContinue: () => void;
}

/** Review-only step for previously documented body damage — the driver's
 * "Existing Damage" standardized photo later in the flow is meant to
 * re-confirm this list, not discover it for the first time. */
function ExistingDamageStep({ damage, isLoading, onBack, onContinue }: ExistingDamageStepProps) {
  return (
    <div className="space-y-4">
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading damage history…</p>
      ) : damage.length === 0 ? (
        <EmptyState icon={CarIcon} title="No existing damage on file" description="No pending or confirmed damage reports for this vehicle." />
      ) : (
        <Card>
          <CardContent className="divide-y divide-border p-0">
            {damage.map((record) => (
              <div key={record.id} className="space-y-1.5 p-4">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="secondary">{record.decision}</Badge>
                  {record.estimated_cost != null && (
                    <span className="text-xs text-muted-foreground">Est. ${record.estimated_cost.toLocaleString()}</span>
                  )}
                </div>
                <p className="text-sm text-foreground">{record.description}</p>
                <p className="text-xs text-muted-foreground">Documented {new Date(record.created_at).toLocaleDateString()}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
      <WizardFooter onBack={onBack} onContinue={onContinue} />
    </div>
  );
}

export { ExistingDamageStep };
