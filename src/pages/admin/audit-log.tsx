import { ActivityTimeline } from "@/components/domain/activity-timeline";
import { PageContainer } from "@/components/layout/page-container";
import { Card, CardContent } from "@/components/ui/card";
import { CheckIcon, ShieldAlertIcon, UserPlusIcon, WrenchIcon } from "lucide-react";

function AdminAuditLogPage() {
  return (
    <PageContainer title="Audit Log" description="An immutable record of every sensitive action in your account">
      <Card>
        <CardContent>
          <ActivityTimeline
            events={[
              {
                id: "1",
                title: "Damage report DR-84 confirmed",
                description: "Priya Shah confirmed damage on Unit 209 after reviewing photo evidence",
                actorName: "Priya Shah (Supervisor)",
                timestamp: "Today, 9:14 AM",
                icon: ShieldAlertIcon,
                tone: "warning",
              },
              {
                id: "2",
                title: "Work order WO-1042 assigned",
                description: "Assigned to Denise Park",
                actorName: "Ray Alvarez (Dispatcher)",
                timestamp: "Today, 8:02 AM",
                icon: WrenchIcon,
              },
              {
                id: "3",
                title: "Employee invited",
                description: "Kevin Ortiz invited as Driver",
                actorName: "You",
                timestamp: "Yesterday, 3:40 PM",
                icon: UserPlusIcon,
              },
              {
                id: "4",
                title: "Pre-trip inspection reviewed",
                description: "Unit 209 — no defects found",
                actorName: "Priya Shah (Supervisor)",
                timestamp: "Yesterday, 11:05 AM",
                icon: CheckIcon,
                tone: "success",
              },
            ]}
          />
        </CardContent>
      </Card>
    </PageContainer>
  );
}

export { AdminAuditLogPage };
