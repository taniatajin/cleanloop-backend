import mongoose, { Schema, type InferSchemaType } from "mongoose";

const serviceAreaSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    district: { type: String, required: true, trim: true },
    description: { type: String },
    status: { type: String, enum: ["ACTIVE", "INACTIVE"], default: "ACTIVE" },
  },
  { timestamps: true, collection: "serviceAreas" }
);

serviceAreaSchema.index({ name: 1, city: 1 }, { unique: true });

export type ServiceArea = InferSchemaType<typeof serviceAreaSchema>;
export const ServiceAreaModel = mongoose.model("ServiceArea", serviceAreaSchema);
