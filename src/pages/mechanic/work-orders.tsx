import { DataTable } from "@/components/domain/data-table";
import { StatusBadge } from "@/components/domain/status-badge";
import { PageContainer } from "@/components/layout/page-container";
import type { WorkOrderStatus } from "@/types/domain";

interface WorkOrderRow {
  id: string;
  vehicle: string;
  summary: string;
  status: WorkOrderStatus;
  opened: string;
}

const ROWS: WorkOrderRow[] = [
  { id: "WO-1042", vehicle: "Unit 214", summary: "Hydraulic leak — broom arm", status: "assigned", opened: "Today" },
  { id: "WO-1039", vehicle: "Unit 207", summary: "Brake pad replacement", status: "in_progress", opened: "Today" },
  { id: "WO-1035", vehicle: "Unit 209", summary: "Scheduled 5,000-mile service", status: "open", opened: "Yesterday" },
  { id: "WO-1028", vehicle: "Unit 211", summary: "Broom motor replacement", status: "on_hold", opened: "3 days ago" },
  { id: "WO-1019", vehicle: "Unit 202", summary: "Annual DOT inspection", status: "completed", opened: "1 week ago" },
];

function MechanicWorkOrdersPage() {
  return (
    <PageContainer title="Work Orders" description="Repairs and scheduled maintenance assigned to you">
      <DataTable
        data={ROWS}
        getRowId={(row) => row.id}
        getSearchValue={(row) => `${row.id} ${row.vehicle} ${row.summary}`}
        searchPlaceholder="Search work orders…"
        emptyTitle="No work orders assigned"
        columns={[
          { key: "id", header: "Work Order", render: (row) => row.id },
          { key: "vehicle", header: "Vehicle", render: (row) => row.vehicle },
          { key: "summary", header: "Summary", render: (row) => row.summary },
          { key: "opened", header: "Opened", render: (row) => row.opened },
          { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
        ]}
      />
    </PageContainer>
  );
}

export { MechanicWorkOrdersPage };
