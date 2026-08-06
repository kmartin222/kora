import { InspectionChecklistPreview } from "@/features/inspections/inspection-checklist-preview";
import { PageContainer } from "@/components/layout/page-container";

function PreTripInspectionPage() {
  return (
    <PageContainer title="Pre-Trip Inspection" description="Unit 214 · Complete before leaving the yard">
      <InspectionChecklistPreview type="pre_trip" />
    </PageContainer>
  );
}

export { PreTripInspectionPage };
