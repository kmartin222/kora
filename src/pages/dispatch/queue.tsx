import { MapPinIcon, UserIcon } from "lucide-react";
import { DashboardMetricCard } from "@/components/domain/dashboard-metric-card";
import { StatusBadge } from "@/components/domain/status-badge";
import { PageContainer } from "@/components/layout/page-container";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { TriangleAlertIcon, WrenchIcon } from "lucide-react";

const BREAKDOWNS = [
  {
    id: "BR-318",
    vehicle: "Unit 214",
    driver: "Marcus Webb",
    location: "5th & Main St",
    description: "Hydraulic leak under the broom arm, vehicle unsafe to continue route.",
    status: "reported" as const,
    reportedAgo: "4 min ago",
  },
  {
    id: "BR-317",
    vehicle: "Unit 203",
    driver: "Aisha Torres",
    location: "Harbor Yard",
    description: "Engine warning light on, losing power on inclines.",
    status: "dispatched" as const,
    reportedAgo: "48 min ago",
  },
];

function DispatchQueuePage() {
  return (
    <PageContainer title="Breakdown Queue" description="Office review before any mechanic is dispatched">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <DashboardMetricCard label="Open Breakdowns" value={2} icon={TriangleAlertIcon} tone="destructive" />
        <DashboardMetricCard label="Dispatched" value={1} icon={WrenchIcon} tone="warning" />
        <DashboardMetricCard label="Resolved Today" value={3} tone="success" />
        <DashboardMetricCard label="Avg. Response" value="22 min" />
      </div>

      <div className="space-y-3">
        {BREAKDOWNS.map((b) => (
          <Card key={b.id}>
            <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-foreground">
                    {b.id} · {b.vehicle}
                  </p>
                  <StatusBadge status={b.status} />
                  <span className="text-xs text-muted-foreground">{b.reportedAgo}</span>
                </div>
                <p className="text-sm text-muted-foreground">{b.description}</p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <UserIcon className="size-3.5" />
                    {b.driver}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPinIcon className="size-3.5" />
                    {b.location}
                  </span>
                </div>
              </div>
              <Button size="sm" disabled={b.status !== "reported"}>
                {b.status === "reported" ? "Dispatch Mechanic" : "Dispatched"}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </PageContainer>
  );
}

export { DispatchQueuePage };
