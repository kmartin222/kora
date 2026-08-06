import { MailIcon, RotateCcwIcon, SearchIcon, UserPlusIcon, XIcon } from "lucide-react";
import * as React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/app/providers/auth-provider";
import { EmployeeCard } from "@/components/domain/employee-card";
import { EmptyState } from "@/components/domain/empty-state";
import { CardListSkeleton } from "@/components/domain/loading-skeleton";
import { ErrorMessage } from "@/components/domain/error-message";
import { PageContainer } from "@/components/layout/page-container";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  useCompanyLocations,
  useCompanyMembers,
  useCompanyRoles,
  usePendingInvitations,
  useResetInvitation,
  useRevokeInvitation,
} from "@/features/users/hooks/use-employees";
import { ROLE_LABELS } from "@/types/domain";

function AdminUsersPage() {
  const { companyId } = useAuth();
  const navigate = useNavigate();
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [roleFilter, setRoleFilter] = React.useState("all");
  const [locationFilter, setLocationFilter] = React.useState("all");

  const { data: roles = [] } = useCompanyRoles();
  const { data: locations = [] } = useCompanyLocations(companyId);
  const {
    data: members,
    isLoading,
    isError,
    refetch,
  } = useCompanyMembers(companyId, {
    search: search || undefined,
    status: statusFilter === "all" ? undefined : (statusFilter as never),
    roleCode: roleFilter === "all" ? undefined : (roleFilter as never),
    locationId: locationFilter === "all" ? undefined : locationFilter,
  });
  const { data: invitations = [] } = usePendingInvitations(companyId);
  const resetInvitation = useResetInvitation(companyId);
  const revokeInvitation = useRevokeInvitation(companyId);

  return (
    <PageContainer
      title="Team"
      description="Everyone with access to your company's FleetGuard account"
      actions={
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link to="/admin/users/create">Create Employee</Link>
          </Button>
          <Button asChild>
            <Link to="/admin/users/invite">
              <UserPlusIcon />
              Invite Employee
            </Link>
          </Button>
        </div>
      }
    >
      {invitations.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-foreground">Outstanding invitations</h2>
          <div className="space-y-2">
            {invitations.map((inv) => (
              <div key={inv.id} className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-3">
                <div className="flex items-center gap-2 text-sm">
                  <MailIcon className="size-4 text-muted-foreground" />
                  <span className="font-medium text-foreground">{inv.email}</span>
                  <Badge variant="secondary">Invited</Badge>
                  <span className="text-xs text-muted-foreground">Expires {new Date(inv.expires_at).toLocaleDateString()}</span>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => resetInvitation.mutate(inv.id)}>
                    <RotateCcwIcon />
                    Reset invitation
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => revokeInvitation.mutate(inv.id)} aria-label="Revoke invitation">
                    <XIcon />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-xs">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email…"
            className="pl-9"
            aria-label="Search employees"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="sm:w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="pending_approval">Pending approval</SelectItem>
            <SelectItem value="suspended">Suspended</SelectItem>
            <SelectItem value="terminated">Terminated</SelectItem>
          </SelectContent>
        </Select>
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="sm:w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All roles</SelectItem>
            {roles
              .filter((r) => r.code !== "super_admin")
              .map((r) => (
                <SelectItem key={r.id} value={r.code}>
                  {ROLE_LABELS[r.code]}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
        <Select value={locationFilter} onValueChange={setLocationFilter}>
          <SelectTrigger className="sm:w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All locations</SelectItem>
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
      ) : !members || members.length === 0 ? (
        <EmptyState title="No employees match" description="Try a different search or filter." />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {members.map((m) => (
            <EmployeeCard
              key={m.id}
              fullName={m.user_profiles ? `${m.user_profiles.first_name} ${m.user_profiles.last_name}` : "—"}
              role={m.user_roles?.code ?? "driver"}
              status={m.status}
              email={m.user_profiles?.email ?? ""}
              phone={m.user_profiles?.phone}
              onClick={() => navigate(`/admin/users/${m.id}`)}
            />
          ))}
        </div>
      )}
    </PageContainer>
  );
}

export { AdminUsersPage };
