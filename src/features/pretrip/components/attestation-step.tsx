import { ShieldAlertIcon } from "lucide-react";
import { WarningBanner } from "@/components/layout/warning-banner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SignaturePad } from "@/features/pretrip/components/signature-pad";
import { WizardFooter } from "@/features/pretrip/components/wizard-footer";

interface AttestationStepProps {
  driverName: string;
  vehicleUnit: string;
  attested: boolean;
  onAttestedChange: (value: boolean) => void;
  onSignatureChange: (dataUrl: string | null) => void;
  hasSignature: boolean;
  canOverride: boolean;
  isCriticalBlock: boolean;
  overrideReason: string;
  onOverrideReasonChange: (value: string) => void;
  errorMessage: string | null;
  isSubmitting: boolean;
  onBack: () => void;
  onSubmit: () => void;
}

function AttestationStep({
  driverName,
  vehicleUnit,
  attested,
  onAttestedChange,
  onSignatureChange,
  hasSignature,
  canOverride,
  isCriticalBlock,
  overrideReason,
  onOverrideReasonChange,
  errorMessage,
  isSubmitting,
  onBack,
  onSubmit,
}: AttestationStepProps) {
  const readyToSubmit = attested && hasSignature && (!isCriticalBlock || (canOverride && overrideReason.trim().length >= 10));

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Driver certification</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-start gap-3">
            <Checkbox id="attest" checked={attested} onCheckedChange={(v) => onAttestedChange(v === true)} className="mt-0.5" />
            <Label htmlFor="attest" className="text-sm leading-snug font-normal text-foreground">
              I, {driverName}, certify that I performed this pre-trip inspection on Unit {vehicleUnit} and the responses recorded above are
              accurate to the best of my knowledge.
            </Label>
          </div>

          <div className="space-y-1.5">
            <Label>Signature</Label>
            <SignaturePad onChange={onSignatureChange} />
          </div>
        </CardContent>
      </Card>

      {isCriticalBlock && (
        <WarningBanner
          variant="critical"
          title="Trip start blocked by a critical failure"
          description={
            canOverride
              ? "As a supervisor or company administrator, you can override this and record why it's safe to proceed."
              : "A supervisor or company administrator must override this critical item before the trip can start."
          }
        />
      )}

      {isCriticalBlock && canOverride && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldAlertIcon className="size-4" />
              Supervisor override
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Label htmlFor="override-reason">Reason it's safe to proceed</Label>
            <Textarea
              id="override-reason"
              value={overrideReason}
              onChange={(e) => onOverrideReasonChange(e.target.value)}
              rows={3}
              placeholder="Explain why this vehicle can start its trip despite the critical failure."
            />
          </CardContent>
        </Card>
      )}

      {errorMessage && !isCriticalBlock && <WarningBanner variant="critical" title="Couldn't submit inspection" description={errorMessage} />}

      <WizardFooter
        onBack={onBack}
        onContinue={onSubmit}
        continueLabel={isCriticalBlock && canOverride ? "Override and submit" : "Submit inspection"}
        continueDisabled={!readyToSubmit}
        continuePending={isSubmitting}
      />
    </div>
  );
}

export { AttestationStep };
