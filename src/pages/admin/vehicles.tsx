import { TruckIcon } from "lucide-react";
import { DataTable } from "@/components/domain/data-table";
import { StatusBadge } from "@/components/domain/status-badge";
import { PageContainer } from "@/components/layout/page-container";
import { Button } from "@/components/ui/button";
import type { VehicleStatus } from "@/types/domain";

interface VehicleRow {
  unit: string;
  makeModel: string;
  vin: string;
  status: VehicleStatus;
  odometer: number;
}

const ROWS: VehicleRow[] = [
  { unit: "202", makeModel: "2019 Freightliner M2 106", vin: "1FVACWDT8KHKR1029", status: "active", odometer: 102340 },
  { unit: "203", makeModel: "2019 Freightliner M2 106", vin: "1FVACWDT2KHKR1031", status: "out_of_service", odometer: 93110 },
  { unit: "207", makeModel: "2020 Peterbilt 520", vin: "2NP2LJ0X8LM123456", status: "active", odometer: 64211 },
  { unit: "209", makeModel: "2020 Peterbilt 520", vin: "2NP2LJ0X0LM123458", status: "active", odometer: 71042 },
  { unit: "214", makeModel: "2021 Freightliner M2 106", vin: "1FVACWDT5MHKR2044", status: "in_shop", odometer: 58213 },
];

function AdminVehiclesPage() {
  return (
    <PageContainer
      title="Vehicles"
      description="Your fleet — every sweeper and support vehicle"
      actions={
        <Button disabled>
          <TruckIcon />
          Add Vehicle
        </Button>
      }
    >
      <DataTable
        data={ROWS}
        getRowId={(row) => row.unit}
        getSearchValue={(row) => `${row.unit} ${row.makeModel} ${row.vin}`}
        searchPlaceholder="Search by unit, model, or VIN…"
        emptyTitle="No vehicles yet"
        columns={[
          { key: "unit", header: "Unit", render: (row) => `Unit ${row.unit}` },
          { key: "makeModel", header: "Make / Model", render: (row) => row.makeModel },
          { key: "vin", header: "VIN", render: (row) => <span className="font-mono text-xs">{row.vin}</span> },
          { key: "odometer", header: "Odometer", render: (row) => `${row.odometer.toLocaleString()} mi` },
          { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
        ]}
      />
    </PageContainer>
  );
}

export { AdminVehiclesPage };
