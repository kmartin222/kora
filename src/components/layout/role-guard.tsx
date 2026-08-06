import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/app/providers/auth-provider";
import { WarningBanner } from "@/components/layout/warning-banner";
import { PageContainer } from "@/components/layout/page-container";
import { Skeleton } from "@/components/ui/skeleton";
import type { Role } from "@/types/domain";

interface RoleGuardProps {
  allowedRoles: Role[];
}

const STATUS_COPY: Partial<Record<string, { title: string; description: string }>> = {
  pending_approval: {
    title: "Your account is awaiting approval",
    description: "A company administrator needs to approve your access request before you can use FleetGuard.",
  },
  invited: {
    title: "Finish setting up your account",
    description: "Check your email for an invitation link to finish setting up your account.",
  },
  suspended: {
    title: "Your account has been suspended",
    description: "Contact your company administrator if you believe this is a mistake.",
  },
  terminated: {
    title: "This account no longer has access",
    description: "Contact your company administrator if you believe this is a mistake.",
  },
  rejected: {
    title: "Your access request was declined",
    description: "Contact your company administrator for more information.",
  },
};

/**
 * Route-level access control for the UI layer only — the real boundary is
 * Postgres Row Level Security (see docs/RLS_MODEL.md). This exists so a user
 * never lands on a broken or nonsensical screen for their role.
 */
function RoleGuard({ allowedRoles }: RoleGuardProps) {
  const { status, membershipStatus, role } = useAuth();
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

  if (membershipStatus && membershipStatus !== "active") {
    const copy = STATUS_COPY[membershipStatus] ?? {
      title: "Your account is not active",
      description: "Contact your company administrator for help.",
    };
    return (
      <PageContainer title="Account access">
        <WarningBanner variant="info" title={copy.title} description={copy.description} />
      </PageContainer>
    );
  }

  if (!membershipStatus) {
    return (
      <PageContainer title="No company access">
        <WarningBanner
          variant="info"
          title="You're not connected to a company yet"
          description="Ask your fleet administrator for an invitation, or request access with a company invitation code."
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
