import { GaugeIcon } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { WizardFooter } from "@/features/pretrip/components/wizard-footer";

/** Records the mechanic's own mileage/engine-hours reading for this
 * inspection — a fresh reading taken now, not just an echo of the
 * vehicle's last-known values shown in the review step. */
function ReadingsStep({ inspection, isSaving, onSave, onBack, onContinue }) {
  const [mileage, setMileage] = React.useState(inspection.mileage != null ? String(inspection.mileage) : "");
  const [engineHours, setEngineHours] = React.useState(inspection.engineHours != null ? String(inspection.engineHours) : "");
  const [error, setError] = React.useState(null);

  const mileageValid = mileage.trim() !== "" && !Number.isNaN(Number(mileage));
  const engineHoursValid = engineHours.trim() !== "" && !Number.isNaN(Number(engineHours));

  async function handleContinue() {
    if (!mileageValid || !engineHoursValid) {
      setError("Enter both mileage and engine hours as numbers.");
      return;
    }
    try {
      await onSave({ mileage: Number(mileage), engineHours: Number(engineHours) });
      onContinue();
    } catch (err) {
      toast.error("Couldn't save readings", { description: err.message });
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="flex items-center gap-3 text-muted-foreground">
            <GaugeIcon className="size-6" />
            <p className="font-semibold text-foreground">Record current readings</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="mileage">Mileage</Label>
            <Input id="mileage" type="number" inputMode="decimal" value={mileage} onChange={(e) => setMileage(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="engine-hours">Engine hours</Label>
            <Input id="engine-hours" type="number" inputMode="decimal" value={engineHours} onChange={(e) => setEngineHours(e.target.value)} />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </CardContent>
      </Card>
      <WizardFooter onBack={onBack} onContinue={() => void handleContinue()} continuePending={isSaving} />
    </div>
  );
}

export { ReadingsStep };
