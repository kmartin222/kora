import { CameraIcon } from "lucide-react";
import { SeverityBadge } from "@/components/domain/severity-badge";
import { WarningBanner } from "@/components/layout/warning-banner";
import { Card, CardContent } from "@/components/ui/card";
import { WizardFooter } from "@/features/pretrip/components/wizard-footer";
import type { FailingItem } from "@/features/pretrip/lib/utils";
import type { InspectionMedia } from "@/types/database";

interface DefectSummaryStepProps {
  failingItems: FailingItem[];
  media: InspectionMedia[];
  onBack: () => void;
  onContinue: () => void;
}

/** Failed-item workflow: a driver can't submit without seeing exactly what
 * failed and how severe it is. Editing happens back in the checklist —
 * this step is a confirming summary, and the place a critical failure's
 * consequence (trip-start block pending supervisor override) is explained
 * before the driver reaches the review/attestation screens. */
function DefectSummaryStep({ failingItems, media, onBack, onContinue }: DefectSummaryStepProps) {
  const hasCritical = failingItems.some((f) => (f.response.severity ?? f.item.severity) === "critical");

  return (
    <div className="space-y-4">
      {hasCritical && (
        <WarningBanner
          variant="critical"
          title="Critical failure detected"
          description="This vehicle cannot start its trip until a supervisor or company administrator reviews and overrides this critical item with a written reason."
        />
      )}

      <Card>
        <CardContent className="divide-y divide-border p-0">
          {failingItems.map(({ item, response }) => {
            const photoCount = media.filter((m) => m.response_id === response.id).length;
            const severity = response.severity ?? item.severity;
            return (
              <div key={item.id} className="space-y-1.5 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-foreground">{item.label}</p>
                  <SeverityBadge severity={severity} />
                </div>
                {response.notes && <p className="text-sm text-muted-foreground">{response.notes}</p>}
                <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <CameraIcon className="size-3.5" />
                  {photoCount > 0 ? `${photoCount} photo${photoCount === 1 ? "" : "s"} attached` : "No photo attached"}
                </p>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <WizardFooter onBack={onBack} onContinue={onContinue} continueLabel="Continue to review" />
    </div>
  );
}

export { DefectSummaryStep };
