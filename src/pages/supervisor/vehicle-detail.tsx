import { TruckIcon } from "lucide-react";
import { PlaceholderPage } from "@/pages/shared/placeholder-page";

function SupervisorVehicleDetailPage() {
  return (
    <PlaceholderPage
      icon={TruckIcon}
      title="Vehicle Detail"
      comingNote="Full history for one vehicle: inspections, work orders, breakdowns, and damage reports in one timeline."
    />
  );
}

export { SupervisorVehicleDetailPage };
