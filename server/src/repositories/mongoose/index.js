import { createAuditLogRepository } from "./auditLogRepository.js";
import { createDefectRepository } from "./defectRepository.js";
import { createInspectionRepository } from "./inspectionRepository.js";
import { createTemplateRepository } from "./templateRepository.js";
import { createVehicleStatusRepository } from "./vehicleStatusRepository.js";
import { createWorkOrderRepository } from "./workOrderRepository.js";

/** The real, MongoDB-backed repository set — requires an active mongoose
 * connection (see config/db.js). This is what src/index.js wires up for the
 * actual running server. */
export function createMongooseRepositories() {
  return {
    vehicleStatus: createVehicleStatusRepository(),
    inspections: createInspectionRepository(),
    defects: createDefectRepository(),
    workOrders: createWorkOrderRepository(),
    auditLogs: createAuditLogRepository(),
    templates: createTemplateRepository(),
  };
}
