import { InspectionChecklistPreview } from "@/features/inspections/inspection-checklist-preview";
import { PageContainer } from "@/components/layout/page-container";

function PostTripInspectionPage() {
  return (
    <PageContainer title="Post-Trip Inspection" description="Unit 214 · Complete before ending your shift">
      <InspectionChecklistPreview type="post_trip" />
    </PageContainer>
  );
}

export { PostTripInspectionPage };
