import mongoose, { Schema, type InferSchemaType } from "mongoose";

const notificationSchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    type: { type: String, required: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    resourceType: { type: String },
    resourceId: { type: String },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true, collection: "notifications" }
);

notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });

export type Notification = InferSchemaType<typeof notificationSchema>;
export const NotificationModel = mongoose.model("Notification", notificationSchema);
