import { AppError } from "../../shared/errors/app-error.js";
import { ERROR_CODES } from "../../shared/errors/error-codes.js";
import { AppUserModel } from "./users.model.js";
import { getAuth } from "../../config/better-auth.js";
import { ROLES, type Role } from "../../shared/constants/roles.js";

export async function getMyProfile(authUserId: string) {
  const profile = await AppUserModel.findOne({ authUserId }).lean();
  if (!profile) throw new AppError(404, "Profile not found", ERROR_CODES.NOT_FOUND);
  return profile;
}

export async function updateMyProfile(
  authUserId: string,
  input: { name?: string; phone?: string; avatar?: { url: string; publicId: string } }
) {
  const profile = await AppUserModel.findOneAndUpdate(
    { authUserId },
    { $set: input },
    { new: true }
  ).lean();
  if (!profile) throw new AppError(404, "Profile not found", ERROR_CODES.NOT_FOUND);
  return profile;
}

export async function listUsersByRole(role: Role, activeOnly = true) {
  const filter: Record<string, unknown> = { role };
  if (activeOnly) filter.isActive = true;
  return AppUserModel.find(filter).sort({ createdAt: -1 }).lean();
}

export async function getAppUserByAuthUserId(authUserId: string) {
  return AppUserModel.findOne({ authUserId }).lean();
}

export async function requireAppUser(authUserId: string) {
  const user = await AppUserModel.findOne({ authUserId }).lean();
  if (!user) throw new AppError(404, "User not found", ERROR_CODES.NOT_FOUND);
  return user;
}

export async function createOperatorAccount(input: {
  name: string;
  email: string;
  password: string;
  phone?: string;
}) {
  const auth = getAuth();
  const email = input.email.toLowerCase();

  const existing = await AppUserModel.findOne({ email }).lean();
  if (existing) throw new AppError(409, "Email is already registered", ERROR_CODES.CONFLICT);

  const result = await auth.api.signUpEmail({
    body: { name: input.name, email, password: input.password },
  });
  const authUserId = result.user.id;

  await AppUserModel.findOneAndUpdate(
    { authUserId },
    {
      $set: {
        name: input.name,
        email,
        phone: input.phone,
        role: ROLES.OPERATOR,
        isActive: true,
      },
    },
    { upsert: true, new: true }
  );

  return AppUserModel.findOne({ authUserId }).lean();
}

export async function updateOperatorAccount(
  authUserId: string,
  input: { name?: string; phone?: string; isActive?: boolean }
) {
  const operator = await AppUserModel.findOne({ authUserId, role: ROLES.OPERATOR }).lean();
  if (!operator) throw new AppError(404, "Operator not found", ERROR_CODES.NOT_FOUND);

  const update: Record<string, unknown> = {};
  if (input.name !== undefined) update.name = input.name;
  if (input.phone !== undefined) update.phone = input.phone;
  if (input.isActive !== undefined) update.isActive = input.isActive;

  return AppUserModel.findOneAndUpdate({ authUserId }, { $set: update }, { new: true }).lean();
}

export async function deleteOperatorAccount(authUserId: string) {
  const operator = await AppUserModel.findOne({ authUserId, role: ROLES.OPERATOR }).lean();
  if (!operator) throw new AppError(404, "Operator not found", ERROR_CODES.NOT_FOUND);
  await AppUserModel.updateOne({ authUserId }, { $set: { isActive: false } });
  return { deactivated: true };
}
