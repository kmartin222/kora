import mongoose from "mongoose";
import { DEFECT_STATUSES, SEVERITIES } from "../constants/statuses.js";

const { Schema } = mongoose;

const defectReportSchema = new Schema(
  {
    companyId: { type: String, required: true, index: true },
    vehicleId: { type: String, required: true, index: true },
    sourceInspectionId: { type: Schema.Types.ObjectId, ref: "Inspection", default: null },
    sourceItemId: { type: String, default: null },
    reportedBy: { type: String, required: true },
    reportedByRole: { type: String, default: null },

    description: { type: String, required: true },
    severity: { type: String, enum: SEVERITIES, required: true },
    category: { type: String, default: null },
    recommendedAction: { type: String, default: null },
    photoIds: { type: [Schema.Types.ObjectId], default: [] },

    status: { type: String, enum: DEFECT_STATUSES, default: "open", index: true },
    resolvedAt: { type: Date, default: null },
    resolvedBy: { type: String, default: null },
    resolutionNotes: { type: String, default: null },
  },
  { timestamps: true },
);

export const DefectReport = mongoose.model("DefectReport", defectReportSchema);
