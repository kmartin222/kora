import { useAuth } from "@/app/providers/auth-provider";
import { StatusBadge } from "@/components/domain/status-badge";
import { CardListSkeleton } from "@/components/domain/loading-skeleton";
import { PageContainer } from "@/components/layout/page-container";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { AvatarUpload } from "@/features/users/components/avatar-upload";
import { DriverDetailsReadOnly } from "@/features/users/components/driver-details-section";
import { EmergencyContactSection } from "@/features/users/components/emergency-contact-section";
import { GeneralInfoSection } from "@/features/users/components/general-info-section";
import { MechanicDetailsReadOnly } from "@/features/users/components/mechanic-details-section";
import { useEmployeeProfileBundle, useSupervisorCandidates } from "@/features/users/hooks/use-employees";
import { ROLE_LABELS } from "@/types/domain";

function ProfileSettingsPage() {
  const { profile, membership, role, companyId, refetchMemberships } = useAuth();
  const { data: bundle, isLoading } = useEmployeeProfileBundle(membership?.id);
  const { data: supervisors = [] } = useSupervisorCandidates(companyId);

  if (!profile || !membership) {
    return (
      <PageContainer title="Profile & Settings">
        <CardListSkeleton />
      </PageContainer>
    );
  }

  return (
    <PageContainer title="Profile & Settings" description="Your account details">
      <Card>
        <CardHeader className="flex-row items-center gap-4">
          <AvatarUpload profile={profile} onUploaded={() => void refetchMemberships()} />
          <div className="space-y-1">
            <p className="text-lg font-semibold text-foreground">
              {profile.first_name} {profile.last_name}
            </p>
            <div className="flex items-center gap-2">
              {role && <span className="text-sm text-muted-foreground">{ROLE_LABELS[role]}</span>}
              <StatusBadge status={membership.status} />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Role, employment status, and location are managed by your fleet administrator.
          </p>
        </CardContent>
      </Card>

      {isLoading ? (
        <CardListSkeleton />
      ) : (
        <>
          <GeneralInfoSection
            profile={profile}
            membership={membership}
            employeeDetail={bundle?.employeeDetail ?? null}
            canEditAdminFields={false}
            supervisorOptions={supervisors}
          />
          <EmergencyContactSection membership={membership} employeeDetail={bundle?.employeeDetail ?? null} />
          {role === "driver" && <DriverDetailsReadOnly detail={bundle?.driverDetail ?? null} />}
          {role === "mechanic" && <MechanicDetailsReadOnly detail={bundle?.mechanicDetail ?? null} />}
        </>
      )}
    </PageContainer>
  );
}

export { ProfileSettingsPage };
