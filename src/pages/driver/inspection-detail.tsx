import { FileTextIcon } from "lucide-react";
import { PlaceholderPage } from "@/pages/shared/placeholder-page";

function DriverInspectionDetailPage() {
  return (
    <PlaceholderPage
      icon={FileTextIcon}
      title="Inspection Detail"
      description="Full record of a submitted pre-trip or post-trip inspection"
      comingNote="This will show every checklist item, photos, notes, and the audit trail for a single inspection once the inspections table is wired up."
    />
  );
}

export { DriverInspectionDetailPage };
