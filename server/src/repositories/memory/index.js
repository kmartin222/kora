import { createInMemoryAuditLogRepository } from "./auditLogRepository.js";
import { createInMemoryDefectRepository } from "./defectRepository.js";
import { createInMemoryInspectionRepository } from "./inspectionRepository.js";
import { createInMemoryTemplateRepository } from "./templateRepository.js";
import { createInMemoryVehicleStatusRepository } from "./vehicleStatusRepository.js";
import { createInMemoryWorkOrderRepository } from "./workOrderRepository.js";

/** In-memory repository set with the exact same method surface as
 * repositories/mongoose — used by integration tests, and usable for local
 * development when no MongoDB connection is available. Never used for the
 * production entrypoint (src/index.js always wires up the real Mongoose
 * repositories). */
export function createInMemoryRepositories() {
  return {
    vehicleStatus: createInMemoryVehicleStatusRepository(),
    inspections: createInMemoryInspectionRepository(),
    defects: createInMemoryDefectRepository(),
    workOrders: createInMemoryWorkOrderRepository(),
    auditLogs: createInMemoryAuditLogRepository(),
    templates: createInMemoryTemplateRepository(),
  };
}
