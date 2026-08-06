import { WrenchIcon } from "lucide-react";
import { PlaceholderPage } from "@/pages/shared/placeholder-page";

function MechanicInspectionNewPage() {
  return (
    <PlaceholderPage
      icon={WrenchIcon}
      title="Mechanical Inspection"
      description="A separate, mechanic-only checklist from the driver's visual inspection"
      comingNote="This will reuse the same standardized checklist + photo capture pattern as driver inspections, with a mechanical-inspection template (brakes, suspension, hydraulics, electrical)."
    />
  );
}

export { MechanicInspectionNewPage };
