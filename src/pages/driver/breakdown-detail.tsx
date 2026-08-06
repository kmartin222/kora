import { TriangleAlertIcon } from "lucide-react";
import { PlaceholderPage } from "@/pages/shared/placeholder-page";

function DriverBreakdownDetailPage() {
  return (
    <PlaceholderPage
      icon={TriangleAlertIcon}
      title="Breakdown Status"
      description="Track a breakdown report from submission to resolution"
      comingNote="This will show live status — reported, acknowledged, dispatched, on site, resolved — once dispatch is wired up."
    />
  );
}

export { DriverBreakdownDetailPage };
