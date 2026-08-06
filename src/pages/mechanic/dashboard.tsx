import { ClipboardCheckIcon, ClockIcon, WrenchIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { DashboardMetricCard } from "@/components/domain/dashboard-metric-card";
import { StatusBadge } from "@/components/domain/status-badge";
import { PageContainer } from "@/components/layout/page-container";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const WORK_ORDERS = [
  { id: "WO-1042", vehicle: "Unit 214", summary: "Hydraulic leak — broom arm", status: "assigned" as const },
  { id: "WO-1039", vehicle: "Unit 207", summary: "Brake pad replacement", status: "in_progress" as const },
  { id: "WO-1035", vehicle: "Unit 209", summary: "Scheduled 5,000-mile service", status: "open" as const },
];

function MechanicDashboardPage() {
  return (
    <PageContainer title="Good morning, Denise" description="Shop 2 — Bay 3">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <DashboardMetricCard label="Assigned Work Orders" value={3} icon={WrenchIcon} />
        <DashboardMetricCard label="In Progress" value={1} icon={ClockIcon} tone="warning" />
        <DashboardMetricCard label="Completed Today" value={2} icon={ClipboardCheckIcon} tone="success" />
        <DashboardMetricCard label="Awaiting Parts" value={1} tone="destructive" />
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle className="text-base">My work orders</CardTitle>
          <Button size="sm" variant="outline" asChild>
            <Link to="/mechanic/work-orders">View all</Link>
          </Button>
        </CardHeader>
        <CardContent className="divide-y divide-border p-0">
          {WORK_ORDERS.map((wo) => (
            <div key={wo.id} className="flex items-center justify-between gap-3 px-5 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">
                  {wo.id} · {wo.vehicle}
                </p>
                <p className="truncate text-sm text-muted-foreground">{wo.summary}</p>
              </div>
              <StatusBadge status={wo.status} />
            </div>
          ))}
        </CardContent>
      </Card>

      <Button size="lg" className="w-full sm:w-auto" asChild>
        <Link to="/mechanic/inspections/new">Start a Mechanical Inspection</Link>
      </Button>
    </PageContainer>
  );
}

export { MechanicDashboardPage };
