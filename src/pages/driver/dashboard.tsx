import { ClipboardCheckIcon, ClipboardListIcon, QrCodeIcon, TriangleAlertIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { ActivityTimeline } from "@/components/domain/activity-timeline";
import { VehicleCard } from "@/components/domain/vehicle-card";
import { PageContainer } from "@/components/layout/page-container";
import { WarningBanner } from "@/components/layout/warning-banner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function DriverDashboardPage() {
  return (
    <PageContainer
      title="Good morning, Marcus"
      description="Route 12 — Downtown Sweep · Shift starts 6:00 AM"
    >
      <WarningBanner
        variant="warning"
        title="Pre-trip inspection required before dispatch"
        description="Unit 214 hasn't had a pre-trip inspection submitted today."
        actions={
          <Button size="sm" asChild>
            <Link to="/driver/inspections/pre-trip">Start pre-trip inspection</Link>
          </Button>
        }
      />

      <div className="grid gap-4 md:grid-cols-2">
        <VehicleCard unitNumber="214" makeModel="2021 Freightliner M2 106 — Sweeper" status="in_use" odometer={58213} openDefectCount={1} />

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Quick actions</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Button className="col-span-full h-auto flex-col gap-2 py-4" asChild>
              <Link to="/scan-vehicle">
                <QrCodeIcon className="size-5" />
                Scan Vehicle QR
              </Link>
            </Button>
            <Button variant="outline" className="h-auto flex-col gap-2 py-4" asChild>
              <Link to="/driver/inspections/pre-trip">
                <ClipboardCheckIcon className="size-5" />
                Pre-Trip Inspection
              </Link>
            </Button>
            <Button variant="outline" className="h-auto flex-col gap-2 py-4" asChild>
              <Link to="/driver/inspections/post-trip">
                <ClipboardListIcon className="size-5" />
                Post-Trip Inspection
              </Link>
            </Button>
            <Button variant="outline" className="col-span-full h-auto flex-col gap-2 py-4 text-destructive" asChild>
              <Link to="/driver/breakdown/new">
                <TriangleAlertIcon className="size-5" />
                Report a Breakdown
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent activity</CardTitle>
        </CardHeader>
        <CardContent>
          <ActivityTimeline
            events={[
              {
                id: "1",
                title: "Post-trip inspection submitted",
                description: "Unit 214 — 3 items flagged for review",
                timestamp: "Yesterday, 4:52 PM",
                tone: "warning",
              },
              {
                id: "2",
                title: "Pre-trip inspection submitted",
                description: "Unit 214 — all checks passed",
                timestamp: "Yesterday, 5:58 AM",
                tone: "success",
              },
              {
                id: "3",
                title: "Assigned to Unit 214",
                description: "Route 12 — Downtown Sweep",
                timestamp: "Monday, 8:00 AM",
              },
            ]}
          />
        </CardContent>
      </Card>
    </PageContainer>
  );
}

export { DriverDashboardPage };
