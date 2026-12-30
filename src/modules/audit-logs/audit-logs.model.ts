import mongoose, { Schema, type InferSchemaType } from "mongoose";

const auditLogSchema = new Schema(
  {
    actorId: { type: String, required: true, index: true },
    actorRole: { type: String, required: true },
    action: { type: String, required: true },
    resourceType: { type: String, required: true },
    resourceId: { type: String },
    metadata: { type: Schema.Types.Mixed },
    ip: { type: String },
  },
  { timestamps: true, collection: "auditLogs" }
);

export type AuditLog = InferSchemaType<typeof auditLogSchema>;
export const AuditLogModel = mongoose.model("AuditLog", auditLogSchema);
