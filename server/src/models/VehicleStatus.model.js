import mongoose from "mongoose";
import {
  DRIVER_PRETRIP_STATUSES,
  FINAL_RELEASE_STATUSES,
  MECHANIC_READINESS_STATUSES,
} from "../constants/statuses.js";

const { Schema } = mongoose;

// This is NOT vehicle master data (unit number, VIN, make/model, etc. still
// live in the existing Postgres `vehicles` table — out of scope for this
// migration per the "don't stop the current feature to rewrite the whole
// project" instruction). This model owns exactly the three release-related
// status systems and the restrictions/out-of-service state that drives
// them, keyed by the Postgres vehicle UUID (stored as an opaque string —
// Mongo has no foreign key to it).
const restrictionSchema = new Schema(
  {
    description: { type: String, required: true },
    source: { type: String, enum: ["mechanic", "supervisor"], required: true },
    severity: { type: String, enum: ["low", "medium", "high", "critical"], default: "medium" },
    createdBy: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
    active: { type: Boolean, default: true },
    clearedBy: { type: String, default: null },
    clearedAt: { type: Date, default: null },
  },
  { _id: true },
);

const supervisorOverrideSchema = new Schema(
  {
    active: { type: Boolean, default: false },
    supervisorId: { type: String, default: null },
    reason: { type: String, default: null },
    date: { type: Date, default: null },
    previousStatus: { type: String, default: null },
    newStatus: { type: String, default: null },
  },
  { _id: false },
);

const vehicleStatusSchema = new Schema(
  {
    vehicleId: { type: String, required: true, unique: true, index: true },
    companyId: { type: String, required: true, index: true },

    mechanicReadinessStatus: { type: String, enum: MECHANIC_READINESS_STATUSES, default: "not_inspected" },
    driverPreTripStatus: { type: String, enum: DRIVER_PRETRIP_STATUSES, default: "not_started" },
    finalReleaseStatus: { type: String, enum: FINAL_RELEASE_STATUSES, default: "not_eligible" },

    restrictions: { type: [restrictionSchema], default: [] },
    outOfServiceReason: { type: String, default: null },

    lastMechanicInspectionId: { type: Schema.Types.ObjectId, ref: "Inspection", default: null },
    lastDriverInspectionId: { type: String, default: null },

    supervisorOverride: { type: supervisorOverrideSchema, default: () => ({}) },
  },
  { timestamps: true },
);

export const VehicleStatus = mongoose.model("VehicleStatus", vehicleStatusSchema);
