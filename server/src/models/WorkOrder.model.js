import mongoose from "mongoose";
import { WORK_ORDER_STATUSES } from "../constants/statuses.js";

const { Schema } = mongoose;

const workOrderSchema = new Schema(
  {
    companyId: { type: String, required: true, index: true },
    vehicleId: { type: String, required: true, index: true },
    sourceInspectionId: { type: Schema.Types.ObjectId, ref: "Inspection", default: null },
    sourceItemId: { type: String, default: null },
    sourceDefectId: { type: Schema.Types.ObjectId, ref: "DefectReport", default: null },

    title: { type: String, required: true },
    description: { type: String, default: null },
    priority: { type: String, enum: ["low", "medium", "high", "critical"], default: "medium" },
    recommendedParts: { type: [String], default: [] },
    recommendAdditionalDiagnosis: { type: Boolean, default: false },

    status: { type: String, enum: WORK_ORDER_STATUSES, default: "open", index: true },
    createdBy: { type: String, required: true },
    assignedTo: { type: String, default: null },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export const WorkOrder = mongoose.model("WorkOrder", workOrderSchema);
