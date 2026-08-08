import { DataTable } from "@/components/domain/data-table";
import { StatusBadge } from "@/components/domain/status-badge";
import { PageContainer } from "@/components/layout/page-container";
import { WarningBanner } from "@/components/layout/warning-banner";
import type { DamageReviewDecision } from "@/types/domain";

interface DamageRow {
  id: string;
  vehicle: string;
  source: string;
  reportedBy: string;
  date: string;
  decision: DamageReviewDecision;
}

const ROWS: DamageRow[] = [
  { id: "DR-88", vehicle: "Unit 203", source: "Post-trip inspection", reportedBy: "Aisha Torres", date: "Today", decision: "pending" },
  { id: "DR-87", vehicle: "Unit 214", source: "Breakdown report", reportedBy: "Marcus Webb", date: "Yesterday", decision: "pending" },
  { id: "DR-84", vehicle: "Unit 209", source: "Pre-trip inspection", reportedBy: "Aisha Torres", date: "3 days ago", decision: "confirmed" },
];

function SupervisorDamageReviewsPage() {
  return (
    <PageContainer title="Damage Reviews" description="Every claim needs a human decision before it's final">
      <WarningBanner
        variant="info"
        title="Photos, GPS, and timestamps are evidence — not verdicts"
        description="Review the original photo and context for every report below before confirming or disputing it. Every decision here is recorded in the audit log."
      />
      <DataTable
        data={ROWS}
        getRowId={(row) => row.id}
        getSearchValue={(row) => `${row.vehicle} ${row.source} ${row.reportedBy}`}
        searchPlaceholder="Search damage reports…"
        emptyTitle="No damage reports"
        columns={[
          { key: "id", header: "Report", render: (row) => row.id },
          { key: "vehicle", header: "Vehicle", render: (row) => row.vehicle },
          { key: "source", header: "Source", render: (row) => row.source },
          { key: "reportedBy", header: "Reported By", render: (row) => row.reportedBy },
          { key: "date", header: "Date", render: (row) => row.date },
          { key: "decision", header: "Decision", render: (row) => <StatusBadge status={row.decision} /> },
        ]}
      />
    </PageContainer>
  );
}

export { SupervisorDamageReviewsPage };
