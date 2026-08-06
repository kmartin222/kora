import { DataTable } from "@/components/domain/data-table";
import { StatusBadge } from "@/components/domain/status-badge";
import { PageContainer } from "@/components/layout/page-container";
import type { InspectionStatus, InspectionType } from "@/types/domain";

interface HistoryRow {
  id: string;
  date: string;
  type: InspectionType;
  vehicle: string;
  status: InspectionStatus;
}

const ROWS: HistoryRow[] = [
  { id: "1", date: "Today, 5:52 AM", type: "pre_trip", vehicle: "Unit 214", status: "submitted" },
  { id: "2", date: "Yesterday, 4:52 PM", type: "post_trip", vehicle: "Unit 214", status: "flagged" },
  { id: "3", date: "Yesterday, 5:58 AM", type: "pre_trip", vehicle: "Unit 214", status: "submitted" },
  { id: "4", date: "Monday, 4:47 PM", type: "post_trip", vehicle: "Unit 209", status: "reviewed" },
  { id: "5", date: "Monday, 5:55 AM", type: "pre_trip", vehicle: "Unit 209", status: "submitted" },
];

function DriverHistoryPage() {
  return (
    <PageContainer title="Inspection History" description="Your submitted pre-trip and post-trip inspections">
      <DataTable
        data={ROWS}
        getRowId={(row) => row.id}
        getSearchValue={(row) => `${row.vehicle} ${row.type}`}
        searchPlaceholder="Search by vehicle…"
        emptyTitle="No inspections yet"
        emptyDescription="Submitted pre-trip and post-trip inspections will show up here."
        columns={[
          { key: "date", header: "Date", render: (row) => row.date },
          {
            key: "type",
            header: "Type",
            render: (row) => (row.type === "pre_trip" ? "Pre-Trip" : "Post-Trip"),
          },
          { key: "vehicle", header: "Vehicle", render: (row) => row.vehicle },
          { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
        ]}
      />
    </PageContainer>
  );
}

export { DriverHistoryPage };
