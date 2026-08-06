import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/app/providers/auth-provider";
import { WarningBanner } from "@/components/layout/warning-banner";
import { PageContainer } from "@/components/layout/page-container";
import { Skeleton } from "@/components/ui/skeleton";
import type { Role } from "@/types/domain";

interface RoleGuardProps {
  allowedRoles: Role[];
}

/**
 * Route-level access control for the UI layer only — the real boundary is
 * Postgres Row Level Security (architecture plan §7). This exists so a user
 * never lands on a broken or nonsensical screen for their role.
 */
function RoleGuard({ allowedRoles }: RoleGuardProps) {
  const { status, profile, role } = useAuth();
  const location = useLocation();

  if (status === "loading") {
    return (
      <div className="flex min-h-svh flex-col gap-4 p-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (status === "unauthenticated") {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (profile && profile.status !== "active") {
    return (
      <PageContainer title="Account pending">
        <WarningBanner
          variant="info"
          title={
            profile.status === "pending_approval"
              ? "Your account is awaiting approval"
              : profile.status === "invited"
                ? "Finish setting up your account"
                : "Your account is not active"
          }
          description="A company administrator needs to approve access before you can use FleetGuard. Check back soon or contact your office."
        />
      </PageContainer>
    );
  }

  if (!role || !allowedRoles.includes(role)) {
    return (
      <PageContainer title="Not available">
        <WarningBanner
          variant="warning"
          title="This section isn't available for your role"
          description="If you think this is a mistake, contact your fleet administrator."
        />
      </PageContainer>
    );
  }

  return <Outlet />;
}

export { RoleGuard };
