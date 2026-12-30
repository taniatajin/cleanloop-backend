import mongoose, { Schema, type InferSchemaType } from "mongoose";

const imageSchema = new Schema(
  { url: { type: String, required: true }, publicId: { type: String, required: true } },
  { _id: false }
);

const requestItemSchema = new Schema(
  {
    categoryId: { type: Schema.Types.ObjectId, ref: "WasteCategory", required: true },
    categoryNameSnapshot: { type: String, required: true },
    unitPriceSnapshot: { type: Number, required: true, min: 0 },
    estimatedWeightKg: { type: Number, required: true, min: 0 },
    actualWeightKg: { type: Number, min: 0 },
    description: { type: String },
    wasteImage: { type: imageSchema },
  },
  { _id: false }
);

const pickupSchema = new Schema(
  {
    address: { type: String, required: true },
    preferredDate: { type: Date, required: true },
    preferredTimeSlot: { type: String, enum: ["MORNING", "AFTERNOON", "EVENING"], required: true },
    scheduledDate: { type: Date },
    scheduledTimeSlot: { type: String, enum: ["MORNING", "AFTERNOON", "EVENING"] },
    instructions: { type: String },
  },
  { _id: false }
);

const collectionSchema = new Schema(
  {
    collectedAt: { type: Date },
    notes: { type: String },
    proofImages: { type: [imageSchema], default: [] },
    recordedBy: { type: String },
  },
  { _id: false }
);

const collectionRequestSchema = new Schema(
  {
    requestNumber: { type: String, required: true, unique: true },
    customerId: { type: String, required: true, index: true },
    operatorId: { type: String, index: true },
    serviceAreaId: { type: Schema.Types.ObjectId, ref: "ServiceArea", required: true },
    items: { type: [requestItemSchema], required: true },
    pickup: { type: pickupSchema, required: true },
    estimatedFee: { type: Number, required: true, min: 0 },
    finalFee: { type: Number, min: 0 },
    currency: { type: String, default: "BDT" },
    requestStatus: {
      type: String,
      enum: [
        "REQUESTED",
        "APPROVED",
        "REJECTED",
        "SCHEDULED",
        "COLLECTED",
        "AWAITING_PAYMENT",
        "PAID",
        "COMPLETED",
        "CANCELLED",
      ],
      default: "REQUESTED",
    },
    paymentStatus: {
      type: String,
      enum: ["UNPAID", "PENDING", "PAID", "FAILED"],
      default: "UNPAID",
    },
    rejectionReason: { type: String },
    collection: { type: collectionSchema },
  },
  { timestamps: true, collection: "collectionRequests" }
);

collectionRequestSchema.index({ requestStatus: 1, customerId: 1 });
collectionRequestSchema.index({ operatorId: 1, requestStatus: 1 });

export type CollectionRequest = InferSchemaType<typeof collectionRequestSchema>;
export const CollectionRequestModel = mongoose.model(
  "CollectionRequest",
  collectionRequestSchema
);
