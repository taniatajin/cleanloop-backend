import mongoose, { Schema, type InferSchemaType } from "mongoose";
import { ROLES } from "../../shared/constants/roles.js";

const imageSchema = new Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, required: true },
  },
  { _id: false }
);

const appUserSchema = new Schema(
  {
    authUserId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    role: { type: String, enum: Object.values(ROLES), default: ROLES.CUSTOMER, required: true },
    avatar: { type: imageSchema },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, collection: "app_users" }
);

appUserSchema.index({ role: 1, isActive: 1 });

export type AppUser = InferSchemaType<typeof appUserSchema>;
export const AppUserModel = mongoose.model("AppUser", appUserSchema);
