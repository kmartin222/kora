import { UsersIcon } from "lucide-react";
import { PlaceholderPage } from "@/pages/shared/placeholder-page";

function DispatchAssignmentsPage() {
  return (
    <PlaceholderPage
      icon={UsersIcon}
      title="Assignments"
      description="Which mechanic is on which breakdown, right now"
      comingNote="A live board of active dispatch assignments and mechanic availability."
    />
  );
}

export { DispatchAssignmentsPage };
