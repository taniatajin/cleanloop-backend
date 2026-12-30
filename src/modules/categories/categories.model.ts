import mongoose, { Schema, type InferSchemaType } from "mongoose";

const imageSchema = new Schema(
  { url: { type: String, required: true }, publicId: { type: String, required: true } },
  { _id: false }
);

const wasteCategorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, required: true },
    image: { type: imageSchema, required: true },
    acceptedExamples: { type: [String], default: [] },
    pricePerKg: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ["ACTIVE", "INACTIVE"], default: "ACTIVE" },
    createdBy: { type: String, required: true },
  },
  { timestamps: true, collection: "wasteCategories" }
);

export type WasteCategory = InferSchemaType<typeof wasteCategorySchema>;
export const WasteCategoryModel = mongoose.model("WasteCategory", wasteCategorySchema);
