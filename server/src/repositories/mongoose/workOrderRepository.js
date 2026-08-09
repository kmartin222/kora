import { WorkOrder } from "../../models/WorkOrder.model.js";
import { toPlain, toPlainList } from "../../utils/mongooseUtil.js";

export function createWorkOrderRepository() {
  return {
    async create(data) {
      const doc = await WorkOrder.create(data);
      return toPlain(doc);
    },

    async findById(id) {
      const doc = await WorkOrder.findById(id);
      return toPlain(doc);
    },

    async listByVehicle(vehicleId, { status } = {}) {
      const query = { vehicleId };
      if (status) query.status = status;
      const docs = await WorkOrder.find(query).sort({ createdAt: -1 });
      return toPlainList(docs);
    },

    async update(id, patch) {
      const doc = await WorkOrder.findByIdAndUpdate(id, { $set: patch }, { new: true });
      return toPlain(doc);
    },
  };
}
