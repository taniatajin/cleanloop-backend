import mongoose, { Schema, type InferSchemaType } from "mongoose";

const recyclingRecordSchema = new Schema(
  {
    requestId: { type: Schema.Types.ObjectId, ref: "CollectionRequest", required: true, index: true },
    operatorId: { type: String, required: true, index: true },
    categoryId: { type: Schema.Types.ObjectId, ref: "WasteCategory", required: true },
    categoryNameSnapshot: { type: String, required: true },
    collectedWeightKg: { type: Number, required: true, min: 0 },
    recyclableWeightKg: { type: Number, required: true, min: 0 },
    nonRecyclableWeightKg: { type: Number, required: true, min: 0 },
    recyclingCenter: { type: String },
    notes: { type: String },
    status: { type: String, enum: ["PENDING", "PROCESSED"], default: "PENDING" },
    processedAt: { type: Date },
  },
  { timestamps: true, collection: "recyclingRecords" }
);

recyclingRecordSchema.index({ requestId: 1, categoryId: 1 }, { unique: true });

export type RecyclingRecord = InferSchemaType<typeof recyclingRecordSchema>;
export const RecyclingRecordModel = mongoose.model("RecyclingRecord", recyclingRecordSchema);
