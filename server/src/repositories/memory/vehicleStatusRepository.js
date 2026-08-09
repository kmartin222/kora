import { clone, nextId } from "./store.js";

/** In-memory stand-in for the Mongoose vehicleStatusRepository, used by
 * integration tests (and available for local dev without a MongoDB
 * connection) — same method surface, same behavior, no persistence. */
export function createInMemoryVehicleStatusRepository() {
  const byVehicleId = new Map();

  function defaults(vehicleId, companyId) {
    return {
      vehicleId,
      companyId,
      mechanicReadinessStatus: "not_inspected",
      driverPreTripStatus: "not_started",
      finalReleaseStatus: "not_eligible",
      restrictions: [],
      outOfServiceReason: null,
      lastMechanicInspectionId: null,
      lastDriverInspectionId: null,
      supervisorOverride: { active: false, supervisorId: null, reason: null, date: null, previousStatus: null, newStatus: null },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }

  return {
    async getOrCreate(vehicleId, companyId) {
      if (!byVehicleId.has(vehicleId)) {
        byVehicleId.set(vehicleId, defaults(vehicleId, companyId));
      }
      return clone(byVehicleId.get(vehicleId));
    },

    async get(vehicleId) {
      return clone(byVehicleId.get(vehicleId) ?? null);
    },

    async update(vehicleId, patch) {
      const current = byVehicleId.get(vehicleId) ?? defaults(vehicleId, patch.companyId ?? "unknown");
      const next = { ...current, ...patch, updatedAt: new Date().toISOString() };
      byVehicleId.set(vehicleId, next);
      return clone(next);
    },

    async addRestriction(vehicleId, restriction) {
      const current = byVehicleId.get(vehicleId) ?? defaults(vehicleId, restriction.companyId ?? "unknown");
      const next = {
        ...current,
        restrictions: [...current.restrictions, { ...restriction, _id: nextId() }],
        updatedAt: new Date().toISOString(),
      };
      byVehicleId.set(vehicleId, next);
      return clone(next);
    },

    async clearActiveRestrictions(vehicleId, clearedBy) {
      const current = byVehicleId.get(vehicleId);
      if (!current) return null;
      const next = {
        ...current,
        restrictions: current.restrictions.map((r) => (r.active ? { ...r, active: false, clearedBy, clearedAt: new Date().toISOString() } : r)),
        updatedAt: new Date().toISOString(),
      };
      byVehicleId.set(vehicleId, next);
      return clone(next);
    },

    async listByCompany(companyId) {
      return Array.from(byVehicleId.values())
        .filter((v) => v.companyId === companyId)
        .map(clone);
    },

    // test-only helper, not part of the repository interface real code relies on
    _reset() {
      byVehicleId.clear();
    },
  };
}
