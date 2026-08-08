import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "@/app/providers/auth-provider";
import { PageContainer } from "@/components/layout/page-container";
import { useCompanyLocations } from "@/features/users/hooks/use-employees";
import { VehicleForm } from "@/features/vehicles/components/vehicle-form";
import { toVehicleInput } from "@/features/vehicles/api/vehicles";
import { useCreateVehicle, useMechanicCandidates } from "@/features/vehicles/hooks/use-vehicles";
import type { VehicleFormValues } from "@/features/vehicles/schemas";

function VehicleCreatePage() {
  const { companyId, role } = useAuth();
  const navigate = useNavigate();
  const { data: locations = [] } = useCompanyLocations(companyId);
  const { data: mechanics = [] } = useMechanicCandidates(companyId);
  const createVehicle = useCreateVehicle(companyId);

  // RLS also enforces this (vehicles_insert requires supervisor/company_admin)
  // — this redirect just keeps a dispatcher/mechanic who lands on the URL
  // from seeing a form that would fail on submit.
  if (role !== "supervisor" && role !== "company_admin") {
    return <Navigate to="/vehicles" replace />;
  }

  async function handleSubmit(values: VehicleFormValues) {
    const vehicle = await createVehicle.mutateAsync(toVehicleInput(values));
    navigate(`/vehicles/${vehicle.id}`, { replace: true });
  }

  return (
    <PageContainer title="Add Vehicle" description="Add a new vehicle to your fleet — a QR sticker is generated automatically.">
      <VehicleForm defaultValues={{}} onSubmit={handleSubmit} submitLabel="Add vehicle" locations={locations} mechanics={mechanics} />
    </PageContainer>
  );
}

export { VehicleCreatePage };
