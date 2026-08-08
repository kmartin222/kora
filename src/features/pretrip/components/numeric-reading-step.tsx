import * as React from "react";
import { toast } from "sonner";
import { WizardFooter } from "@/features/pretrip/components/wizard-footer";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { InspectionResponse, InspectionTemplateItem } from "@/types/database";

interface NumericReadingStepProps {
  item: InspectionTemplateItem;
  response: InspectionResponse | undefined;
  icon: React.ReactNode;
  unit?: string;
  min?: number;
  max?: number;
  helperText?: string;
  isSaving: boolean;
  onSave: (value: number) => Promise<void>;
  onBack: () => void;
  onContinue: () => void;
}

/** Generic numeric-input step, reused for Starting Mileage, Starting Engine
 * Hours, and Fuel Level — each gets its own dedicated wizard step per the
 * spec, but they're all "one number, saved as this checklist item's
 * response" underneath. */
function NumericReadingStep({ item, response, icon, unit, min, max, helperText, isSaving, onSave, onBack, onContinue }: NumericReadingStepProps) {
  const [value, setValue] = React.useState(response?.numeric_value != null ? String(response.numeric_value) : "");
  const [error, setError] = React.useState<string | null>(null);

  const parsed = Number(value);
  const isValid = value.trim() !== "" && !Number.isNaN(parsed) && (min === undefined || parsed >= min) && (max === undefined || parsed <= max);

  async function handleContinue() {
    if (!isValid) {
      setError("Enter a valid number" + (min !== undefined && max !== undefined ? ` between ${min} and ${max}` : ""));
      return;
    }
    setError(null);
    try {
      await onSave(parsed);
      onContinue();
    } catch (err) {
      toast.error("Couldn't save this reading", { description: err instanceof Error ? err.message : undefined });
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="flex items-center gap-3 text-muted-foreground">
            {icon}
            <div>
              <p className="font-semibold text-foreground">{item.label}</p>
              {item.instructions && <p className="text-sm text-muted-foreground">{item.instructions}</p>}
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="numeric-reading">{item.label}</Label>
            <div className="relative">
              <Input
                id="numeric-reading"
                type="number"
                inputMode="decimal"
                value={value}
                onChange={(e) => {
                  setValue(e.target.value);
                  setError(null);
                }}
                min={min}
                max={max}
                placeholder="0"
                className={unit ? "pr-14" : undefined}
                autoFocus
              />
              {unit && (
                <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted-foreground">{unit}</span>
              )}
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            {helperText && !error && <p className="text-xs text-muted-foreground">{helperText}</p>}
          </div>
        </CardContent>
      </Card>

      <WizardFooter onBack={onBack} onContinue={() => void handleContinue()} continueDisabled={!isValid} continuePending={isSaving} />
    </div>
  );
}

export { NumericReadingStep };
