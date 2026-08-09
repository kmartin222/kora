import { Router } from "express";
import { asyncHandler } from "../middleware/errorHandler.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

export function createAuditLogRoutes({ auditLogRepo }) {
  const router = Router();
  router.use(requireAuth, requireRole("supervisor", "company_admin"));

  router.get(
    "/",
    asyncHandler(async (req, res) => {
      const { entityType, entityId, limit } = req.query;
      if (entityType && entityId) {
        const rows = await auditLogRepo.listByEntity(entityType, entityId);
        return res.json(rows.filter((r) => r.companyId === req.user.companyId));
      }
      const rows = await auditLogRepo.listByCompany(req.user.companyId, { limit: limit ? Number(limit) : undefined });
      res.json(rows);
    }),
  );

  return router;
}
