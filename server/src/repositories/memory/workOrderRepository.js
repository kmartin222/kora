import { clone, nextId } from "./store.js";

export function createInMemoryWorkOrderRepository() {
  const byId = new Map();

  return {
    async create(data) {
      const now = new Date().toISOString();
      const doc = { status: "open", ...data, id: nextId(), createdAt: now, updatedAt: now };
      byId.set(doc.id, doc);
      return clone(doc);
    },

    async findById(id) {
      return clone(byId.get(id) ?? null);
    },

    async listByVehicle(vehicleId, { status } = {}) {
      return Array.from(byId.values())
        .filter((w) => w.vehicleId === vehicleId && (!status || w.status === status))
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .map(clone);
    },

    async update(id, patch) {
      const current = byId.get(id);
      if (!current) return null;
      const next = { ...current, ...patch, updatedAt: new Date().toISOString() };
      byId.set(id, next);
      return clone(next);
    },

    _reset() {
      byId.clear();
    },
  };
}
