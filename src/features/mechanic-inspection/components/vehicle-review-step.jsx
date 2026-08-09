import { CalendarIcon, ClockIcon, GaugeIcon, ShieldAlertIcon, WrenchIcon } from "lucide-react";
import { SeverityBadge } from "@/components/domain/severity-badge";
import { StatusBadge } from "@/components/domain/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { WizardFooter } from "@/features/pretrip/components/wizard-footer";
import { useVehicleInspectionHistory, useVehicleOpenDefects } from "@/features/vehicles/hooks/use-vehicles";
import { useMechanicInspectionHistory, useMongoDefects, useVehicleStatus } from "@/features/mechanic-inspection/hooks/useMechanicInspection";
import { getMaintenanceConcerns } from "@/features/mechanic-inspection/lib/utils";
import { MECHANIC_READINESS_LABELS } from "@/features/mechanic-inspection/constants";

function Section({ icon: Icon, title, children }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Icon className="size-4" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">{children}</CardContent>
    </Card>
  );
}

/** The mechanic's pre-checklist review: confirm the vehicle, then everything
 * that should inform the inspection before a single item is checked off —
 * current readings, unresolved defects (from both the legacy Postgres
 * defect table and this new backend's own), live restrictions/OOS state,
 * scheduled/overdue maintenance, and recent inspection history from both
 * the driver and mechanic systems, kept visibly distinct. */
function VehicleReviewStep({ vehicle, onBack, onContinue }) {
  const { data: pgDefects = [] } = useVehicleOpenDefects(vehicle.id);
  const { data: mongoDefects = [] } = useMongoDefects(vehicle.id);
  const { data: vehicleStatus } = useVehicleStatus(vehicle.id);
  const { data: driverHistory = [] } = useVehicleInspectionHistory(vehicle.id);
  const { data: mechanicHistory = [] } = useMechanicInspectionHistory(vehicle.id);

  const driverInspections = driverHistory.filter((i) => i.category === "pre_trip" || i.category === "post_trip").slice(0, 5);
  const { scheduled, overdue } = getMaintenanceConcerns(vehicle);
  const activeRestrictions = (vehicleStatus?.restrictions || []).filter((r) => r.active);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle className="text-base">Unit {vehicle.unit_number}</CardTitle>
          <StatusBadge status={vehicle.status} />
        </CardHeader>
        <CardContent className="space-y-1 text-sm">
          <p className="text-muted-foreground">{[vehicle.year, vehicle.make, vehicle.model].filter(Boolean).join(" ")}</p>
          {vehicle.vin && <p className="font-mono text-xs text-muted-foreground">VIN {vehicle.vin}</p>}
        </CardContent>
      </Card>

      <Section icon={GaugeIcon} title="Current Readings">
        <p>Mileage: {vehicle.current_odometer != null ? `${vehicle.current_odometer.toLocaleString()} mi` : "Not recorded"}</p>
        <p>Engine hours: {vehicle.current_engine_hours != null ? `${vehicle.current_engine_hours} hrs` : "Not recorded"}</p>
      </Section>

      <Section icon={ShieldAlertIcon} title="Unresolved Defects">
        {pgDefects.length === 0 && mongoDefects.length === 0 ? (
          <p className="text-muted-foreground">No open defects on file.</p>
        ) : (
          <>
            {pgDefects.map((d) => (
              <div key={d.id} className="flex items-center justify-between gap-2">
                <span>{d.description}</span>
                <SeverityBadge severity={d.severity} />
              </div>
            ))}
            {mongoDefects.map((d) => (
              <div key={d.id} className="flex items-center justify-between gap-2">
                <span>
                  {d.description} <span className="text-xs text-muted-foreground">(mechanic-reported)</span>
                </span>
                <SeverityBadge severity={d.severity} />
              </div>
            ))}
          </>
        )}
      </Section>

      <Section icon={ShieldAlertIcon} title="Restrictions & Out-of-Service Conditions">
        <p>
          Mechanic readiness:{" "}
          <span className="font-medium text-foreground">{MECHANIC_READINESS_LABELS[vehicleStatus?.mechanicReadinessStatus ?? "not_inspected"]}</span>
        </p>
        {vehicleStatus?.outOfServiceReason && <p className="text-destructive">Out of service: {vehicleStatus.outOfServiceReason}</p>}
        {activeRestrictions.length === 0 ? (
          <p className="text-muted-foreground">No active restrictions.</p>
        ) : (
          activeRestrictions.map((r) => (
            <div key={r._id ?? r.description} className="flex items-center justify-between gap-2">
              <span>{r.description}</span>
              <SeverityBadge severity={r.severity} />
            </div>
          ))
        )}
      </Section>

      <Section icon={CalendarIcon} title="Scheduled & Overdue Maintenance">
        {overdue.length === 0 && scheduled.length === 0 ? (
          <p className="text-muted-foreground">Nothing scheduled.</p>
        ) : (
          <>
            {overdue.map((m) => (
              <p key={m.label} className="text-destructive">
                Overdue — {m.label}: {m.detail}
              </p>
            ))}
            {scheduled.map((m) => (
              <p key={m.label} className="text-muted-foreground">
                {m.label}: {m.detail}
              </p>
            ))}
          </>
        )}
      </Section>

      <Section icon={ClockIcon} title="Recent Driver Inspections">
        {driverInspections.length === 0 ? (
          <p className="text-muted-foreground">None recorded.</p>
        ) : (
          driverInspections.map((i) => (
            <div key={i.id} className="flex items-center justify-between gap-2">
              <span>
                {i.category.replace("_", "-")} — {new Date(i.submitted_at ?? i.started_at).toLocaleDateString()}
              </span>
              <StatusBadge status={i.status} />
            </div>
          ))
        )}
      </Section>

      <Section icon={WrenchIcon} title="Recent Mechanic Inspections">
        {mechanicHistory.length === 0 ? (
          <p className="text-muted-foreground">None recorded.</p>
        ) : (
          mechanicHistory.slice(0, 5).map((i) => (
            <div key={i.id} className="flex items-center justify-between gap-2">
              <span>{new Date(i.completedAt ?? i.startedAt).toLocaleDateString()}</span>
              <span className="font-medium text-foreground">{MECHANIC_READINESS_LABELS[i.mechanicReadinessStatus] ?? i.status}</span>
            </div>
          ))
        )}
      </Section>

      <WizardFooter onBack={onBack} onContinue={onContinue} continueLabel="Begin checklist" />
    </div>
  );
}

export { VehicleReviewStep };
