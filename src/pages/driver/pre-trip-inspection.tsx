import { ClipboardListIcon, GaugeIcon, SearchIcon } from "lucide-react";
import * as React from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/app/providers/auth-provider";
import { EmptyState } from "@/components/domain/empty-state";
import { StatusBadge } from "@/components/domain/status-badge";
import { PageContainer } from "@/components/layout/page-container";
import { Input } from "@/components/ui/input";
import { AttestationStep } from "@/features/pretrip/components/attestation-step";
import { ChecklistSectionStep } from "@/features/pretrip/components/checklist-section-step";
import { DefectSummaryStep } from "@/features/pretrip/components/defect-summary-step";
import { ExistingAlertsStep } from "@/features/pretrip/components/existing-alerts-step";
import { ExistingDamageStep } from "@/features/pretrip/components/existing-damage-step";
import { NumericReadingStep } from "@/features/pretrip/components/numeric-reading-step";
import { ReviewStep } from "@/features/pretrip/components/review-step";
import { StandardPhotosStep } from "@/features/pretrip/components/standard-photos-step";
import { SuccessStep } from "@/features/pretrip/components/success-step";
import { VehicleConfirmationStep } from "@/features/pretrip/components/vehicle-confirmation-step";
import { FUEL_LEVEL_LABEL, STARTING_ENGINE_HOURS_LABEL, STARTING_MILEAGE_LABEL, type PhotoSlotKey } from "@/features/pretrip/constants";
import {
  useActivePreTripTemplate,
  useInProgressInspection,
  useInProgressInspectionByVehicle,
  useInspectionMedia,
  useInspectionResponses,
  usePreTripTemplateItems,
  useSaveResponse,
  useStartInspection,
  useSubmitInspection,
  useUpdateInspectionReadings,
  useUploadInspectionPhoto,
  useVehicleAlerts,
  useVehicleDamage,
} from "@/features/pretrip/hooks/use-pretrip";
import { collectFailingItems, findItemByLabel, groupChecklistSections } from "@/features/pretrip/lib/utils";
import { isCriticalFailureBlock, type SaveResponseInput, type SubmitInspectionResult } from "@/features/pretrip/api/pretrip";
import { useMyOpenAssignment, useVehicleDetail, useVehicleSearch } from "@/features/vehicles/hooks/use-vehicles";
import { setDriverPreTripStatus } from "@/features/mechanic-inspection/api/mechanicInspectionApi";
import { getCurrentPositionSafe } from "@/lib/geolocation";
import { useBackendAuth } from "@/lib/api/backendAuth";
import { displayName } from "@/lib/format";
import type { Inspection, InspectionResponse } from "@/types/database";

/** Postgres inspection status -> the new backend's separate
 * driverPreTripStatus vocabulary (see server/src/constants/statuses.js).
 * submit_inspection() only ever produces "submitted" or "flagged" — a
 * critical failure either blocks submission outright or gets a recorded
 * supervisor override before it can reach "flagged", so "failed" is never
 * reachable from this specific call site. */
function toDriverPreTripStatus(newStatus: SubmitInspectionResult["new_status"], overrideApplied: boolean): "passed" | "completed_with_defects" | "override_required" {
  if (newStatus === "submitted") return "passed";
  return overrideApplied ? "override_required" : "completed_with_defects";
}

type Phase =
  | "vehicle_confirm"
  | "alerts"
  | "damage_review"
  | "starting_mileage"
  | "starting_engine_hours"
  | "fuel_level"
  | "checklist"
  | "standard_photos"
  | "defect_summary"
  | "review"
  | "attestation"
  | "success";

const PHASE_TITLES: Record<Phase, { title: string; description: string }> = {
  vehicle_confirm: { title: "Confirm Vehicle", description: "Verify this is the right vehicle before starting." },
  alerts: { title: "Existing Alerts", description: "Open defects already on file for this vehicle." },
  damage_review: { title: "Existing Damage", description: "Previously documented body damage." },
  starting_mileage: { title: "Starting Mileage", description: "Record the odometer reading before you drive." },
  starting_engine_hours: { title: "Starting Engine Hours", description: "Record the engine hour meter reading." },
  fuel_level: { title: "Fuel Level", description: "Estimate the current fuel level." },
  checklist: { title: "Inspection Checklist", description: "Work through every item in this section." },
  standard_photos: { title: "Required Photos", description: "Capture all ten standardized walk-around photos." },
  defect_summary: { title: "Flagged Items", description: "Review everything that didn't pass." },
  review: { title: "Review", description: "Confirm everything before you sign." },
  attestation: { title: "Driver Attestation", description: "Sign to certify this inspection is accurate." },
  success: { title: "Submitted", description: "" },
};

/**
 * The real driver pre-trip inspection wizard — replaces the design-preview
 * checklist. Uses a named-phase state machine (not an array index) so the
 * conditional "defect_summary" phase can appear/disappear based on runtime
 * pass/fail data without shifting every other step's position. See
 * submit_inspection() in supabase/migrations/20260101000024_pretrip_workflow.sql
 * for the server-side validation this UI mirrors.
 */
function PreTripInspectionPage() {
  const { role, membership, profile, companyId } = useAuth();
  const isDriver = role === "driver";
  const canOverride = role === "supervisor" || role === "company_admin";
  const backendAuth = useBackendAuth();

  // --- Vehicle resolution -------------------------------------------------
  const { data: assignment, isLoading: assignmentLoading } = useMyOpenAssignment(isDriver ? (membership?.id ?? null) : null);
  const [overrideVehicleId, setOverrideVehicleId] = React.useState<string | null>(null);
  const [overrideSearch, setOverrideSearch] = React.useState("");
  const { data: overrideVehicle } = useVehicleDetail(overrideVehicleId ?? undefined);
  const { data: overrideSearchResults = [] } = useVehicleSearch(companyId, overrideSearch);

  const vehicle = isDriver ? (assignment?.vehicle ?? null) : (overrideVehicle ?? null);

  // --- Template + items -----------------------------------------------------
  const { data: template } = useActivePreTripTemplate(companyId);
  const { data: items = [] } = usePreTripTemplateItems(template?.id);
  const sections = React.useMemo(() => groupChecklistSections(items), [items]);
  const mileageItem = findItemByLabel(items, STARTING_MILEAGE_LABEL);
  const engineHoursItem = findItemByLabel(items, STARTING_ENGINE_HOURS_LABEL);
  const fuelItem = findItemByLabel(items, FUEL_LEVEL_LABEL);

  // --- Inspection resolution ------------------------------------------------
  const { data: resumableInspection } = useInProgressInspection(vehicle?.id, isDriver ? (membership?.id ?? undefined) : undefined);
  const { data: overrideInspection, isLoading: overrideInspectionLoading } = useInProgressInspectionByVehicle(overrideVehicle?.id, !isDriver);
  const [inspection, setInspection] = React.useState<Inspection | null>(null);
  const [phase, setPhase] = React.useState<Phase>("vehicle_confirm");
  const [sectionIndex, setSectionIndex] = React.useState(0);
  const overrideEntryHandled = React.useRef(false);

  React.useEffect(() => {
    if (!isDriver && overrideInspection && !overrideEntryHandled.current) {
      overrideEntryHandled.current = true;
      setInspection(overrideInspection);
      setPhase("attestation");
    }
  }, [isDriver, overrideInspection]);

  const startInspection = useStartInspection();
  const updateReadings = useUpdateInspectionReadings(inspection?.id ?? "");
  const saveResponseMutation = useSaveResponse(inspection?.id ?? "");
  const uploadPhotoMutation = useUploadInspectionPhoto(inspection?.id ?? "");
  const submitMutation = useSubmitInspection();

  const { data: alerts = [], isLoading: alertsLoading } = useVehicleAlerts(vehicle?.id);
  const { data: damage = [], isLoading: damageLoading } = useVehicleDamage(vehicle?.id);
  const { data: responses = [] } = useInspectionResponses(inspection?.id);
  const { data: media = [] } = useInspectionMedia(inspection?.id);

  const [gps, setGps] = React.useState<{ lat: number; lng: number } | null>(null);
  const [locationNote, setLocationNote] = React.useState("Requesting location…");
  React.useEffect(() => {
    if (phase !== "vehicle_confirm") return;
    let cancelled = false;
    getCurrentPositionSafe().then((pos) => {
      if (cancelled) return;
      setGps(pos);
      setLocationNote(pos ? `Location captured (${pos.lat.toFixed(4)}, ${pos.lng.toFixed(4)})` : "Location unavailable — continuing without it");
    });
    return () => {
      cancelled = true;
    };
  }, [phase]);

  const [attested, setAttested] = React.useState(false);
  const [signatureDataUrl, setSignatureDataUrl] = React.useState<string | null>(null);
  const [overrideReason, setOverrideReason] = React.useState("");
  const [isCriticalBlock, setIsCriticalBlock] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [submitResult, setSubmitResult] = React.useState<SubmitInspectionResult | null>(null);

  const failingItems = React.useMemo(() => collectFailingItems(items, responses), [items, responses]);
  const hasFails = failingItems.length > 0;

  function goNext() {
    setPhase((prev) => {
      switch (prev) {
        case "vehicle_confirm":
          return "alerts";
        case "alerts":
          return "damage_review";
        case "damage_review":
          return "starting_mileage";
        case "starting_mileage":
          return "starting_engine_hours";
        case "starting_engine_hours":
          return "fuel_level";
        case "fuel_level":
          setSectionIndex(0);
          return "checklist";
        case "standard_photos":
          return hasFails ? "defect_summary" : "review";
        case "defect_summary":
          return "review";
        case "review":
          return "attestation";
        default:
          return prev;
      }
    });
  }

  function goBack() {
    setPhase((prev) => {
      switch (prev) {
        case "alerts":
          return "vehicle_confirm";
        case "damage_review":
          return "alerts";
        case "starting_mileage":
          return "damage_review";
        case "starting_engine_hours":
          return "starting_mileage";
        case "fuel_level":
          return "starting_engine_hours";
        case "checklist":
          return "fuel_level";
        case "standard_photos":
          setSectionIndex(0);
          return "checklist";
        case "defect_summary":
          return "standard_photos";
        case "review":
          return hasFails ? "defect_summary" : "standard_photos";
        case "attestation":
          return "review";
        default:
          return prev;
      }
    });
  }

  async function handleStartOrResume() {
    if (!vehicle || !template || !companyId || !membership) return;
    if (resumableInspection) {
      setInspection(resumableInspection);
      goNext();
      return;
    }
    const created = await startInspection.mutateAsync({
      companyId,
      vehicleId: vehicle.id,
      templateId: template.id,
      inspectorMembershipId: membership.id,
      gpsLat: gps?.lat ?? null,
      gpsLng: gps?.lng ?? null,
      deviceStartedAt: new Date().toISOString(),
    });
    setInspection(created);
    goNext();
  }

  async function handleSaveResponse(
    templateItemId: string,
    patch: Omit<SaveResponseInput, "inspectionId" | "companyId" | "templateItemId">,
  ): Promise<InspectionResponse> {
    if (!companyId) throw new Error("Missing company context");
    return saveResponseMutation.mutateAsync({ companyId, templateItemId, ...patch });
  }

  async function handleUploadItemPhoto(file: File, responseId: string) {
    if (!companyId) throw new Error("Missing company context");
    await uploadPhotoMutation.mutateAsync({ companyId, file, responseId, photoSlot: null, gpsLat: gps?.lat ?? null, gpsLng: gps?.lng ?? null });
  }

  async function handleUploadStandardPhoto(file: File, slot: PhotoSlotKey) {
    if (!companyId) throw new Error("Missing company context");
    await uploadPhotoMutation.mutateAsync({ companyId, file, responseId: null, photoSlot: slot, gpsLat: gps?.lat ?? null, gpsLng: gps?.lng ?? null });
  }

  async function handleSaveReading(item: NonNullable<typeof mileageItem>, value: number, readingKey: "odometer" | "engineHours" | null) {
    await handleSaveResponse(item.id, { numericValue: value, result: null, booleanValue: null, textValue: null, notes: null, severity: null });
    if (readingKey === "odometer" && inspection) {
      await updateReadings.mutateAsync({ odometer: value });
      setInspection((prev) => (prev ? { ...prev, odometer: value } : prev));
    } else if (readingKey === "engineHours" && inspection) {
      await updateReadings.mutateAsync({ engineHours: value });
      setInspection((prev) => (prev ? { ...prev, engine_hours: value } : prev));
    }
  }

  async function handleSubmit() {
    if (!inspection) return;
    setSubmitError(null);
    try {
      const result = await submitMutation.mutateAsync({
        inspectionId: inspection.id,
        signatureData: signatureDataUrl,
        gpsLat: gps?.lat ?? null,
        gpsLng: gps?.lng ?? null,
        deviceSubmittedAt: new Date().toISOString(),
        overrideReason: isCriticalBlock && canOverride ? overrideReason.trim() : null,
      });
      setIsCriticalBlock(false);
      setSubmitResult(result);
      setPhase("success");

      // Best-effort sync into the new backend's separate driver-pretrip
      // status system, so its final-release calculation reflects this
      // result — never blocks the driver's success screen if it fails.
      if (backendAuth.ready && vehicle) {
        setDriverPreTripStatus(vehicle.id, {
          status: toDriverPreTripStatus(result.new_status, result.override_applied),
          driverInspectionId: inspection.id,
        }).catch((syncErr: unknown) => {
          console.warn("Couldn't sync driver pre-trip status to the release-status system", syncErr);
        });
      }
    } catch (err) {
      if (isCriticalFailureBlock(err)) {
        setIsCriticalBlock(true);
      } else {
        setSubmitError(err instanceof Error ? err.message : "Something went wrong. Try again.");
      }
    }
  }

  // --- Supervisor/company_admin override entry: no open assignment to key off of ---
  if (!isDriver) {
    if (!overrideVehicleId) {
      return (
        <PageContainer title="Supervisor Override" description="Find the vehicle whose pre-trip inspection needs a critical-failure override.">
          <div className="mx-auto w-full max-w-sm space-y-4">
            <div className="relative">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={overrideSearch}
                onChange={(e) => setOverrideSearch(e.target.value)}
                placeholder="Search by unit, VIN, or plate…"
                className="pl-9"
                aria-label="Search for a vehicle"
              />
            </div>
            {overrideSearch.trim() &&
              (overrideSearchResults.length === 0 ? (
                <EmptyState icon={SearchIcon} title="No matching vehicles" />
              ) : (
                <div className="space-y-2">
                  {overrideSearchResults.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setOverrideVehicleId(v.id)}
                      className="flex w-full items-center justify-between rounded-lg border border-border bg-card p-3 text-left text-sm shadow-sm transition-colors hover:bg-accent/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      <span className="font-semibold text-foreground">Unit {v.unit_number}</span>
                      <StatusBadge status={v.status} />
                    </button>
                  ))}
                </div>
              ))}
          </div>
        </PageContainer>
      );
    }
    if (!inspection && overrideInspectionLoading) {
      return (
        <PageContainer title="Supervisor Override">
          <p className="text-sm text-muted-foreground">Looking for a blocked inspection…</p>
        </PageContainer>
      );
    }
    if (!inspection && overrideInspection === null) {
      return (
        <PageContainer title="Supervisor Override">
          <EmptyState
            icon={ClipboardListIcon}
            title="No blocked inspection found"
            description="This vehicle doesn't have an in-progress pre-trip inspection waiting on an override."
            action={
              <button type="button" className="text-sm text-primary underline-offset-2 hover:underline" onClick={() => setOverrideVehicleId(null)}>
                Search another vehicle
              </button>
            }
          />
        </PageContainer>
      );
    }
    if (!inspection) {
      return (
        <PageContainer title="Supervisor Override">
          <p className="text-sm text-muted-foreground">Loading…</p>
        </PageContainer>
      );
    }
  }

  if (isDriver && assignmentLoading) {
    return (
      <PageContainer title="Pre-Trip Inspection">
        <p className="text-sm text-muted-foreground">Loading your vehicle…</p>
      </PageContainer>
    );
  }

  if (isDriver && !vehicle) {
    return (
      <PageContainer title="Pre-Trip Inspection">
        <EmptyState
          icon={GaugeIcon}
          title="No vehicle connected"
          description="Scan or select a vehicle before starting a pre-trip inspection."
          action={
            <Link to="/scan-vehicle" className="text-sm text-primary underline-offset-2 hover:underline">
              Scan a vehicle
            </Link>
          }
        />
      </PageContainer>
    );
  }

  if (!vehicle || !template) {
    return (
      <PageContainer title="Pre-Trip Inspection">
        <p className="text-sm text-muted-foreground">Loading inspection template…</p>
      </PageContainer>
    );
  }

  const { title, description } = PHASE_TITLES[phase];

  return (
    <PageContainer title={title} description={phase === "checklist" ? sections[sectionIndex]?.section : description}>
      {phase === "vehicle_confirm" && (
        <VehicleConfirmationStep
          vehicle={vehicle}
          driverProfile={profile}
          locationNote={locationNote}
          isStarting={startInspection.isPending}
          onContinue={() => void handleStartOrResume()}
        />
      )}

      {phase === "alerts" && <ExistingAlertsStep alerts={alerts} isLoading={alertsLoading} onBack={goBack} onContinue={goNext} />}

      {phase === "damage_review" && <ExistingDamageStep damage={damage} isLoading={damageLoading} onBack={goBack} onContinue={goNext} />}

      {phase === "starting_mileage" && mileageItem && (
        <NumericReadingStep
          item={mileageItem}
          response={responses.find((r) => r.template_item_id === mileageItem.id)}
          icon={<GaugeIcon className="size-6" />}
          unit="mi"
          min={0}
          isSaving={saveResponseMutation.isPending || updateReadings.isPending}
          onSave={(value) => handleSaveReading(mileageItem, value, "odometer")}
          onBack={goBack}
          onContinue={goNext}
        />
      )}

      {phase === "starting_engine_hours" && engineHoursItem && (
        <NumericReadingStep
          item={engineHoursItem}
          response={responses.find((r) => r.template_item_id === engineHoursItem.id)}
          icon={<GaugeIcon className="size-6" />}
          unit="hrs"
          min={0}
          isSaving={saveResponseMutation.isPending || updateReadings.isPending}
          onSave={(value) => handleSaveReading(engineHoursItem, value, "engineHours")}
          onBack={goBack}
          onContinue={goNext}
        />
      )}

      {phase === "fuel_level" && fuelItem && (
        <NumericReadingStep
          item={fuelItem}
          response={responses.find((r) => r.template_item_id === fuelItem.id)}
          icon={<GaugeIcon className="size-6" />}
          unit="%"
          min={0}
          max={100}
          helperText="Estimate as a percentage of a full tank."
          isSaving={saveResponseMutation.isPending}
          onSave={(value) => handleSaveReading(fuelItem, value, null)}
          onBack={goBack}
          onContinue={goNext}
        />
      )}

      {phase === "checklist" && sections[sectionIndex] && (
        <ChecklistSectionStep
          sectionName={sections[sectionIndex].section}
          sectionIndex={sectionIndex}
          sectionCount={sections.length}
          items={sections[sectionIndex].items}
          allItems={items}
          responses={responses}
          media={media}
          onSaveResponse={handleSaveResponse}
          onUploadPhoto={handleUploadItemPhoto}
          onBack={() => (sectionIndex > 0 ? setSectionIndex((i) => i - 1) : goBack())}
          onContinue={() => (sectionIndex < sections.length - 1 ? setSectionIndex((i) => i + 1) : goNext())}
          continueLabel={sectionIndex < sections.length - 1 ? "Next section" : "Continue to photos"}
        />
      )}

      {phase === "standard_photos" && <StandardPhotosStep media={media} onUpload={handleUploadStandardPhoto} onBack={goBack} onContinue={goNext} />}

      {phase === "defect_summary" && <DefectSummaryStep failingItems={failingItems} media={media} onBack={goBack} onContinue={goNext} />}

      {phase === "review" && inspection && (
        <ReviewStep
          vehicle={vehicle}
          inspection={inspection}
          sections={sections}
          responses={responses}
          photoSlotCount={new Set(media.filter((m) => m.photo_slot).map((m) => m.photo_slot)).size}
          itemPhotoCount={media.filter((m) => m.response_id).length}
          gps={gps}
          startedAt={inspection.started_at}
          onBack={goBack}
          onContinue={goNext}
        />
      )}

      {phase === "attestation" && (
        <AttestationStep
          driverName={profile ? displayName(profile) : "the driver"}
          vehicleUnit={vehicle.unit_number}
          attested={attested}
          onAttestedChange={setAttested}
          onSignatureChange={setSignatureDataUrl}
          hasSignature={!!signatureDataUrl}
          canOverride={canOverride}
          isCriticalBlock={isCriticalBlock}
          overrideReason={overrideReason}
          onOverrideReasonChange={setOverrideReason}
          errorMessage={submitError}
          isSubmitting={submitMutation.isPending}
          onBack={goBack}
          onSubmit={() => void handleSubmit()}
        />
      )}

      {phase === "success" && submitResult && (
        <SuccessStep vehicleUnit={vehicle.unit_number} status={submitResult.new_status === "flagged" ? "flagged" : "submitted"} overrideApplied={submitResult.override_applied} />
      )}
    </PageContainer>
  );
}

export { PreTripInspectionPage };
