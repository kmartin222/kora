import { FileTextIcon } from "lucide-react";
import { PlaceholderPage } from "@/pages/shared/placeholder-page";

function AdminInspectionTemplatesPage() {
  return (
    <PlaceholderPage
      icon={FileTextIcon}
      title="Inspection Templates"
      description="The checklist items drivers and mechanics see"
      comingNote="v1 ships with a fixed, seeded checklist. A template editor here is planned but not required for the first release — see the architecture plan's open questions."
    />
  );
}

export { AdminInspectionTemplatesPage };
