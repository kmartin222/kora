import { Router } from "express";
import { asyncHandler } from "../middleware/errorHandler.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const MECHANIC_ROLES = ["mechanic", "supervisor", "company_admin"];

function forbiddenUnlessOwnerOrPrivileged(req, inspection) {
  const privileged = req.user.role === "supervisor" || req.user.role === "company_admin";
  if (inspection.companyId !== req.user.companyId) {
    const err = new Error("This inspection belongs to a different company");
    err.status = 403;
    throw err;
  }
  if (!privileged && inspection.mechanicId !== req.user.id) {
    const err = new Error("Only the inspecting mechanic or a supervisor can modify this inspection");
    err.status = 403;
    throw err;
  }
}

export function createMechanicInspectionRoutes({ mechanicInspectionService }) {
  const router = Router();
  router.use(requireAuth);

  router.post(
    "/start",
    requireRole(...MECHANIC_ROLES),
    asyncHandler(async (req, res) => {
      const { vehicleId, templateId } = req.body;
      if (!vehicleId || !templateId) return res.status(400).json({ error: "vehicleId and templateId are required" });
      const inspection = await mechanicInspectionService.start({
        companyId: req.user.companyId,
        vehicleId,
        mechanicId: req.user.id,
        templateId,
      });
      res.status(201).json(inspection);
    }),
  );

  router.get(
    "/draft",
    requireRole(...MECHANIC_ROLES),
    asyncHandler(async (req, res) => {
      const { vehicleId } = req.query;
      if (!vehicleId) return res.status(400).json({ error: "vehicleId is required" });
      const draft = await mechanicInspectionService.getDraft({ vehicleId, mechanicId: req.user.id });
      res.json(draft);
    }),
  );

  router.get(
    "/history",
    asyncHandler(async (req, res) => {
      const { vehicleId, limit } = req.query;
      if (!vehicleId) return res.status(400).json({ error: "vehicleId is required" });
      const rows = await mechanicInspectionService.history(vehicleId, { limit: limit ? Number(limit) : undefined });
      res.json(rows.filter((r) => r.companyId === req.user.companyId));
    }),
  );

  router.get(
    "/:id",
    asyncHandler(async (req, res) => {
      const inspection = await mechanicInspectionService.getById(req.params.id);
      if (inspection.companyId !== req.user.companyId) return res.status(403).json({ error: "This inspection belongs to a different company" });
      res.json(inspection);
    }),
  );

  router.get(
    "/:id/review",
    asyncHandler(async (req, res) => {
      const review = await mechanicInspectionService.buildReview(req.params.id);
      forbiddenUnlessOwnerOrPrivileged(req, review.inspection);
      res.json(review);
    }),
  );

  router.patch(
    "/:id/draft",
    requireRole(...MECHANIC_ROLES),
    asyncHandler(async (req, res) => {
      const inspection = await mechanicInspectionService.getById(req.params.id);
      forbiddenUnlessOwnerOrPrivileged(req, inspection);
      const updated = await mechanicInspectionService.saveDraft(req.params.id, req.body);
      res.json(updated);
    }),
  );

  router.post(
    "/:id/media",
    requireRole(...MECHANIC_ROLES),
    asyncHandler(async (req, res) => {
      const inspection = await mechanicInspectionService.getById(req.params.id);
      forbiddenUnlessOwnerOrPrivileged(req, inspection);
      const updated = await mechanicInspectionService.addMedia(req.params.id, { ...req.body, uploadedBy: req.user.id });
      res.status(201).json(updated);
    }),
  );

  router.post(
    "/:id/item-actions",
    requireRole(...MECHANIC_ROLES),
    asyncHandler(async (req, res) => {
      const inspection = await mechanicInspectionService.getById(req.params.id);
      forbiddenUnlessOwnerOrPrivileged(req, inspection);
      const result = await mechanicInspectionService.applyItemAction(req.params.id, {
        ...req.body,
        actorId: req.user.id,
        actorRole: req.user.role,
      });
      res.status(201).json(result);
    }),
  );

  router.post(
    "/:id/submit",
    requireRole(...MECHANIC_ROLES),
    asyncHandler(async (req, res) => {
      const inspection = await mechanicInspectionService.getById(req.params.id);
      forbiddenUnlessOwnerOrPrivileged(req, inspection);
      const result = await mechanicInspectionService.submit(req.params.id, {
        ...req.body,
        actorId: req.user.id,
        actorRole: req.user.role,
      });
      res.json(result);
    }),
  );

  return router;
}
