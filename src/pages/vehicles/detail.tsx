import { CalendarIcon, PencilIcon, ShieldAlertIcon, UserIcon, WrenchIcon } from "lucide-react";
import * as React from "react";
import { useParams } from "react-router-dom";
import { useAuth } from "@/app/providers/auth-provider";
import { ErrorMessage } from "@/components/domain/error-message";
import { CardListSkeleton } from "@/components/domain/loading-skeleton";
import { StatusBadge } from "@/components/domain/status-badge";
import { PageContainer } from "@/components/layout/page-container";
import { WarningBanner } from "@/components/layout/warning-banner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCompanyLocations } from "@/features/users/hooks/use-employees";
import { toVehicleInput } from "@/features/vehicles/api/vehicles";
import { ReleaseStatusCards } from "@/features/mechanic-inspection/components/release-status-cards";
import { VehicleTimelineTab } from "@/features/mechanic-inspection/components/vehicle-timeline-tab";
import {
  AssignmentHistoryTab,
  DamageHistoryTab,
  MaintenanceHistoryTab,
  StatusHistoryTab,
  TripHistoryTab,
} from "@/features/vehicles/components/vehicle-history-tabs";
import { VehiclePhotoUpload } from "@/features/vehicles/components/vehicle-photo-upload";
import { VehicleForm } from "@/features/vehicles/components/vehicle-form";
import { VehicleQrCard } from "@/features/vehicles/components/vehicle-qr-card";
import { VehicleStatusControls } from "@/features/vehicles/components/vehicle-status-controls";
import {
  useCurrentAssignment,
  useMechanicCandidates,
  useUpdateVehicle,
  useVehicleDetail,
  useVehicleOpenDefects,
} from "@/features/vehicles/hooks/use-vehicles";
import { displayName } from "@/lib/format";
import { FUEL_TYPE_LABELS, SWEEPER_TYPE_LABELS, VEHICLE_TYPE_LABELS } from "@/types/domain";

function VehicleDetailPage() {
  const { vehicleId } = useParams<{ vehicleId: string }>();
  const { companyId, role } = useAuth();
  const [isEditing, setIsEditing] = React.useState(false);
  const { data: vehicle, isLoading, isError, refetch } = useVehicleDetail(vehicleId);
  const { data: assignment } = useCurrentAssignment(vehicleId);
  const { data: openDefects = [] } = useVehicleOpenDefects(vehicleId);
  const { data: locations = [] } = useCompanyLocations(companyId);
  const { data: mechanics = [] } = useMechanicCandidates(companyId);
  const updateVehicle = useUpdateVehicle(companyId, vehicleId);

  const canEditDetails = role === "mechanic" || role === "supervisor" || role === "company_admin";
  const canManageQr = role === "supervisor" || role === "company_admin";

  if (isLoading) {
    return (
      <PageContainer title="Vehicle">
        <CardListSkeleton />
      </PageContainer>
    );
  }

  if (isError || !vehicle || !vehicleId || !companyId) {
    return (
      <PageContainer title="Vehicle">
        <ErrorMessage title="Couldn't load this vehicle" onRetry={() => void refetch()} />
      </PageContainer>
    );
  }

  const criticalDefects = openDefects.filter((d) => d.severity === "critical");

  return (
    <PageContainer
      title={`Unit ${vehicle.unit_number}`}
      description={[vehicle.year, vehicle.make, vehicle.model].filter(Boolean).join(" ") || VEHICLE_TYPE_LABELS[vehicle.vehicle_type]}
      actions={
        canEditDetails ? (
          <Button variant="outline" size="sm" onClick={() => setIsEditing((v) => !v)}>
            <PencilIcon />
            {isEditing ? "Cancel edit" : "Edit details"}
          </Button>
        ) : undefined
      }
    >
      {criticalDefects.length > 0 && (
        <WarningBanner
          variant="critical"
          title="Unresolved critical safety defect"
          description={criticalDefects.map((d) => d.description).join(" · ")}
        />
      )}

      <Card>
        <CardHeader className="flex-row items-start gap-4">
          <VehiclePhotoUpload
            companyId={companyId}
            vehicleId={vehicleId}
            photoUrl={vehicle.photo_url}
            canEdit={canEditDetails}
            onUploaded={() => void refetch()}
          />
          <div className="flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={vehicle.status} />
              {vehicle.vin && <span className="font-mono text-xs text-muted-foreground">VIN {vehicle.vin}</span>}
              {vehicle.license_plate && (
                <span className="text-xs text-muted-foreground">
                  Plate {vehicle.license_plate} {vehicle.plate_state}
                </span>
              )}
            </div>
            <div className="grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <UserIcon className="size-4" />
                {assignment?.driver?.user_profiles ? displayName(assignment.driver.user_profiles) : "No driver connected"}
              </span>
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <WrenchIcon className="size-4" />
                {vehicle.assigned_mechanic?.user_profiles
                  ? `Mechanic: ${displayName(vehicle.assigned_mechanic.user_profiles)}`
                  : "No mechanic assigned"}
              </span>
              <span className="text-muted-foreground">Yard: {vehicle.company_locations?.name ?? "Unassigned"}</span>
              <span className="text-muted-foreground">
                {vehicle.current_odometer != null ? `${vehicle.current_odometer.toLocaleString()} mi` : "No odometer reading"}
                {vehicle.current_engine_hours != null ? ` · ${vehicle.current_engine_hours} engine hrs` : ""}
              </span>
              {vehicle.sweeper_type && <span className="text-muted-foreground">{SWEEPER_TYPE_LABELS[vehicle.sweeper_type]}</span>}
              {vehicle.fuel_type && <span className="text-muted-foreground">{FUEL_TYPE_LABELS[vehicle.fuel_type]}</span>}
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-1 pt-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <CalendarIcon className="size-3.5" />
                Registration: {vehicle.registration_expiration ?? "—"}
              </span>
              <span className="inline-flex items-center gap-1">
                <CalendarIcon className="size-3.5" />
                Insurance: {vehicle.insurance_expiration ?? "—"}
              </span>
              <span className="inline-flex items-center gap-1">
                <ShieldAlertIcon className="size-3.5" />
                Last inspection: {vehicle.last_inspection_date ?? "—"}
              </span>
              <span className="inline-flex items-center gap-1">
                <WrenchIcon className="size-3.5" />
                Last service: {vehicle.last_service_date ?? "—"}
              </span>
            </div>
            {(vehicle.next_service_date || vehicle.next_service_mileage || vehicle.next_service_engine_hours) && (
              <p className="text-xs text-muted-foreground">
                Next service due:{" "}
                {[
                  vehicle.next_service_date,
                  vehicle.next_service_mileage != null ? `${vehicle.next_service_mileage.toLocaleString()} mi` : null,
                  vehicle.next_service_engine_hours != null ? `${vehicle.next_service_engine_hours} hrs` : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            )}
            {vehicle.notes && <p className="pt-1 text-sm text-muted-foreground">{vehicle.notes}</p>}
          </div>
        </CardHeader>
      </Card>

      {isEditing && (
        <VehicleForm
          submitLabel="Save changes"
          locations={locations}
          mechanics={mechanics}
          defaultValues={{
            unit_number: vehicle.unit_number,
            vin: vehicle.vin ?? "",
            license_plate: vehicle.license_plate ?? "",
            plate_state: vehicle.plate_state ?? "",
            make: vehicle.make ?? "",
            model: vehicle.model ?? "",
            year: vehicle.year != null ? String(vehicle.year) : "",
            vehicle_type: vehicle.vehicle_type,
            sweeper_type: vehicle.sweeper_type ?? undefined,
            fuel_type: vehicle.fuel_type ?? undefined,
            home_location_id: vehicle.home_location_id ?? "",
            assigned_mechanic_membership_id: vehicle.assigned_mechanic_membership_id ?? "",
            current_odometer: vehicle.current_odometer != null ? String(vehicle.current_odometer) : "",
            current_engine_hours: vehicle.current_engine_hours != null ? String(vehicle.current_engine_hours) : "",
            in_service_date: vehicle.in_service_date ?? "",
            registration_expiration: vehicle.registration_expiration ?? "",
            insurance_expiration: vehicle.insurance_expiration ?? "",
            next_service_mileage: vehicle.next_service_mileage != null ? String(vehicle.next_service_mileage) : "",
            next_service_engine_hours:
              vehicle.next_service_engine_hours != null ? String(vehicle.next_service_engine_hours) : "",
            next_service_date: vehicle.next_service_date ?? "",
            notes: vehicle.notes ?? "",
          }}
          onSubmit={async (values) => {
            await updateVehicle.mutateAsync(toVehicleInput(values));
            setIsEditing(false);
          }}
        />
      )}

      <ReleaseStatusCards vehicleId={vehicleId} />

      <div className="grid gap-4 lg:grid-cols-2">
        <VehicleStatusControls companyId={companyId} vehicleId={vehicleId} currentStatus={vehicle.status} />
        <VehicleQrCard vehicleId={vehicleId} unitNumber={vehicle.unit_number} canManage={canManageQr} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">History</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="status">
            <TabsList className="flex-wrap">
              <TabsTrigger value="status">Status Timeline</TabsTrigger>
              <TabsTrigger value="inspections">Inspections</TabsTrigger>
              <TabsTrigger value="maintenance">Maintenance</TabsTrigger>
              <TabsTrigger value="damage">Damage</TabsTrigger>
              <TabsTrigger value="trips">Trips</TabsTrigger>
              <TabsTrigger value="employees">Assigned Employees</TabsTrigger>
            </TabsList>
            <TabsContent value="status">
              <StatusHistoryTab vehicleId={vehicleId} />
            </TabsContent>
            <TabsContent value="inspections">
              <VehicleTimelineTab vehicleId={vehicleId} />
            </TabsContent>
            <TabsContent value="maintenance">
              <MaintenanceHistoryTab vehicleId={vehicleId} />
            </TabsContent>
            <TabsContent value="damage">
              <DamageHistoryTab vehicleId={vehicleId} />
            </TabsContent>
            <TabsContent value="trips">
              <TripHistoryTab vehicleId={vehicleId} />
            </TabsContent>
            <TabsContent value="employees">
              <AssignmentHistoryTab vehicleId={vehicleId} />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </PageContainer>
  );
}

export { VehicleDetailPage };
