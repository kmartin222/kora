import { clone, nextId } from "./store.js";

export function createInMemoryInspectionRepository() {
  const byId = new Map();

  return {
    async create(data) {
      const now = new Date().toISOString();
      const doc = { ...data, id: nextId(), createdAt: now, updatedAt: now };
      byId.set(doc.id, doc);
      return clone(doc);
    },

    async findById(id) {
      return clone(byId.get(id) ?? null);
    },

    async findDraft({ vehicleId, mechanicId }) {
      const matches = Array.from(byId.values())
        .filter((i) => i.vehicleId === vehicleId && i.mechanicId === mechanicId && i.status === "draft")
        .sort((a, b) => new Date(b.startedAt) - new Date(a.startedAt));
      return clone(matches[0] ?? null);
    },

    async update(id, patch) {
      const current = byId.get(id);
      if (!current) return null;
      const next = { ...current, ...patch, updatedAt: new Date().toISOString() };
      byId.set(id, next);
      return clone(next);
    },

    async listByVehicle(vehicleId, { limit = 50 } = {}) {
      return Array.from(byId.values())
        .filter((i) => i.vehicleId === vehicleId)
        .sort((a, b) => new Date(b.startedAt) - new Date(a.startedAt))
        .slice(0, limit)
        .map(clone);
    },

    _reset() {
      byId.clear();
    },
  };
}
