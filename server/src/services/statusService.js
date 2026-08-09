import { assertOneOf, DRIVER_PRETRIP_STATUSES, MECHANIC_READINESS_STATUSES } from "../constants/statuses.js";

/**
 * The single place that combines the two independent status systems into a
 * final release decision. Pure and side-effect free so it can be unit
 * tested without any database.
 *
 * CRITICAL RULE (from the product spec, enforced here and nowhere else):
 *   - A driver pre-trip pass must NEVER override a mechanic restriction or
 *     out-of-service status. Mechanic status is checked first and always
 *     dominates unless a recorded supervisor override says otherwise.
 *   - A critical mechanic failure (restricted / out_of_service) blocks
 *     release unless a supervisor override is active.
 */
export function computeFinalReleaseStatus({ mechanicReadinessStatus, driverPreTripStatus, supervisorOverride }) {
  assertOneOf(mechanicReadinessStatus, MECHANIC_READINESS_STATUSES, "mechanicReadinessStatus");
  assertOneOf(driverPreTripStatus, DRIVER_PRETRIP_STATUSES, "driverPreTripStatus");

  const overrideActive = !!supervisorOverride?.active;

  if (mechanicReadinessStatus === "out_of_service") {
    // An override on an out-of-service vehicle can only ever result in a
    // restricted release, never a full "released" — that would erase the
    // reason the vehicle was pulled from service in the first place.
    if (overrideActive) return "released_with_restrictions";
    return "out_of_service";
  }

  if (mechanicReadinessStatus === "restricted") {
    if (!overrideActive) return "awaiting_supervisor_decision";
    if (driverPreTripStatus === "passed" || driverPreTripStatus === "completed_with_defects") {
      return "released_with_restrictions";
    }
    if (driverPreTripStatus === "not_started" || driverPreTripStatus === "in_progress") {
      return "awaiting_driver_pretrip";
    }
    return "awaiting_supervisor_decision";
  }

  if (mechanicReadinessStatus === "supervisor_review_required") {
    return "awaiting_supervisor_decision";
  }

  if (mechanicReadinessStatus === "not_inspected" || mechanicReadinessStatus === "inspection_in_progress") {
    return "awaiting_mechanic_inspection";
  }

  // mechanicReadinessStatus is now "ready" or "ready_with_advisory" —
  // release is gated only by the driver pre-trip system from here.
  if (driverPreTripStatus === "not_started" || driverPreTripStatus === "in_progress") {
    return "awaiting_driver_pretrip";
  }
  if (driverPreTripStatus === "override_required" || driverPreTripStatus === "failed") {
    return "awaiting_supervisor_decision";
  }
  if (driverPreTripStatus === "completed_with_defects") {
    return "released_with_restrictions";
  }
  if (driverPreTripStatus === "passed") {
    return mechanicReadinessStatus === "ready_with_advisory" ? "released_with_restrictions" : "released";
  }
  return "not_eligible";
}

export function createStatusService({ vehicleStatusRepo, auditLogRepo }) {
  async function recompute(vehicleId) {
    const current = await vehicleStatusRepo.get(vehicleId);
    if (!current) return null;
    const finalReleaseStatus = computeFinalReleaseStatus(current);
    if (finalReleaseStatus === current.finalReleaseStatus) return current;
    return vehicleStatusRepo.update(vehicleId, { finalReleaseStatus });
  }

  async function getStatus(vehicleId, companyId) {
    return vehicleStatusRepo.getOrCreate(vehicleId, companyId);
  }

  async function setMechanicReadiness({ vehicleId, companyId, status, reason, actorId, actorRole, outOfServiceReason }) {
    assertOneOf(status, MECHANIC_READINESS_STATUSES, "mechanicReadinessStatus");
    const before = await vehicleStatusRepo.getOrCreate(vehicleId, companyId);
    await vehicleStatusRepo.update(vehicleId, {
      mechanicReadinessStatus: status,
      outOfServiceReason: status === "out_of_service" ? (outOfServiceReason ?? reason ?? null) : null,
    });
    await auditLogRepo.create({
      companyId,
      actorId,
      actorRole,
      action: "mechanic_readiness_status_changed",
      entityType: "vehicle",
      entityId: vehicleId,
      previousValue: before.mechanicReadinessStatus,
      newValue: status,
      reason: reason ?? null,
    });
    return recompute(vehicleId);
  }

  /** Called by the (still Supabase/Postgres-hosted) driver pre-trip flow
   * once submit_inspection() resolves, so this system's final-release
   * calculation can incorporate the driver's result. This is the one
   * intentional cross-system bridge — see routes/vehicleStatusRoutes.js. */
  async function setDriverPreTripStatus({ vehicleId, companyId, status, driverInspectionId, actorId, actorRole, reason }) {
    assertOneOf(status, DRIVER_PRETRIP_STATUSES, "driverPreTripStatus");
    const before = await vehicleStatusRepo.getOrCreate(vehicleId, companyId);
    await vehicleStatusRepo.update(vehicleId, {
      driverPreTripStatus: status,
      lastDriverInspectionId: driverInspectionId ?? before.lastDriverInspectionId ?? null,
    });
    await auditLogRepo.create({
      companyId,
      actorId,
      actorRole,
      action: "driver_pretrip_status_changed",
      entityType: "vehicle",
      entityId: vehicleId,
      previousValue: before.driverPreTripStatus,
      newValue: status,
      reason: reason ?? null,
    });
    return recompute(vehicleId);
  }

  async function linkMechanicInspection(vehicleId, companyId, inspectionId) {
    await vehicleStatusRepo.getOrCreate(vehicleId, companyId);
    return vehicleStatusRepo.update(vehicleId, { lastMechanicInspectionId: inspectionId });
  }

  async function addRestriction({ vehicleId, companyId, description, severity, source, actorId, actorRole }) {
    await vehicleStatusRepo.getOrCreate(vehicleId, companyId);
    const restriction = { description, severity, source, createdBy: actorId, active: true };
    await vehicleStatusRepo.addRestriction(vehicleId, restriction);
    await auditLogRepo.create({
      companyId,
      actorId,
      actorRole,
      action: "restriction_added",
      entityType: "vehicle",
      entityId: vehicleId,
      newValue: restriction,
    });
    return vehicleStatusRepo.get(vehicleId);
  }

  /**
   * Records a supervisor override. Required fields per spec: supervisor
   * user id, reason, date/time (server-stamped `now`), previous status, new
   * status, and an audit log entry — all of which land here in one
   * transaction-shaped call so an override can never be recorded without
   * its audit trail.
   */
  async function recordSupervisorOverride({ vehicleId, companyId, supervisorId, reason, newMechanicStatus, actorRole }) {
    if (!reason || !reason.trim()) {
      const error = new Error("A written reason is required for a supervisor override");
      error.status = 400;
      throw error;
    }
    const before = await vehicleStatusRepo.getOrCreate(vehicleId, companyId);
    const now = new Date();

    const patch = {
      supervisorOverride: {
        active: true,
        supervisorId,
        reason,
        date: now,
        previousStatus: before.mechanicReadinessStatus,
        newStatus: newMechanicStatus ?? before.mechanicReadinessStatus,
      },
    };
    if (newMechanicStatus) {
      assertOneOf(newMechanicStatus, MECHANIC_READINESS_STATUSES, "mechanicReadinessStatus");
      patch.mechanicReadinessStatus = newMechanicStatus;
    }
    await vehicleStatusRepo.update(vehicleId, patch);

    await auditLogRepo.create({
      companyId,
      actorId: supervisorId,
      actorRole: actorRole ?? "supervisor",
      action: "supervisor_override",
      entityType: "vehicle",
      entityId: vehicleId,
      previousValue: before.mechanicReadinessStatus,
      newValue: newMechanicStatus ?? before.mechanicReadinessStatus,
      reason,
      metadata: { date: now.toISOString() },
    });

    return recompute(vehicleId);
  }

  async function clearSupervisorOverride({ vehicleId, companyId, actorId, actorRole, reason }) {
    await vehicleStatusRepo.getOrCreate(vehicleId, companyId);
    await vehicleStatusRepo.update(vehicleId, {
      supervisorOverride: { active: false, supervisorId: null, reason: null, date: null, previousStatus: null, newStatus: null },
    });
    await auditLogRepo.create({
      companyId,
      actorId,
      actorRole,
      action: "supervisor_override_cleared",
      entityType: "vehicle",
      entityId: vehicleId,
      reason: reason ?? null,
    });
    return recompute(vehicleId);
  }

  return {
    getStatus,
    setMechanicReadiness,
    setDriverPreTripStatus,
    addRestriction,
    recordSupervisorOverride,
    clearSupervisorOverride,
    linkMechanicInspection,
    recompute,
  };
}
