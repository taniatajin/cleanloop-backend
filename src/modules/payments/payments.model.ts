import mongoose, { Schema, type InferSchemaType } from "mongoose";

const paymentSchema = new Schema(
  {
    requestId: { type: Schema.Types.ObjectId, ref: "CollectionRequest", required: true },
    customerId: { type: String, required: true },
    provider: { type: String, enum: ["SSLCOMMERZ", "STRIPE"], required: true },
    transactionId: { type: String, required: true, unique: true },
    providerTransactionId: { type: String },
    sessionId: { type: String },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "BDT" },
    status: {
      type: String,
      enum: ["INITIATED", "PENDING", "PAID", "FAILED", "CANCELLED"],
      default: "INITIATED",
    },
    verificationStatus: {
      type: String,
      enum: ["UNVERIFIED", "VERIFIED", "REJECTED"],
      default: "UNVERIFIED",
    },
    gatewayResponse: { type: Schema.Types.Mixed },
    paidAt: { type: Date },
    failureReason: { type: String },
    idempotencyKey: { type: String, required: true, unique: true },
  },
  { timestamps: true, collection: "payments" }
);

paymentSchema.index(
  { requestId: 1 },
  { unique: true, partialFilterExpression: { status: "PAID" } }
);
paymentSchema.index({ customerId: 1, status: 1 });

export type Payment = InferSchemaType<typeof paymentSchema>;
export const PaymentModel = mongoose.model("Payment", paymentSchema);
