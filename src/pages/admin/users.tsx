import { UserPlusIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { EmployeeCard } from "@/components/domain/employee-card";
import { PageContainer } from "@/components/layout/page-container";
import { Button } from "@/components/ui/button";
import type { ProfileStatus, Role } from "@/types/domain";

const TEAM: { fullName: string; role: Role; status: ProfileStatus; email: string; phone?: string }[] = [
  { fullName: "Marcus Webb", role: "driver", status: "active", email: "marcus.webb@samplesweeping.com", phone: "(555) 201-4471" },
  { fullName: "Aisha Torres", role: "driver", status: "active", email: "aisha.torres@samplesweeping.com" },
  { fullName: "Denise Park", role: "mechanic", status: "active", email: "denise.park@samplesweeping.com" },
  { fullName: "Ray Alvarez", role: "dispatcher", status: "active", email: "ray.alvarez@samplesweeping.com" },
  { fullName: "Kevin Ortiz", role: "driver", status: "invited", email: "kevin.ortiz@samplesweeping.com" },
  { fullName: "Priya Shah", role: "supervisor", status: "pending_approval", email: "priya.shah@samplesweeping.com" },
];

function AdminUsersPage() {
  return (
    <PageContainer
      title="Team"
      description="Everyone with access to your company's FleetGuard account"
      actions={
        <Button asChild>
          <Link to="/admin/users/invite">
            <UserPlusIcon />
            Invite Employee
          </Link>
        </Button>
      }
    >
      <div className="grid gap-3 md:grid-cols-2">
        {TEAM.map((member) => (
          <EmployeeCard key={member.email} {...member} />
        ))}
      </div>
    </PageContainer>
  );
}

export { AdminUsersPage };
