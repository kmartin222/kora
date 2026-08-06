import { useParams } from "react-router-dom";
import { useAuth } from "@/app/providers/auth-provider";
import { ActivityTimeline } from "@/components/domain/activity-timeline";
import { CardListSkeleton } from "@/components/domain/loading-skeleton";
import { ErrorMessage } from "@/components/domain/error-message";
import { StatusBadge } from "@/components/domain/status-badge";
import { PageContainer } from "@/components/layout/page-container";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AvatarUpload } from "@/features/users/components/avatar-upload";
import { DriverDetailsEditable } from "@/features/users/components/driver-details-section";
import { EmergencyContactSection } from "@/features/users/components/emergency-contact-section";
import { GeneralInfoSection } from "@/features/users/components/general-info-section";
import { MechanicCertificationsCard } from "@/features/users/components/mechanic-certifications-card";
import { MechanicDetailsEditable } from "@/features/users/components/mechanic-details-section";
import {
  AssignRoleDialog,
  ApproveButton,
  ChangeLocationDialog,
  ReactivateButton,
  RejectButton,
  SuspendButton,
  TerminateButton,
} from "@/features/users/components/membership-actions";
import { RepairCategoriesCard } from "@/features/users/components/repair-categories-card";
import {
  useEmployeeProfileBundle,
  useMembershipActivity,
  useMembershipDetail,
  useSupervisorCandidates,
} from "@/features/users/hooks/use-employees";
import { ROLE_LABELS } from "@/types/domain";

function EmployeeDetailPage() {
  const { membershipId } = useParams<{ membershipId: string }>();
  const { companyId } = useAuth();
  const { data: membership, isLoading, isError, refetch } = useMembershipDetail(membershipId);
  const { data: bundle, isLoading: bundleLoading } = useEmployeeProfileBundle(membershipId);
  const { data: activity = [] } = useMembershipActivity(membershipId);
  const { data: supervisors = [] } = useSupervisorCandidates(companyId);

  if (isLoading) {
    return (
      <PageContainer title="Employee">
        <CardListSkeleton />
      </PageContainer>
    );
  }

  if (isError || !membership || !membership.user_profiles || !membership.user_roles || !companyId || !membershipId) {
    return (
      <PageContainer title="Employee">
        <ErrorMessage title="Couldn't load this employee" onRetry={() => void refetch()} />
      </PageContainer>
    );
  }

  const profile = membership.user_profiles;
  const role = membership.user_roles.code;

  return (
    <PageContainer title={`${profile.first_name} ${profile.last_name}`} description={ROLE_LABELS[role]}>
      <Card>
        <CardHeader className="flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <AvatarUpload profile={profile} onUploaded={() => void refetch()} />
            <div className="space-y-1">
              <p className="text-lg font-semibold text-foreground">
                {profile.first_name} {profile.last_name}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={membership.status} />
                <span className="text-sm text-muted-foreground">{profile.email}</span>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {membership.status === "pending_approval" && (
              <>
                <ApproveButton companyId={companyId} membershipId={membership.id} />
                <RejectButton companyId={companyId} membershipId={membership.id} />
              </>
            )}
            {membership.status === "active" && (
              <>
                <AssignRoleDialog companyId={companyId} membershipId={membership.id} currentRoleId={membership.role_id} />
                <ChangeLocationDialog
                  companyId={companyId}
                  membershipId={membership.id}
                  currentLocationId={membership.primary_location_id}
                />
                <SuspendButton companyId={companyId} membershipId={membership.id} />
                <TerminateButton companyId={companyId} membershipId={membership.id} />
              </>
            )}
            {membership.status === "suspended" && (
              <>
                <ReactivateButton companyId={companyId} membershipId={membership.id} />
                <TerminateButton companyId={companyId} membershipId={membership.id} />
              </>
            )}
          </div>
        </CardHeader>
        {membership.status === "suspended" && membership.suspension_reason && (
          <CardContent>
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">Suspension reason: </span>
              {membership.suspension_reason}
            </p>
          </CardContent>
        )}
      </Card>

      {bundleLoading ? (
        <CardListSkeleton />
      ) : (
        <>
          <GeneralInfoSection
            profile={profile}
            membership={membership}
            employeeDetail={bundle?.employeeDetail ?? null}
            canEditAdminFields
            supervisorOptions={supervisors}
          />
          <EmergencyContactSection membership={membership} employeeDetail={bundle?.employeeDetail ?? null} />
          {role === "driver" && <DriverDetailsEditable membership={membership} detail={bundle?.driverDetail ?? null} />}
          {role === "mechanic" && (
            <>
              <MechanicDetailsEditable membership={membership} detail={bundle?.mechanicDetail ?? null} />
              <MechanicCertificationsCard
                membershipId={membership.id}
                companyId={companyId}
                certifications={bundle?.certifications ?? []}
              />
              <RepairCategoriesCard
                membershipId={membership.id}
                companyId={companyId}
                categories={bundle?.repairCategories ?? []}
              />
            </>
          )}
        </>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Account activity</CardTitle>
        </CardHeader>
        <CardContent>
          {activity.length === 0 ? (
            <p className="text-sm text-muted-foreground">No administrative changes recorded yet.</p>
          ) : (
            <ActivityTimeline
              events={activity.map((log) => ({
                id: log.id,
                title: describeAuditAction(log.action),
                timestamp: new Date(log.created_at).toLocaleString(),
                tone: log.action === "DELETE" ? "destructive" : log.action === "INSERT" ? "success" : "default",
              }))}
            />
          )}
        </CardContent>
      </Card>
    </PageContainer>
  );
}

function describeAuditAction(action: string) {
  switch (action) {
    case "INSERT":
      return "Membership created";
    case "UPDATE":
      return "Membership updated";
    case "DELETE":
      return "Membership removed";
    default:
      return action;
  }
}

export { EmployeeDetailPage };
