import { DefectReport } from "../../models/DefectReport.model.js";
import { toPlain, toPlainList } from "../../utils/mongooseUtil.js";

export function createDefectRepository() {
  return {
    async create(data) {
      const doc = await DefectReport.create(data);
      return toPlain(doc);
    },

    async findById(id) {
      const doc = await DefectReport.findById(id);
      return toPlain(doc);
    },

    async listByVehicle(vehicleId, { status } = {}) {
      const query = { vehicleId };
      if (status) query.status = status;
      const docs = await DefectReport.find(query).sort({ createdAt: -1 });
      return toPlainList(docs);
    },

    async update(id, patch) {
      const doc = await DefectReport.findByIdAndUpdate(id, { $set: patch }, { new: true });
      return toPlain(doc);
    },
  };
}
