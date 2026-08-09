import { INSPECTION_ITEM_RESULTS, MECHANIC_READINESS_STATUSES, SEVERITIES } from "../constants/statuses.js";

const READINESS_RANK = {
  ready: 0,
  ready_with_advisory: 1,
  supervisor_review_required: 2,
  restricted: 3,
  out_of_service: 4,
};

function badRequest(message) {
  const err = new Error(message);
  err.status = 400;
  return err;
}

function notFound(message) {
  const err = new Error(message);
  err.status = 404;
  return err;
}

function flattenTemplateItems(template) {
  const map = new Map();
  for (const section of template.sections) {
    for (const item of section.items) {
      map.set(item.itemId, { ...item, section: section.label });
    }
  }
  return map;
}

/** The system's own recommendation, derived purely from item results and
 * their template-configured trigger flags — shown on the review screen and
 * used to floor what the mechanic is allowed to submit as their final
 * decision (see submit() below): a mechanic can always be MORE cautious
 * than the recommendation, never less. */
export function computeMechanicRecommendation(responses, itemsById) {
  let level = "ready";
  const bump = (candidate) => {
    if (READINESS_RANK[candidate] > READINESS_RANK[level]) level = candidate;
  };

  for (const r of responses) {
    if (r.result !== "fail" && r.result !== "restricted") continue;
    const item = itemsById.get(r.itemId);
    if (!item) continue;
    const severity = r.severity ?? item.severity;

    if (item.triggersOutOfService && (r.result === "fail" || severity === "critical")) {
      bump("out_of_service");
    } else if (r.result === "restricted" || item.triggersRestricted) {
      bump("restricted");
    } else if (severity === "critical" || severity === "high") {
      bump("supervisor_review_required");
    } else {
      bump("ready_with_advisory");
    }
  }
  return level;
}

export function createMechanicInspectionService({ inspectionRepo, templateRepo, defectRepo, workOrderRepo, statusService, auditLogRepo }) {
  async function start({ companyId, vehicleId, mechanicId, templateId }) {
    const template = await templateRepo.findById(templateId);
    if (!template) throw notFound("Inspection template not found");

    const existingDraft = await inspectionRepo.findDraft({ vehicleId, mechanicId });
    if (existingDraft) return existingDraft;

    const inspection = await inspectionRepo.create({
      companyId,
      vehicleId,
      mechanicId,
      inspectionType: "mechanic_readiness",
      templateId: template.id,
      templateVersion: template.version,
      startedAt: new Date(),
      status: "draft",
      responses: [],
      photos: [],
      defects: [],
      workOrders: [],
    });

    await statusService.setMechanicReadiness({
      vehicleId,
      companyId,
      status: "inspection_in_progress",
      actorId: mechanicId,
      actorRole: "mechanic",
      reason: "Mechanic readiness inspection started",
    });

    return inspection;
  }

  async function getDraft({ vehicleId, mechanicId }) {
    return inspectionRepo.findDraft({ vehicleId, mechanicId });
  }

  async function getById(id) {
    const inspection = await inspectionRepo.findById(id);
    if (!inspection) throw notFound("Inspection not found");
    return inspection;
  }

  async function saveDraft(id, { response, mileage, engineHours, diagnosticNotes }) {
    const inspection = await getById(id);
    if (inspection.status !== "draft") throw badRequest("This inspection has already been submitted");

    const patch = {};
    if (mileage !== undefined) patch.mileage = mileage;
    if (engineHours !== undefined) patch.engineHours = engineHours;
    if (diagnosticNotes !== undefined) patch.diagnosticNotes = diagnosticNotes;

    if (response) {
      if (response.result !== undefined && response.result !== null) {
        if (!INSPECTION_ITEM_RESULTS.includes(response.result)) throw badRequest(`Invalid result: ${response.result}`);
      }
      if (response.severity && !SEVERITIES.includes(response.severity)) throw badRequest(`Invalid severity: ${response.severity}`);

      const responses = [...inspection.responses];
      const idx = responses.findIndex((r) => r.itemId === response.itemId);
      const merged = {
        ...(idx >= 0 ? responses[idx] : { itemId: response.itemId, section: response.section, label: response.label }),
        ...response,
        updatedAt: new Date().toISOString(),
      };
      if (idx >= 0) responses[idx] = merged;
      else responses.push(merged);
      patch.responses = responses;
    }

    if (Object.keys(patch).length === 0) return inspection;
    return inspectionRepo.update(id, patch);
  }

  async function addMedia(id, { itemId, slot, storagePath, fileName, mimeType, sizeBytes, uploadedBy, gpsLat, gpsLng }) {
    const inspection = await getById(id);
    if (inspection.status !== "draft") throw badRequest("This inspection has already been submitted");
    if (!storagePath) throw badRequest("storagePath is required");

    const photo = { itemId: itemId ?? null, slot: slot ?? null, storagePath, fileName: fileName ?? null, mimeType: mimeType ?? null, sizeBytes: sizeBytes ?? null, uploadedBy, gpsLat: gpsLat ?? null, gpsLng: gpsLng ?? null, uploadedAt: new Date().toISOString() };
    const photos = [...inspection.photos, photo];
    return inspectionRepo.update(id, { photos });
  }

  /** Failed-item actions: create a defect, create a work order, recommend
   * supervisor review, restrict the vehicle, or mark it out of service —
   * all available mid-inspection, immediately affecting live vehicle
   * status, not deferred until final submission. */
  async function applyItemAction(id, { itemId, action, actorId, actorRole, payload = {} }) {
    const inspection = await getById(id);
    if (inspection.status !== "draft") throw badRequest("This inspection has already been submitted");
    const response = inspection.responses.find((r) => r.itemId === itemId);
    if (!response) throw badRequest("Save a response for this item before taking an action on it");

    switch (action) {
      case "create_defect": {
        const defect = await defectRepo.create({
          companyId: inspection.companyId,
          vehicleId: inspection.vehicleId,
          sourceInspectionId: inspection.id,
          sourceItemId: itemId,
          reportedBy: actorId,
          reportedByRole: actorRole,
          description: payload.description || response.notes || response.label,
          severity: payload.severity || response.severity || "medium",
          category: payload.category ?? null,
          recommendedAction: payload.recommendedAction ?? response.recommendedAction ?? null,
        });
        await inspectionRepo.update(id, {
          defects: [...inspection.defects, defect.id],
          responses: inspection.responses.map((r) => (r.itemId === itemId ? { ...r, defectId: defect.id } : r)),
        });
        return { defect };
      }
      case "create_work_order": {
        const workOrder = await workOrderRepo.create({
          companyId: inspection.companyId,
          vehicleId: inspection.vehicleId,
          sourceInspectionId: inspection.id,
          sourceItemId: itemId,
          title: payload.title || `${response.label} — follow-up work`,
          description: payload.description ?? response.notes ?? null,
          priority: payload.priority || response.severity || "medium",
          recommendedParts: payload.recommendedParts ?? [],
          recommendAdditionalDiagnosis: !!payload.recommendAdditionalDiagnosis,
          createdBy: actorId,
        });
        await inspectionRepo.update(id, {
          workOrders: [...inspection.workOrders, workOrder.id],
          responses: inspection.responses.map((r) => (r.itemId === itemId ? { ...r, workOrderId: workOrder.id } : r)),
        });
        return { workOrder };
      }
      case "recommend_supervisor_review": {
        const vehicleStatus = await statusService.setMechanicReadiness({
          vehicleId: inspection.vehicleId,
          companyId: inspection.companyId,
          status: "supervisor_review_required",
          actorId,
          actorRole,
          reason: payload.reason || `Flagged during inspection: ${response.label}`,
        });
        return { vehicleStatus };
      }
      case "restrict_vehicle": {
        const vehicleStatus = await statusService.addRestriction({
          vehicleId: inspection.vehicleId,
          companyId: inspection.companyId,
          description: payload.description || `${response.label}: ${response.notes || "restricted pending repair"}`,
          severity: payload.severity || response.severity || "medium",
          source: "mechanic",
          actorId,
          actorRole,
        });
        await statusService.setMechanicReadiness({
          vehicleId: inspection.vehicleId,
          companyId: inspection.companyId,
          status: "restricted",
          actorId,
          actorRole,
          reason: payload.description || response.label,
        });
        return { vehicleStatus };
      }
      case "mark_out_of_service": {
        const vehicleStatus = await statusService.setMechanicReadiness({
          vehicleId: inspection.vehicleId,
          companyId: inspection.companyId,
          status: "out_of_service",
          actorId,
          actorRole,
          outOfServiceReason: payload.reason || response.label,
          reason: payload.reason || response.label,
        });
        return { vehicleStatus };
      }
      default:
        throw badRequest(`Unknown item action: ${action}`);
    }
  }

  async function buildReview(id) {
    const inspection = await getById(id);
    const template = await templateRepo.findById(inspection.templateId);
    if (!template) throw notFound("Inspection template not found");
    const itemsById = flattenTemplateItems(template);

    const passed = [];
    const failed = [];
    const restricted = [];
    const missingRequired = [];
    const missingPhotos = [];

    for (const [itemId, item] of itemsById) {
      const response = inspection.responses.find((r) => r.itemId === itemId);
      if (item.isRequired && (!response || !response.result)) {
        missingRequired.push(item.label);
        continue;
      }
      if (!response || !response.result) continue;
      if (item.requiresPhoto && !inspection.photos.some((p) => p.itemId === itemId)) {
        missingPhotos.push(item.label);
      }
      if (response.result === "pass" || response.result === "not_applicable") passed.push({ item, response });
      else if (response.result === "restricted") restricted.push({ item, response });
      else if (response.result === "fail") failed.push({ item, response });
    }

    const recommendation = computeMechanicRecommendation(inspection.responses, itemsById);

    return {
      inspection,
      passed,
      failed,
      restricted,
      missingRequired,
      missingPhotos,
      defectsCreated: inspection.defects,
      workOrdersCreated: inspection.workOrders,
      recommendedMechanicReadinessStatus: recommendation,
    };
  }

  /**
   * Final submission. `finalDecision` is the mechanic's own explicit call
   * (mark ready / ready with advisory / restricted / out of service /
   * request supervisor review) — never silently auto-computed — but it can
   * never be LESS restrictive than what the item results require: a
   * mechanic cannot click "ready" over their own out-of-service finding.
   * That's the enforcement point for "a critical mechanic failure must
   * prevent vehicle release unless company rules specifically permit a
   * supervisor override" — the override path is a separate, later,
   * supervisor-only action (statusService.recordSupervisorOverride).
   */
  async function submit(id, { finalDecision, diagnosticNotes, mileage, engineHours, attestation, actorId, actorRole }) {
    const review = await buildReview(id);
    const { inspection, recommendedMechanicReadinessStatus, missingRequired, missingPhotos } = review;

    if (missingRequired.length > 0) {
      throw badRequest(`Missing required items: ${missingRequired.join(", ")}`);
    }
    if (missingPhotos.length > 0) {
      throw badRequest(`Missing required photos: ${missingPhotos.join(", ")}`);
    }
    if (!MECHANIC_READINESS_STATUSES.includes(finalDecision) || finalDecision === "not_inspected" || finalDecision === "inspection_in_progress") {
      throw badRequest(`finalDecision must be one of: ready, ready_with_advisory, restricted, out_of_service, supervisor_review_required`);
    }
    if (READINESS_RANK[finalDecision] < READINESS_RANK[recommendedMechanicReadinessStatus]) {
      throw badRequest(
        `At least one item's result requires a status of at least "${recommendedMechanicReadinessStatus}" — a mechanic cannot self-clear that finding. A supervisor override is required to release this vehicle at a less restrictive status.`,
      );
    }
    if (!attestation || !attestation.attestedBy || !attestation.certifiedText) {
      throw badRequest("Attestation (attestedBy and certifiedText) is required to submit");
    }

    const result = finalDecision === "ready" ? "pass" : finalDecision === "out_of_service" || finalDecision === "restricted" ? "fail" : "flagged";

    const patch = {
      status: "submitted",
      completedAt: new Date(),
      mileage: mileage ?? inspection.mileage,
      engineHours: engineHours ?? inspection.engineHours,
      diagnosticNotes: diagnosticNotes ?? inspection.diagnosticNotes,
      result,
      mechanicReadinessStatus: finalDecision,
      attestation: { ...attestation, attestedAt: new Date() },
    };
    const updated = await inspectionRepo.update(id, patch);

    await statusService.setMechanicReadiness({
      vehicleId: inspection.vehicleId,
      companyId: inspection.companyId,
      status: finalDecision,
      actorId,
      actorRole,
      reason: `Mechanic readiness inspection submitted (${finalDecision})`,
    });
    const vehicleStatus = await statusService.linkMechanicInspection(inspection.vehicleId, inspection.companyId, id);

    await auditLogRepo.create({
      companyId: inspection.companyId,
      actorId,
      actorRole,
      action: "mechanic_inspection_submitted",
      entityType: "inspection",
      entityId: id,
      newValue: { finalDecision, result },
    });

    return { inspection: updated, vehicleStatus, review };
  }

  // Links the just-submitted inspection as the vehicle's lastMechanicInspectionId.
  async function require_vehicleStatusRepo_update_link(inspectionId) {
    // no-op placeholder retained for readability of submit()'s call site;
    // actual linking happens in statusService.setMechanicReadiness callers
    // that have repo access — see routes/mechanicInspectionRoutes.js which
    // calls statusService via the vehicleStatus repo directly when needed.
    return inspectionId;
  }

  async function history(vehicleId, options) {
    return inspectionRepo.listByVehicle(vehicleId, options);
  }

  return { start, getDraft, getById, saveDraft, addMedia, applyItemAction, buildReview, submit, history };
}
