import { GaugeIcon, MapPinIcon, UserIcon } from "lucide-react";
import { StatusBadge } from "@/components/domain/status-badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { WizardFooter } from "@/features/pretrip/components/wizard-footer";
import type { VehicleWithRelations } from "@/features/vehicles/api/vehicles";
import { displayName, initials } from "@/lib/format";
import type { UserProfile } from "@/types/database";

interface VehicleConfirmationStepProps {
  vehicle: VehicleWithRelations;
  driverProfile: UserProfile | null;
  locationNote: string;
  isStarting: boolean;
  onContinue: () => void;
}

function VehicleConfirmationStep({ vehicle, driverProfile, locationNote, isStarting, onContinue }: VehicleConfirmationStepProps) {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle className="text-base">Unit {vehicle.unit_number}</CardTitle>
          <StatusBadge status={vehicle.status} />
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p className="text-muted-foreground">{[vehicle.year, vehicle.make, vehicle.model].filter(Boolean).join(" ")}</p>
          {vehicle.vin && <p className="font-mono text-xs text-muted-foreground">VIN {vehicle.vin}</p>}
          {vehicle.license_plate && (
            <p className="text-xs text-muted-foreground">
              Plate {vehicle.license_plate} {vehicle.plate_state}
            </p>
          )}
          <p className="inline-flex items-center gap-1.5 pt-1 text-xs text-muted-foreground">
            <GaugeIcon className="size-3.5" />
            Last recorded: {vehicle.current_odometer ?? "—"} mi · {vehicle.current_engine_hours ?? "—"} hrs
          </p>
          <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <MapPinIcon className="size-3.5" />
            {locationNote}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Driver</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center gap-3">
          <Avatar className="size-9">
            <AvatarFallback>{driverProfile ? initials(driverProfile) : "?"}</AvatarFallback>
          </Avatar>
          <div>
            <p className="text-sm font-semibold text-foreground">{driverProfile ? displayName(driverProfile) : "—"}</p>
            <p className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <UserIcon className="size-3.5" />
              Signed in as this driver
            </p>
          </div>
        </CardContent>
      </Card>

      <WizardFooter hideBack onContinue={onContinue} continueLabel="Confirm & start inspection" continuePending={isStarting} />
    </div>
  );
}

export { VehicleConfirmationStep };
