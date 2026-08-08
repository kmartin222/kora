import { ShieldAlertIcon, TriangleAlertIcon, TruckIcon, WrenchIcon } from "lucide-react";
import { DashboardMetricCard } from "@/components/domain/dashboard-metric-card";
import { VehicleCard } from "@/components/domain/vehicle-card";
import { PageContainer } from "@/components/layout/page-container";

const FLEET = [
  { unitNumber: "214", makeModel: "2021 Freightliner M2 106", status: "being_repaired" as const, odometer: 58213, openDefectCount: 1 },
  { unitNumber: "209", makeModel: "2020 Peterbilt 520", status: "available" as const, odometer: 71042 },
  { unitNumber: "203", makeModel: "2019 Freightliner M2 106", status: "out_of_service" as const, odometer: 93110, openDefectCount: 2 },
];

function SupervisorDashboardPage() {
  return (
    <PageContainer title="Fleet Overview" description="Sample Street Sweeping Co. — 14 vehicles">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <DashboardMetricCard label="Active Vehicles" value={11} icon={TruckIcon} tone="success" />
        <DashboardMetricCard label="In Shop" value={2} icon={WrenchIcon} tone="warning" />
        <DashboardMetricCard label="Open Breakdowns" value={1} icon={TriangleAlertIcon} tone="destructive" />
        <DashboardMetricCard label="Pending Damage Reviews" value={3} icon={ShieldAlertIcon} tone="warning" />
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">Vehicles needing attention</h2>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {FLEET.map((v) => (
            <VehicleCard key={v.unitNumber} {...v} />
          ))}
        </div>
      </div>
    </PageContainer>
  );
}

export { SupervisorDashboardPage };
