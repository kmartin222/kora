import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/app/providers/auth-provider";
import { DataTable } from "@/components/domain/data-table";
import { ErrorMessage } from "@/components/domain/error-message";
import { TableSkeleton } from "@/components/domain/loading-skeleton";
import { PageContainer } from "@/components/layout/page-container";
import { Badge } from "@/components/ui/badge";
import { fetchCompanyAuditLog } from "@/features/users/api/company-audit-log";
import { queryKeys } from "@/lib/query/query-client";

function AdminAuditLogPage() {
  const { companyId } = useAuth();
  const {
    data: entries,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: queryKeys.auditLog(companyId ?? ""),
    queryFn: () => fetchCompanyAuditLog(companyId as string),
    enabled: !!companyId,
  });

  return (
    <PageContainer title="Audit Log" description="An immutable record of every sensitive action in your account">
      {isLoading ? (
        <TableSkeleton />
      ) : isError ? (
        <ErrorMessage onRetry={() => void refetch()} />
      ) : (
        <DataTable
          data={entries ?? []}
          getRowId={(row) => row.id}
          getSearchValue={(row) => `${row.entity_type} ${row.action} ${row.user_profiles?.first_name ?? ""} ${row.user_profiles?.last_name ?? ""}`}
          searchPlaceholder="Search the audit log…"
          emptyTitle="No activity recorded yet"
          columns={[
            {
              key: "created_at",
              header: "When",
              render: (row) => new Date(row.created_at).toLocaleString(),
            },
            {
              key: "actor",
              header: "Who",
              render: (row) => (row.user_profiles ? `${row.user_profiles.first_name} ${row.user_profiles.last_name}` : "System"),
            },
            { key: "action", header: "Action", render: (row) => <Badge variant="outline">{row.action}</Badge> },
            {
              key: "entity_type",
              header: "Record type",
              render: (row) => row.entity_type.replace(/_/g, " "),
            },
            {
              key: "entity_id",
              header: "Record",
              render: (row) => <span className="font-mono text-xs">{row.entity_id?.slice(0, 8) ?? "—"}</span>,
            },
          ]}
        />
      )}
    </PageContainer>
  );
}

export { AdminAuditLogPage };
