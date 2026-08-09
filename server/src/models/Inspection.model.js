import mongoose from "mongoose";
import { INSPECTION_ITEM_RESULTS, INSPECTION_STATUSES, MECHANIC_READINESS_STATUSES, SEVERITIES } from "../constants/statuses.js";

const { Schema } = mongoose;

const photoSchema = new Schema(
  {
    storagePath: { type: String, required: true },
    fileName: { type: String, default: null },
    mimeType: { type: String, default: null },
    sizeBytes: { type: Number, default: null },
    itemId: { type: String, default: null },
    slot: { type: String, default: null },
    uploadedBy: { type: String, required: true },
    uploadedAt: { type: Date, default: Date.now },
    gpsLat: { type: Number, default: null },
    gpsLng: { type: Number, default: null },
  },
  { _id: true },
);

const responseSchema = new Schema(
  {
    itemId: { type: String, required: true },
    section: { type: String, required: true },
    label: { type: String, required: true },
    result: { type: String, enum: INSPECTION_ITEM_RESULTS, default: null },
    notes: { type: String, default: null },
    diagnosticNotes: { type: String, default: null },
    severity: { type: String, enum: SEVERITIES, default: null },
    recommendedAction: { type: String, default: null },
    photoIds: { type: [Schema.Types.ObjectId], default: [] },
    defectId: { type: Schema.Types.ObjectId, ref: "DefectReport", default: null },
    workOrderId: { type: Schema.Types.ObjectId, ref: "WorkOrder", default: null },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const attestationSchema = new Schema(
  {
    attestedBy: { type: String, default: null },
    attestedAt: { type: Date, default: null },
    signatureData: { type: String, default: null },
    certifiedText: { type: String, default: null },
  },
  { _id: false },
);

const inspectionSchema = new Schema(
  {
    companyId: { type: String, required: true, index: true },
    vehicleId: { type: String, required: true, index: true },
    mechanicId: { type: String, required: true },
    inspectionType: { type: String, default: "mechanic_readiness" },
    templateId: { type: Schema.Types.ObjectId, ref: "InspectionTemplate", required: true },
    templateVersion: { type: Number, required: true },

    startedAt: { type: Date, default: Date.now },
    completedAt: { type: Date, default: null },

    mileage: { type: Number, default: null },
    engineHours: { type: Number, default: null },

    responses: { type: [responseSchema], default: [] },
    diagnosticNotes: { type: String, default: null },
    photos: { type: [photoSchema], default: [] },

    defects: { type: [Schema.Types.ObjectId], ref: "DefectReport", default: [] },
    workOrders: { type: [Schema.Types.ObjectId], ref: "WorkOrder", default: [] },

    // Coarse pass/fail summary of this specific inspection document.
    result: { type: String, enum: ["pass", "fail", "flagged"], default: null },
    // The specific readiness recommendation this inspection produced —
    // distinct from the vehicle's live VehicleStatus.mechanicReadinessStatus,
    // which can move again after this inspection (e.g. a later supervisor
    // override) without rewriting this historical record.
    mechanicReadinessStatus: { type: String, enum: MECHANIC_READINESS_STATUSES, default: null },

    attestation: { type: attestationSchema, default: () => ({}) },

    status: { type: String, enum: INSPECTION_STATUSES, default: "draft", index: true },
  },
  { timestamps: true },
);

inspectionSchema.index({ vehicleId: 1, mechanicId: 1, status: 1 });

export const Inspection = mongoose.model("Inspection", inspectionSchema);
