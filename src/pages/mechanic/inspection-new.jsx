import * as React from "react";
import { useAuth } from "@/app/providers/auth-provider";
import { PageContainer } from "@/components/layout/page-container";
import { useBackendAuth } from "@/lib/api/backendAuth";
import { displayName } from "@/lib/format";
import { useVehicleDetail } from "@/features/vehicles/hooks/use-vehicles";
import { VehicleSelectStep } from "@/features/mechanic-inspection/components/vehicle-select-step";
import { VehicleReviewStep } from "@/features/mechanic-inspection/components/vehicle-review-step";
import { ReadingsStep } from "@/features/mechanic-inspection/components/readings-step";
import { ChecklistSectionStep } from "@/features/mechanic-inspection/components/checklist-section-step";
import { ReviewScreen } from "@/features/mechanic-inspection/components/review-screen";
import { FinalDecisionStep } from "@/features/mechanic-inspection/components/final-decision-step";
import { ResultScreen } from "@/features/mechanic-inspection/components/result-screen";
import { flattenSections } from "@/features/mechanic-inspection/lib/utils";
import {
  useActiveMechanicTemplate,
  useApplyItemAction,
  useMechanicDraft,
  useMechanicInspectionById,
  useMechanicInspectionReview,
  useSaveInspectionFields,
  useSaveItemResponse,
  useAddMedia,
  useStartMechanicInspection,
  useSubmitMechanicInspection,
} from "@/features/mechanic-inspection/hooks/useMechanicInspection";

const PHASE_TITLES = {
  vehicle_review: { title: "Mechanic Readiness Inspection", description: "Review before starting the checklist." },
  readings: { title: "Current Readings", description: "Record mileage and engine hours." },
  checklist: { title: "Mechanic Readiness Checklist", description: "" },
  review: { title: "Review", description: "Confirm results before submitting." },
  final_decision: { title: "Final Decision & Attestation", description: "Make the call and sign off." },
  success: { title: "Submitted", description: "" },
};

function MechanicInspectionNewPage() {
  const { membership, profile, companyId } = useAuth();
  const backendAuth = useBackendAuth();

  const [vehicleId, setVehicleId] = React.useState(null);
  const [phase, setPhase] = React.useState("vehicle_review");
  const [sectionIndex, setSectionIndex] = React.useState(0);
  const [inspectionId, setInspectionId] = React.useState(null);
  const [draftCheckedForVehicle, setDraftCheckedForVehicle] = React.useState(null);
  const [submitError, setSubmitError] = React.useState(null);
  const [result, setResult] = React.useState(null);

  const { data: vehicle } = useVehicleDetail(vehicleId ?? undefined);
  const { data: template } = useActiveMechanicTemplate(backendAuth.ready);
  const { data: draft } = useMechanicDraft(vehicleId ?? undefined);
  const { data: inspection } = useMechanicInspectionById(inspectionId ?? undefined);
  const { data: review } = useMechanicInspectionReview(phase === "review" ? inspectionId : undefined);

  const startInspection = useStartMechanicInspection();
  const saveFields = useSaveInspectionFields(inspectionId ?? "");
  const saveResponse = useSaveItemResponse(inspectionId ?? "");
  const addMedia = useAddMedia(inspectionId ?? "");
  const applyItemAction = useApplyItemAction(inspectionId ?? "", vehicleId ?? "");
  const submitMutation = useSubmitMechanicInspection(inspectionId ?? "", vehicleId ?? "");

  // Resume an existing draft for this vehicle, if one exists — derived
  // during render (React's recommended alternative to an effect just to
  // mirror a query result into state) rather than an effect, so it
  // resolves in the same render the draft data arrives in.
  if (draft && draft.id && draftCheckedForVehicle !== vehicleId) {
    setDraftCheckedForVehicle(vehicleId);
    if (!inspectionId) setInspectionId(draft.id);
  }

  const sections = React.useMemo(() => flattenSections(template), [template]);

  function goBack() {
    setPhase((prev) => {
      switch (prev) {
        case "readings":
          return "vehicle_review";
        case "checklist":
          return "readings";
        case "review":
          setSectionIndex(sections.length - 1);
          return "checklist";
        case "final_decision":
          return "review";
        default:
          return prev;
      }
    });
  }

  function goNext() {
    setPhase((prev) => {
      switch (prev) {
        case "vehicle_review":
          return "readings";
        case "readings":
          setSectionIndex(0);
          return "checklist";
        case "checklist":
          return "review";
        case "review":
          return "final_decision";
        default:
          return prev;
      }
    });
  }

  async function handleStartInspection() {
    if (inspectionId) return;
    const created = await startInspection.mutateAsync({ vehicleId, templateId: template.id });
    setInspectionId(created.id);
  }

  async function handleSubmitFinal(body) {
    setSubmitError(null);
    try {
      const res = await submitMutation.mutateAsync(body);
      setResult(res);
      setPhase("success");
    } catch (err) {
      setSubmitError(err.message);
      throw err;
    }
  }

  if (!vehicleId) {
    return <VehicleSelectStep companyId={companyId} onSelect={setVehicleId} />;
  }

  if (!backendAuth.ready || !vehicle || !template) {
    return (
      <PageContainer title="Mechanic Readiness Inspection">
        <p className="text-sm text-muted-foreground">{backendAuth.error ? "Couldn't connect to the inspection service." : "Loading…"}</p>
      </PageContainer>
    );
  }

  const { title, description } = PHASE_TITLES[phase];

  return (
    <PageContainer title={title} description={phase === "checklist" ? sections[sectionIndex]?.label : description}>
      {phase === "vehicle_review" && (
        <VehicleReviewStep
          vehicle={vehicle}
          onBack={() => setVehicleId(null)}
          onContinue={async () => {
            await handleStartInspection();
            goNext();
          }}
        />
      )}

      {phase === "readings" && inspection && (
        <ReadingsStep
          inspection={inspection}
          isSaving={saveFields.isPending}
          onSave={(fields) => saveFields.mutateAsync(fields)}
          onBack={goBack}
          onContinue={goNext}
        />
      )}

      {phase === "checklist" && inspection && sections[sectionIndex] && (
        <ChecklistSectionStep
          section={sections[sectionIndex]}
          sectionIndex={sectionIndex}
          sectionCount={sections.length}
          responses={inspection.responses}
          photos={inspection.photos}
          onSaveResponse={(response) => saveResponse.mutateAsync(response)}
          onUploadPhoto={(itemId, file) =>
            addMedia.mutateAsync({ itemId, storagePath: `mechanic-inspections/${inspectionId}/${itemId}-${Date.now()}-${file.name}`, fileName: file.name, mimeType: file.type, sizeBytes: file.size })
          }
          onItemAction={(itemId, action, payload) => applyItemAction.mutateAsync({ itemId, action, payload })}
          onBack={() => (sectionIndex > 0 ? setSectionIndex((i) => i - 1) : goBack())}
          onContinue={() => (sectionIndex < sections.length - 1 ? setSectionIndex((i) => i + 1) : goNext())}
          continueLabel={sectionIndex < sections.length - 1 ? "Next section" : "Continue to review"}
        />
      )}

      {phase === "review" && review && <ReviewScreen review={review} vehicle={vehicle} onBack={goBack} onContinue={goNext} />}

      {phase === "final_decision" && review && (
        <FinalDecisionStep
          mechanicName={profile ? displayName(profile) : membership?.id}
          vehicleUnit={vehicle.unit_number}
          recommendedStatus={review.recommendedMechanicReadinessStatus}
          isSubmitting={submitMutation.isPending}
          errorMessage={submitError}
          onBack={goBack}
          onSubmit={handleSubmitFinal}
        />
      )}

      {phase === "success" && result && <ResultScreen vehicle={vehicle} inspection={result.inspection} vehicleStatus={result.vehicleStatus} review={result.review} />}
    </PageContainer>
  );
}

export { MechanicInspectionNewPage };
