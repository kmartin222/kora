import { clone, nextId } from "./store.js";

export function createInMemoryTemplateRepository() {
  const byId = new Map();

  return {
    async create(data) {
      const now = new Date().toISOString();
      const doc = { companyId: null, version: 1, isActive: true, ...data, id: nextId(), createdAt: now, updatedAt: now };
      byId.set(doc.id, doc);
      return clone(doc);
    },

    async findById(id) {
      return clone(byId.get(id) ?? null);
    },

    async findActive({ companyId, category }) {
      const candidates = Array.from(byId.values()).filter((t) => t.category === category && t.isActive);
      const companyOwned = candidates.find((t) => t.companyId === companyId);
      const platformDefault = candidates.find((t) => t.companyId === null);
      return clone(companyOwned ?? platformDefault ?? null);
    },

    async listAll() {
      return Array.from(byId.values()).map(clone);
    },

    _reset() {
      byId.clear();
    },
  };
}
