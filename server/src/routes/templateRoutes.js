import { Router } from "express";
import { asyncHandler } from "../middleware/errorHandler.js";
import { requireAuth } from "../middleware/auth.js";

export function createTemplateRoutes({ templateRepo }) {
  const router = Router();
  router.use(requireAuth);

  router.get(
    "/active",
    asyncHandler(async (req, res) => {
      const category = req.query.category || "mechanic_readiness";
      const template = await templateRepo.findActive({ companyId: req.user.companyId, category });
      if (!template) return res.status(404).json({ error: `No active "${category}" template found` });
      res.json(template);
    }),
  );

  return router;
}
