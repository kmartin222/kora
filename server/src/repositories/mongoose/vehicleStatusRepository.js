import { VehicleStatus } from "../../models/VehicleStatus.model.js";
import { toPlain } from "../../utils/mongooseUtil.js";

export function createVehicleStatusRepository() {
  return {
    async getOrCreate(vehicleId, companyId) {
      const doc = await VehicleStatus.findOneAndUpdate(
        { vehicleId },
        { $setOnInsert: { vehicleId, companyId } },
        { new: true, upsert: true },
      );
      return toPlain(doc);
    },

    async get(vehicleId) {
      const doc = await VehicleStatus.findOne({ vehicleId });
      return toPlain(doc);
    },

    async update(vehicleId, patch) {
      const doc = await VehicleStatus.findOneAndUpdate({ vehicleId }, { $set: patch }, { new: true });
      return toPlain(doc);
    },

    async addRestriction(vehicleId, restriction) {
      const doc = await VehicleStatus.findOneAndUpdate(
        { vehicleId },
        { $push: { restrictions: restriction } },
        { new: true },
      );
      return toPlain(doc);
    },

    async clearActiveRestrictions(vehicleId, clearedBy) {
      const doc = await VehicleStatus.findOneAndUpdate(
        { vehicleId },
        {
          $set: {
            "restrictions.$[el].active": false,
            "restrictions.$[el].clearedBy": clearedBy,
            "restrictions.$[el].clearedAt": new Date(),
          },
        },
        { new: true, arrayFilters: [{ "el.active": true }] },
      );
      return toPlain(doc);
    },

    async listByCompany(companyId) {
      const docs = await VehicleStatus.find({ companyId }).sort({ updatedAt: -1 });
      return docs.map(toPlain);
    },
  };
}
