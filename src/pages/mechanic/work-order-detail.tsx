import { WrenchIcon } from "lucide-react";
import { PlaceholderPage } from "@/pages/shared/placeholder-page";

function MechanicWorkOrderDetailPage() {
  return (
    <PlaceholderPage
      icon={WrenchIcon}
      title="Work Order Detail"
      comingNote="Labor and parts entry, status updates, and the full history for a single work order."
    />
  );
}

export { MechanicWorkOrderDetailPage };
