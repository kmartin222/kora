import cors from "cors";
import express from "express";
import morgan from "morgan";
import { env } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { authRoutes } from "./routes/authRoutes.js";
import { createAuditLogRoutes } from "./routes/auditLogRoutes.js";
import { createDefectWorkOrderRoutes } from "./routes/defectWorkOrderRoutes.js";
import { createMechanicInspectionRoutes } from "./routes/mechanicInspectionRoutes.js";
import { createTemplateRoutes } from "./routes/templateRoutes.js";
import { createVehicleStatusRoutes } from "./routes/vehicleStatusRoutes.js";
import { createStatusService } from "./services/statusService.js";
import { createMechanicInspectionService } from "./services/mechanicInspectionService.js";
import { createDefectWorkOrderService } from "./services/defectWorkOrderService.js";

/**
 * Builds the Express app from an injected repository set. Production
 * (src/index.js) passes the real Mongoose-backed repositories; tests pass
 * the in-memory fakes from repositories/memory — same interface either
 * way, so this function (and everything it wires together) is exercised
 * identically in both.
 */
export function createApp(repos) {
  const statusService = createStatusService({ vehicleStatusRepo: repos.vehicleStatus, auditLogRepo: repos.auditLogs });
  const mechanicInspectionService = createMechanicInspectionService({
    inspectionRepo: repos.inspections,
    templateRepo: repos.templates,
    defectRepo: repos.defects,
    workOrderRepo: repos.workOrders,
    statusService,
    auditLogRepo: repos.auditLogs,
  });
  const defectWorkOrderService = createDefectWorkOrderService({
    defectRepo: repos.defects,
    workOrderRepo: repos.workOrders,
    auditLogRepo: repos.auditLogs,
  });

  const app = express();
  app.use(cors({ origin: env.corsOrigin }));
  app.use(express.json({ limit: "2mb" }));
  if (env.nodeEnv !== "test") app.use(morgan("dev"));

  app.get("/health", (req, res) => res.json({ ok: true }));

  app.use("/api/auth", authRoutes);
  app.use("/api/mechanic-inspections", createMechanicInspectionRoutes({ mechanicInspectionService }));
  app.use("/api/vehicles", createVehicleStatusRoutes({ statusService }));
  app.use("/api", createDefectWorkOrderRoutes({ defectWorkOrderService }));
  app.use("/api/inspection-templates", createTemplateRoutes({ templateRepo: repos.templates }));
  app.use("/api/audit-logs", createAuditLogRoutes({ auditLogRepo: repos.auditLogs }));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
