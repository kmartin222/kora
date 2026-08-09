import mongoose from "mongoose";
import { SEVERITIES } from "../constants/statuses.js";

const { Schema } = mongoose;

const templateItemSchema = new Schema(
  {
    itemId: { type: String, required: true },
    label: { type: String, required: true },
    instructions: { type: String, default: null },
    itemType: { type: String, enum: ["pass_fail_restricted_na"], default: "pass_fail_restricted_na" },
    isRequired: { type: Boolean, default: true },
    requiresPhoto: { type: Boolean, default: false },
    severity: { type: String, enum: SEVERITIES, default: "medium" },
    autoCreatesDefect: { type: Boolean, default: false },
    autoCreatesWorkOrder: { type: Boolean, default: false },
    triggersOutOfService: { type: Boolean, default: false },
    triggersRestricted: { type: Boolean, default: false },
    order: { type: Number, required: true },
  },
  { _id: false },
);

const sectionSchema = new Schema(
  {
    key: { type: String, required: true },
    label: { type: String, required: true },
    order: { type: Number, required: true },
    items: { type: [templateItemSchema], default: [] },
  },
  { _id: false },
);

const inspectionTemplateSchema = new Schema(
  {
    companyId: { type: String, default: null, index: true }, // null = platform default
    name: { type: String, required: true },
    category: { type: String, default: "mechanic_readiness" },
    version: { type: Number, default: 1 },
    isActive: { type: Boolean, default: true, index: true },
    sections: { type: [sectionSchema], default: [] },
  },
  { timestamps: true },
);

export const InspectionTemplate = mongoose.model("InspectionTemplate", inspectionTemplateSchema);
