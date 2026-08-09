import { Router } from "express";
import { asyncHandler } from "../middleware/errorHandler.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

function assertSameCompany(req, doc) {
  if (doc && doc.companyId !== req.user.companyId) {
    const err = new Error("This vehicle's status belongs to a different company");
    err.status = 403;
    throw err;
  }
}

export function createVehicleStatusRoutes({ statusService }) {
  const router = Router();
  router.use(requireAuth);

  router.get(
    "/:vehicleId/status",
    asyncHandler(async (req, res) => {
      const status = await statusService.getStatus(req.params.vehicleId, req.user.companyId);
      assertSameCompany(req, status);
      res.json(status);
    }),
  );

  /**
   * Sync point from the (still Postgres/Supabase-hosted) driver pre-trip
   * flow: called by the frontend right after submit_inspection() succeeds,
   * so this system's final-release calculation can incorporate the
   * driver's result without the two systems being merged into one.
   */
  router.patch(
    "/:vehicleId/driver-pretrip-status",
    requireRole("driver", "supervisor", "company_admin"),
    asyncHandler(async (req, res) => {
      const { status, driverInspectionId, reason } = req.body;
      if (!status) return res.status(400).json({ error: "status is required" });
      const existing = await statusService.getStatus(req.params.vehicleId, req.user.companyId);
      assertSameCompany(req, existing);
      const updated = await statusService.setDriverPreTripStatus({
        vehicleId: req.params.vehicleId,
        companyId: req.user.companyId,
        status,
        driverInspectionId,
        reason,
        actorId: req.user.id,
        actorRole: req.user.role,
      });
      res.json(updated);
    }),
  );

  router.patch(
    "/:vehicleId/mechanic-readiness",
    requireRole("mechanic", "supervisor", "company_admin"),
    asyncHandler(async (req, res) => {
      const { status, reason, outOfServiceReason } = req.body;
      if (!status) return res.status(400).json({ error: "status is required" });
      const existing = await statusService.getStatus(req.params.vehicleId, req.user.companyId);
      assertSameCompany(req, existing);
      const updated = await statusService.setMechanicReadiness({
        vehicleId: req.params.vehicleId,
        companyId: req.user.companyId,
        status,
        reason,
        outOfServiceReason,
        actorId: req.user.id,
        actorRole: req.user.role,
      });
      res.json(updated);
    }),
  );

  router.post(
    "/:vehicleId/restrictions",
    requireRole("mechanic", "supervisor", "company_admin"),
    asyncHandler(async (req, res) => {
      const { description, severity } = req.body;
      if (!description) return res.status(400).json({ error: "description is required" });
      const existing = await statusService.getStatus(req.params.vehicleId, req.user.companyId);
      assertSameCompany(req, existing);
      const updated = await statusService.addRestriction({
        vehicleId: req.params.vehicleId,
        companyId: req.user.companyId,
        description,
        severity: severity || "medium",
        source: req.user.role === "mechanic" ? "mechanic" : "supervisor",
        actorId: req.user.id,
        actorRole: req.user.role,
      });
      res.status(201).json(updated);
    }),
  );

  /**
   * Supervisor overrides — the one place a critical mechanic finding can be
   * released past. Requires supervisor id (from the auth token), a written
   * reason, previous/new status, and produces an audit log entry; see
   * statusService.recordSupervisorOverride().
   */
  router.post(
    "/:vehicleId/supervisor-override",
    requireRole("supervisor", "company_admin"),
    asyncHandler(async (req, res) => {
      const { reason, newMechanicStatus } = req.body;
      if (!reason || !reason.trim()) return res.status(400).json({ error: "A written reason is required" });
      const existing = await statusService.getStatus(req.params.vehicleId, req.user.companyId);
      assertSameCompany(req, existing);
      const updated = await statusService.recordSupervisorOverride({
        vehicleId: req.params.vehicleId,
        companyId: req.user.companyId,
        supervisorId: req.user.id,
        actorRole: req.user.role,
        reason,
        newMechanicStatus,
      });
      res.status(201).json(updated);
    }),
  );

  router.delete(
    "/:vehicleId/supervisor-override",
    requireRole("supervisor", "company_admin"),
    asyncHandler(async (req, res) => {
      const existing = await statusService.getStatus(req.params.vehicleId, req.user.companyId);
      assertSameCompany(req, existing);
      const updated = await statusService.clearSupervisorOverride({
        vehicleId: req.params.vehicleId,
        companyId: req.user.companyId,
        actorId: req.user.id,
        actorRole: req.user.role,
        reason: req.body?.reason,
      });
      res.json(updated);
    }),
  );

  return router;
}
