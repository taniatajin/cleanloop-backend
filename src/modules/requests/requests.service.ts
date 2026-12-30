import { Types } from "mongoose";
import { AppError } from "../../shared/errors/app-error.js";
import { ERROR_CODES } from "../../shared/errors/error-codes.js";
import { buildMeta, getPagination } from "../../shared/utils/pagination.js";
import { generateRequestNumber } from "../../shared/utils/generate-request-no.js";
import {
  ALLOWED_TRANSITIONS,
  type RequestStatus,
} from "../../shared/constants/request-status.js";
import { ROLES } from "../../shared/constants/roles.js";
import { CollectionRequestModel } from "./requests.model.js";
import { WasteCategoryModel } from "../categories/categories.model.js";
import { ServiceAreaModel } from "../service-areas/service-areas.model.js";
import { AppUserModel } from "../users/users.model.js";
import { createNotification } from "../notifications/notifications.service.js";
import { RecyclingRecordModel } from "../recycling/recycling.model.js";

type Actor = { userId: string; role: string };

function assertTransition(from: RequestStatus, to: RequestStatus) {
  if (!ALLOWED_TRANSITIONS[from]?.includes(to)) {
    throw new AppError(
      409,
      `Cannot change status from ${from} to ${to}`,
      ERROR_CODES.INVALID_TRANSITION
    );
  }
}

async function findRequestOrThrow(requestId: string) {
  if (!Types.ObjectId.isValid(requestId)) {
    throw new AppError(404, "Request not found", ERROR_CODES.NOT_FOUND);
  }
  const request = await CollectionRequestModel.findById(requestId);
  if (!request) throw new AppError(404, "Request not found", ERROR_CODES.NOT_FOUND);
  return request;
}

function assertCanView(request: { customerId: string; operatorId?: string | null }, actor: Actor) {
  if (actor.role === ROLES.ADMIN) return;
  if (actor.role === ROLES.CUSTOMER && request.customerId === actor.userId) return;
  if (actor.role === ROLES.OPERATOR && request.operatorId === actor.userId) return;
  throw new AppError(403, "You cannot access this request", ERROR_CODES.FORBIDDEN);
}

export async function createRequest(
  customerId: string,
  input: {
    serviceAreaId: string;
    items: Array<{
      categoryId: string;
      estimatedWeightKg: number;
      description?: string;
      wasteImage?: { url: string; publicId: string };
    }>;
    pickup: {
      address: string;
      preferredDate: Date;
      preferredTimeSlot: "MORNING" | "AFTERNOON" | "EVENING";
      instructions?: string;
    };
  }
) {
  const area = await ServiceAreaModel.findOne({ _id: input.serviceAreaId, status: "ACTIVE" }).lean();
  if (!area) throw new AppError(422, "Service area is not available", ERROR_CODES.VALIDATION_ERROR);

  const categoryIds = [...new Set(input.items.map((item) => item.categoryId))];
  const categories = await WasteCategoryModel.find({
    _id: { $in: categoryIds },
    status: "ACTIVE",
  }).lean();
  const categoryMap = new Map(categories.map((category) => [String(category._id), category]));

  const items = input.items.map((item) => {
    const category = categoryMap.get(item.categoryId);
    if (!category) {
      throw new AppError(422, "One or more categories are not available", ERROR_CODES.VALIDATION_ERROR);
    }
    return {
      categoryId: category._id,
      categoryNameSnapshot: category.name,
      unitPriceSnapshot: category.pricePerKg,
      estimatedWeightKg: item.estimatedWeightKg,
      description: item.description,
      wasteImage: item.wasteImage,
    };
  });

  const estimatedFee = Number(
    items
      .reduce((sum, item) => sum + item.estimatedWeightKg * item.unitPriceSnapshot, 0)
      .toFixed(2)
  );

  const request = await CollectionRequestModel.create({
    requestNumber: await generateRequestNumber(),
    customerId,
    serviceAreaId: area._id,
    items,
    pickup: input.pickup,
    estimatedFee,
    currency: "BDT",
    requestStatus: "REQUESTED",
    paymentStatus: "UNPAID",
  });

  await createNotification({
    userId: customerId,
    type: "REQUEST_CREATED",
    title: "Pickup request submitted",
    message: `Your request ${request.requestNumber} was submitted and is waiting for approval.`,
    resourceType: "request",
    resourceId: String(request._id),
  });

  return request.toObject();
}

export async function listMyRequests(customerId: string, query: Record<string, unknown>) {
  const { page, limit, skip } = getPagination(query);
  const filter: Record<string, unknown> = { customerId };
  if (typeof query.status === "string") filter.requestStatus = query.status;
  const [items, total] = await Promise.all([
    CollectionRequestModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    CollectionRequestModel.countDocuments(filter),
  ]);
  return { items, meta: buildMeta(page, limit, total) };
}

export async function listAllRequests(query: Record<string, unknown>) {
  const { page, limit, skip } = getPagination(query);
  const filter: Record<string, unknown> = {};
  if (typeof query.status === "string") filter.requestStatus = query.status;
  if (typeof query.operatorId === "string") filter.operatorId = query.operatorId;
  if (typeof query.customerId === "string") filter.customerId = query.customerId;
  if (typeof query.search === "string" && query.search.trim()) {
    filter.requestNumber = new RegExp(query.search.trim(), "i");
  }
  const [items, total] = await Promise.all([
    CollectionRequestModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    CollectionRequestModel.countDocuments(filter),
  ]);
  return { items, meta: buildMeta(page, limit, total) };
}

export async function listOperatorRequests(operatorId: string, query: Record<string, unknown>) {
  const { page, limit, skip } = getPagination(query);
  const filter: Record<string, unknown> = { operatorId };
  if (typeof query.status === "string") filter.requestStatus = query.status;
  const [items, total] = await Promise.all([
    CollectionRequestModel.find(filter).sort({ updatedAt: -1 }).skip(skip).limit(limit).lean(),
    CollectionRequestModel.countDocuments(filter),
  ]);
  return { items, meta: buildMeta(page, limit, total) };
}

export async function getRequestById(requestId: string, actor: Actor) {
  const request = await findRequestOrThrow(requestId);
  assertCanView(request, actor);
  return request.toObject();
}

export async function cancelRequest(requestId: string, customerId: string) {
  const request = await findRequestOrThrow(requestId);
  if (request.customerId !== customerId) {
    throw new AppError(403, "You cannot cancel this request", ERROR_CODES.FORBIDDEN);
  }
  if (request.requestStatus !== "REQUESTED" && request.requestStatus !== "APPROVED") {
    throw new AppError(
      409,
      `Cannot cancel a request in status ${request.requestStatus}`,
      ERROR_CODES.INVALID_TRANSITION
    );
  }
  assertTransition(request.requestStatus as RequestStatus, "CANCELLED");
  request.requestStatus = "CANCELLED";
  await request.save();
  return request.toObject();
}

export async function assignOperator(requestId: string, operatorId: string) {
  const request = await findRequestOrThrow(requestId);
  assertTransition(request.requestStatus as RequestStatus, "APPROVED");
  const operator = await AppUserModel.findOne({
    authUserId: operatorId,
    role: ROLES.OPERATOR,
    isActive: true,
  }).lean();
  if (!operator) throw new AppError(422, "Operator not found or inactive", ERROR_CODES.VALIDATION_ERROR);

  request.operatorId = operatorId;
  request.requestStatus = "APPROVED";
  await request.save();

  await Promise.all([
    createNotification({
      userId: operatorId,
      type: "REQUEST_ASSIGNED",
      title: "New collection request assigned",
      message: `Request ${request.requestNumber} was assigned to you. Please schedule the pickup.`,
      resourceType: "request",
      resourceId: String(request._id),
    }),
    createNotification({
      userId: request.customerId,
      type: "REQUEST_APPROVED",
      title: "Request approved",
      message: `Your request ${request.requestNumber} was approved and an operator is assigned.`,
      resourceType: "request",
      resourceId: String(request._id),
    }),
  ]);

  return request.toObject();
}

export async function reassignOperator(requestId: string, operatorId: string) {
  const request = await findRequestOrThrow(requestId);
  if (!["APPROVED", "SCHEDULED"].includes(request.requestStatus)) {
    throw new AppError(
      409,
      `Cannot reassign a request in status ${request.requestStatus}`,
      ERROR_CODES.INVALID_TRANSITION
    );
  }
  const operator = await AppUserModel.findOne({
    authUserId: operatorId,
    role: ROLES.OPERATOR,
    isActive: true,
  }).lean();
  if (!operator) throw new AppError(422, "Operator not found or inactive", ERROR_CODES.VALIDATION_ERROR);

  request.operatorId = operatorId;
  await request.save();

  await createNotification({
    userId: operatorId,
    type: "REQUEST_ASSIGNED",
    title: "Collection request assigned",
    message: `Request ${request.requestNumber} was assigned to you.`,
    resourceType: "request",
    resourceId: String(request._id),
  });

  return request.toObject();
}

export async function rejectRequest(requestId: string, reason: string) {
  const request = await findRequestOrThrow(requestId);
  assertTransition(request.requestStatus as RequestStatus, "REJECTED");
  request.requestStatus = "REJECTED";
  request.rejectionReason = reason;
  await request.save();

  await createNotification({
    userId: request.customerId,
    type: "REQUEST_REJECTED",
    title: "Request rejected",
    message: `Your request ${request.requestNumber} was rejected. Reason: ${reason}`,
    resourceType: "request",
    resourceId: String(request._id),
  });

  return request.toObject();
}

export async function scheduleRequest(
  requestId: string,
  operatorId: string,
  input: { scheduledDate: Date; scheduledTimeSlot: "MORNING" | "AFTERNOON" | "EVENING" }
) {
  const request = await findRequestOrThrow(requestId);
  if (request.operatorId !== operatorId) {
    throw new AppError(403, "This request is not assigned to you", ERROR_CODES.FORBIDDEN);
  }
  assertTransition(request.requestStatus as RequestStatus, "SCHEDULED");
  request.pickup.scheduledDate = input.scheduledDate;
  request.pickup.scheduledTimeSlot = input.scheduledTimeSlot;
  request.requestStatus = "SCHEDULED";
  await request.save();

  await createNotification({
    userId: request.customerId,
    type: "REQUEST_SCHEDULED",
    title: "Pickup scheduled",
    message: `Pickup for ${request.requestNumber} is scheduled on ${new Date(input.scheduledDate).toDateString()} (${input.scheduledTimeSlot}).`,
    resourceType: "request",
    resourceId: String(request._id),
  });

  return request.toObject();
}

export async function recordCollection(
  requestId: string,
  operatorId: string,
  input: {
    items: Array<{ categoryId: string; actualWeightKg: number }>;
    collectedAt?: Date;
    notes?: string;
    proofImages?: Array<{ url: string; publicId: string }>;
  }
) {
  const request = await findRequestOrThrow(requestId);
  if (request.operatorId !== operatorId) {
    throw new AppError(403, "This request is not assigned to you", ERROR_CODES.FORBIDDEN);
  }
  assertTransition(request.requestStatus as RequestStatus, "COLLECTED");

  const weightMap = new Map(input.items.map((item) => [item.categoryId, item.actualWeightKg]));
  for (const item of request.items) {
    const actual = weightMap.get(String(item.categoryId));
    if (actual === undefined) {
      throw new AppError(
        422,
        `Actual weight is required for ${item.categoryNameSnapshot}`,
        ERROR_CODES.VALIDATION_ERROR
      );
    }
    item.actualWeightKg = actual;
  }

  request.set("collection", {
    collectedAt: input.collectedAt ?? new Date(),
    notes: input.notes,
    proofImages: input.proofImages ?? [],
    recordedBy: operatorId,
  });
  request.requestStatus = "COLLECTED";
  await request.save();

  // COLLECTED -> AWAITING_PAYMENT immediately after actual weights are saved
  return finalizeCollectionFee(requestId, operatorId);
}

export async function finalizeCollectionFee(requestId: string, operatorId: string) {
  const request = await findRequestOrThrow(requestId);
  if (request.operatorId !== operatorId) {
    throw new AppError(403, "This request is not assigned to you", ERROR_CODES.FORBIDDEN);
  }
  assertTransition(request.requestStatus as RequestStatus, "AWAITING_PAYMENT");

  const finalFee = Number(
    request.items
      .reduce(
        (sum, item) => sum + (item.actualWeightKg ?? 0) * item.unitPriceSnapshot,
        0
      )
      .toFixed(2)
  );

  request.finalFee = finalFee;
  request.requestStatus = "AWAITING_PAYMENT";
  request.paymentStatus = "UNPAID";
  await request.save();

  await createNotification({
    userId: request.customerId,
    type: "PAYMENT_DUE",
    title: "Payment is due",
    message: `Collection for ${request.requestNumber} is complete. Please pay ৳${finalFee}.`,
    resourceType: "request",
    resourceId: String(request._id),
  });

  return request.toObject();
}

export async function markRequestPaid(requestId: string) {
  const request = await findRequestOrThrow(requestId);
  request.requestStatus = "PAID";
  request.paymentStatus = "PAID";
  await request.save();
  return request.toObject();
}

export async function tryCompleteRequest(requestId: string) {
  const request = await findRequestOrThrow(requestId);
  if (request.requestStatus !== "PAID") return request.toObject();
  const records = await RecyclingRecordModel.find({ requestId: request._id }).lean();
  if (records.length === 0) return request.toObject();
  const allProcessed = records.every((record) => record.status === "PROCESSED");
  if (!allProcessed) return request.toObject();

  request.requestStatus = "COMPLETED";
  await request.save();

  await createNotification({
    userId: request.customerId,
    type: "REQUEST_COMPLETED",
    title: "Request completed",
    message: `Your request ${request.requestNumber} is completed. Thank you for recycling!`,
    resourceType: "request",
    resourceId: String(request._id),
  });

  return request.toObject();
}
