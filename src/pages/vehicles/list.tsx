import { SearchIcon, TruckIcon } from "lucide-react";
import * as React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/app/providers/auth-provider";
import { EmptyState } from "@/components/domain/empty-state";
import { ErrorMessage } from "@/components/domain/error-message";
import { CardListSkeleton } from "@/components/domain/loading-skeleton";
import { VehicleCard } from "@/components/domain/vehicle-card";
import { PageContainer } from "@/components/layout/page-container";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCompanyLocations } from "@/features/users/hooks/use-employees";
import { useOpenDefectCounts, useVehicles } from "@/features/vehicles/hooks/use-vehicles";
import { VEHICLE_STATUS_LABELS, VEHICLE_STATUSES, VEHICLE_TYPE_LABELS, VEHICLE_TYPES } from "@/types/domain";

function VehicleListPage() {
  const { companyId, role } = useAuth();
  const navigate = useNavigate();
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [typeFilter, setTypeFilter] = React.useState("all");
  const [locationFilter, setLocationFilter] = React.useState("all");

  const { data: locations = [] } = useCompanyLocations(companyId);
  const { data: defectCounts } = useOpenDefectCounts(companyId);
  const {
    data: vehicles,
    isLoading,
    isError,
    refetch,
  } = useVehicles(companyId, {
    search: search || undefined,
    status: statusFilter === "all" ? undefined : (statusFilter as never),
    vehicleType: typeFilter === "all" ? undefined : (typeFilter as never),
    locationId: locationFilter === "all" ? undefined : locationFilter,
  });

  const canCreate = role === "supervisor" || role === "company_admin";

  return (
    <PageContainer
      title="Vehicles"
      description="Your fleet — every sweeper and support vehicle"
      actions={
        canCreate ? (
          <Button asChild>
            <Link to="/vehicles/new">
              <TruckIcon />
              Add Vehicle
            </Link>
          </Button>
        ) : undefined
      }
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-xs">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by unit, VIN, or plate…"
            className="pl-9"
            aria-label="Search vehicles"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="sm:w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {VEHICLE_STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {VEHICLE_STATUS_LABELS[s]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="sm:w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            {VEHICLE_TYPES.map((t) => (
              <SelectItem key={t} value={t}>
                {VEHICLE_TYPE_LABELS[t]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={locationFilter} onValueChange={setLocationFilter}>
          <SelectTrigger className="sm:w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All yards</SelectItem>
            {locations.map((loc) => (
              <SelectItem key={loc.id} value={loc.id}>
                {loc.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <CardListSkeleton count={4} />
      ) : isError ? (
        <ErrorMessage onRetry={() => void refetch()} />
      ) : !vehicles || vehicles.length === 0 ? (
        <EmptyState title="No vehicles match" description="Try a different search or filter." />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {vehicles.map((v) => (
            <VehicleCard
              key={v.id}
              unitNumber={v.unit_number}
              makeModel={[v.year, v.make, v.model].filter(Boolean).join(" ") || undefined}
              status={v.status}
              odometer={v.current_odometer}
              openDefectCount={defectCounts?.[v.id] ?? 0}
              onClick={() => navigate(`/vehicles/${v.id}`)}
            />
          ))}
        </div>
      )}
    </PageContainer>
  );
}

export { VehicleListPage };
