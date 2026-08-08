import { ChevronLeftIcon, ChevronRightIcon, LoaderCircleIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

interface WizardFooterProps {
  onBack?: () => void;
  onContinue?: () => void;
  continueLabel?: string;
  continueDisabled?: boolean;
  continuePending?: boolean;
  hideBack?: boolean;
}

/** Shared Back/Continue nav row for every wizard step — kept as one
 * component so the pre-trip flow reads consistently regardless of which
 * step is on screen. */
function WizardFooter({ onBack, onContinue, continueLabel = "Continue", continueDisabled, continuePending, hideBack }: WizardFooterProps) {
  return (
    <div className="flex gap-2">
      {!hideBack && (
        <Button type="button" variant="outline" onClick={onBack} disabled={continuePending}>
          <ChevronLeftIcon />
          Back
        </Button>
      )}
      <Button type="button" className="flex-1" onClick={onContinue} disabled={continueDisabled || continuePending}>
        {continuePending ? <LoaderCircleIcon className="animate-spin" /> : null}
        {continueLabel}
        {!continuePending && <ChevronRightIcon />}
      </Button>
    </div>
  );
}

export { WizardFooter };
