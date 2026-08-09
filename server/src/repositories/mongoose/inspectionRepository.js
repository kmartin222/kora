import { Inspection } from "../../models/Inspection.model.js";
import { toPlain, toPlainList } from "../../utils/mongooseUtil.js";

export function createInspectionRepository() {
  return {
    async create(data) {
      const doc = await Inspection.create(data);
      return toPlain(doc);
    },

    async findById(id) {
      const doc = await Inspection.findById(id);
      return toPlain(doc);
    },

    async findDraft({ vehicleId, mechanicId }) {
      const doc = await Inspection.findOne({ vehicleId, mechanicId, status: "draft" }).sort({ startedAt: -1 });
      return toPlain(doc);
    },

    async update(id, patch) {
      const doc = await Inspection.findByIdAndUpdate(id, { $set: patch }, { new: true });
      return toPlain(doc);
    },

    async listByVehicle(vehicleId, { limit = 50 } = {}) {
      const docs = await Inspection.find({ vehicleId }).sort({ startedAt: -1 }).limit(limit);
      return toPlainList(docs);
    },
  };
}
