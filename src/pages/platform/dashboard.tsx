import { Building2Icon } from "lucide-react";
import { PlaceholderPage } from "@/pages/shared/placeholder-page";

/** Reserved for the future platform super-admin role — see architecture plan §17. */
function PlatformDashboardPage() {
  return (
    <PlaceholderPage
      icon={Building2Icon}
      title="Platform Administration"
      description="Cross-company view — not part of the single-company v1"
      comingNote="Company provisioning, cross-company analytics, and platform settings arrive with multi-company support."
    />
  );
}

export { PlatformDashboardPage };
