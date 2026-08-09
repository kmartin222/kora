import { clone, nextId } from "./store.js";

export function createInMemoryAuditLogRepository() {
  const all = [];

  return {
    async create(entry) {
      const doc = { ...entry, id: nextId(), createdAt: new Date().toISOString() };
      all.push(doc);
      return clone(doc);
    },

    async listByEntity(entityType, entityId) {
      return all
        .filter((e) => e.entityType === entityType && e.entityId === entityId)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .map(clone);
    },

    async listByCompany(companyId, { limit = 100 } = {}) {
      return all
        .filter((e) => e.companyId === companyId)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, limit)
        .map(clone);
    },

    _reset() {
      all.length = 0;
    },
  };
}
