import * as React from "react";
import { toast } from "sonner";
import { WarningBanner } from "@/components/layout/warning-banner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { WizardFooter } from "@/features/pretrip/components/wizard-footer";
import { FINAL_DECISIONS, MECHANIC_READINESS_LABELS } from "@/features/mechanic-inspection/constants";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const RANK = { ready: 0, ready_with_advisory: 1, supervisor_review_required: 2, restricted: 3, out_of_service: 4 };

function FinalDecisionStep({ mechanicName, vehicleUnit, recommendedStatus, isSubmitting, errorMessage, onBack, onSubmit }) {
  const [finalDecision, setFinalDecision] = React.useState(recommendedStatus);
  const [diagnosticNotes, setDiagnosticNotes] = React.useState("");
  const [certified, setCertified] = React.useState(false);

  const floorRank = RANK[recommendedStatus] ?? 0;
  const readyToSubmit = certified && finalDecision;

  async function handleSubmit() {
    if (!readyToSubmit) return;
    try {
      await onSubmit({
        finalDecision,
        diagnosticNotes: diagnosticNotes || null,
        attestation: { attestedBy: mechanicName, certifiedText: `I, ${mechanicName}, certify this mechanic readiness inspection of Unit ${vehicleUnit} is accurate.` },
      });
    } catch (err) {
      toast.error("Couldn't submit inspection", { description: err.message });
    }
  }

  return (
    <div className="space-y-4">
      {recommendedStatus !== "ready" && (
        <WarningBanner
          variant={recommendedStatus === "out_of_service" ? "critical" : "warning"}
          title={`At least ${MECHANIC_READINESS_LABELS[recommendedStatus]} is required`}
          description="One or more item results require this floor — you can choose an equally or more restrictive status, but not a less restrictive one. A supervisor override is the only way to release below this."
        />
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Final Vehicle Status</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {FINAL_DECISIONS.map((d) => {
            const disabled = RANK[d.key] < floorRank;
            return (
              <Button
                key={d.key}
                type="button"
                variant={finalDecision === d.key ? "default" : "outline"}
                disabled={disabled}
                onClick={() => setFinalDecision(d.key)}
                className={cn("justify-start", disabled && "opacity-50")}
              >
                {d.label}
              </Button>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Diagnostic Notes</CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea value={diagnosticNotes} onChange={(e) => setDiagnosticNotes(e.target.value)} rows={3} placeholder="Overall diagnostic summary…" />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Attestation</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-start gap-3">
            <Checkbox id="mech-attest" checked={certified} onCheckedChange={(v) => setCertified(v === true)} className="mt-0.5" />
            <Label htmlFor="mech-attest" className="text-sm leading-snug font-normal text-foreground">
              I, {mechanicName}, certify this mechanic readiness inspection of Unit {vehicleUnit} is accurate to the best of my knowledge.
            </Label>
          </div>
        </CardContent>
      </Card>

      {errorMessage && <WarningBanner variant="critical" title="Couldn't submit" description={errorMessage} />}

      <WizardFooter onBack={onBack} onContinue={() => void handleSubmit()} continueLabel="Submit inspection" continueDisabled={!readyToSubmit} continuePending={isSubmitting} />
    </div>
  );
}

export { FinalDecisionStep };
