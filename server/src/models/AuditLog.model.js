import mongoose from "mongoose";

const { Schema } = mongoose;

// Append-only. Nothing in this codebase ever updates or deletes an audit
// log row — every write is a new document.
const auditLogSchema = new Schema(
  {
    companyId: { type: String, required: true, index: true },
    actorId: { type: String, required: true },
    actorRole: { type: String, default: null },
    action: { type: String, required: true },
    entityType: { type: String, required: true },
    entityId: { type: String, required: true, index: true },
    previousValue: { type: Schema.Types.Mixed, default: null },
    newValue: { type: Schema.Types.Mixed, default: null },
    reason: { type: String, default: null },
    metadata: { type: Schema.Types.Mixed, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export const AuditLog = mongoose.model("AuditLog", auditLogSchema);
