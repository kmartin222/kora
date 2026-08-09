import { Router } from "express";
import { asyncHandler } from "../middleware/errorHandler.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

export function createDefectWorkOrderRoutes({ defectWorkOrderService }) {
  const router = Router();
  router.use(requireAuth);

  router.get(
    "/defects",
    asyncHandler(async (req, res) => {
      const { vehicleId, status } = req.query;
      if (!vehicleId) return res.status(400).json({ error: "vehicleId is required" });
      const rows = await defectWorkOrderService.listDefects(vehicleId, { status });
      res.json(rows.filter((r) => r.companyId === req.user.companyId));
    }),
  );

  router.post(
    "/defects",
    requireRole("mechanic", "supervisor", "company_admin"),
    asyncHandler(async (req, res) => {
      const { vehicleId, description, severity } = req.body;
      if (!vehicleId || !description || !severity) {
        return res.status(400).json({ error: "vehicleId, description, and severity are required" });
      }
      const defect = await defectWorkOrderService.createDefect({
        ...req.body,
        companyId: req.user.companyId,
        actorId: req.user.id,
        actorRole: req.user.role,
      });
      res.status(201).json(defect);
    }),
  );

  router.get(
    "/work-orders",
    asyncHandler(async (req, res) => {
      const { vehicleId, status } = req.query;
      if (!vehicleId) return res.status(400).json({ error: "vehicleId is required" });
      const rows = await defectWorkOrderService.listWorkOrders(vehicleId, { status });
      res.json(rows.filter((r) => r.companyId === req.user.companyId));
    }),
  );

  router.post(
    "/work-orders",
    requireRole("mechanic", "supervisor", "company_admin"),
    asyncHandler(async (req, res) => {
      const { vehicleId, title } = req.body;
      if (!vehicleId || !title) return res.status(400).json({ error: "vehicleId and title are required" });
      const workOrder = await defectWorkOrderService.createWorkOrder({
        ...req.body,
        companyId: req.user.companyId,
        actorId: req.user.id,
        actorRole: req.user.role,
      });
      res.status(201).json(workOrder);
    }),
  );

  return router;
}
