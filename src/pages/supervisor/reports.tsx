import { FileBarChart2Icon } from "lucide-react";
import { PlaceholderPage } from "@/pages/shared/placeholder-page";

function SupervisorReportsPage() {
  return (
    <PlaceholderPage
      icon={FileBarChart2Icon}
      title="Reports"
      description="Inspection compliance, maintenance costs, and fleet trends"
      comingNote="Exportable reports across inspections, work orders, and damage — format and cadence to be confirmed with the company."
    />
  );
}

export { SupervisorReportsPage };
