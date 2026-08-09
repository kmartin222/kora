import { AuditLog } from "../../models/AuditLog.model.js";
import { toPlain, toPlainList } from "../../utils/mongooseUtil.js";

export function createAuditLogRepository() {
  return {
    async create(entry) {
      const doc = await AuditLog.create(entry);
      return toPlain(doc);
    },

    async listByEntity(entityType, entityId) {
      const docs = await AuditLog.find({ entityType, entityId }).sort({ createdAt: -1 });
      return toPlainList(docs);
    },

    async listByCompany(companyId, { limit = 100 } = {}) {
      const docs = await AuditLog.find({ companyId }).sort({ createdAt: -1 }).limit(limit);
      return toPlainList(docs);
    },
  };
}
