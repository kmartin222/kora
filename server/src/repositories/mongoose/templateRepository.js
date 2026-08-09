import { InspectionTemplate } from "../../models/InspectionTemplate.model.js";
import { toPlain, toPlainList } from "../../utils/mongooseUtil.js";

export function createTemplateRepository() {
  return {
    async create(data) {
      const doc = await InspectionTemplate.create(data);
      return toPlain(doc);
    },

    async findById(id) {
      const doc = await InspectionTemplate.findById(id);
      return toPlain(doc);
    },

    /** Company-owned active template wins over the platform default. */
    async findActive({ companyId, category }) {
      const docs = await InspectionTemplate.find({
        category,
        isActive: true,
        $or: [{ companyId }, { companyId: null }],
      });
      const plain = toPlainList(docs);
      return plain.find((t) => t.companyId === companyId) ?? plain.find((t) => t.companyId === null) ?? null;
    },

    async listAll() {
      const docs = await InspectionTemplate.find({});
      return toPlainList(docs);
    },
  };
}
