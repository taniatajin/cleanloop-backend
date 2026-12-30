import { Types } from "mongoose";
import { AppError } from "../../shared/errors/app-error.js";
import { ERROR_CODES } from "../../shared/errors/error-codes.js";
import { buildMeta, getPagination } from "../../shared/utils/pagination.js";
import { CollectionRequestModel } from "../requests/requests.model.js";
import { RecyclingRecordModel } from "./recycling.model.js";
import { tryCompleteRequest } from "../requests/requests.service.js";

type RecyclingInput = {
  items: Array<{
    categoryId: string;
    recyclableWeightKg: number;
    nonRecyclableWeightKg: number;
    recyclingCenter?: string;
    notes?: string;
  }>;
};

export async function submitRecycling(requestId: string, operatorId: string, input: RecyclingInput) {
  if (!Types.ObjectId.isValid(requestId)) {
    throw new AppError(404, "Request not found", ERROR_CODES.NOT_FOUND);
  }
  const request = await CollectionRequestModel.findById(requestId);
  if (!request) throw new AppError(404, "Request not found", ERROR_CODES.NOT_FOUND);
  if (request.operatorId !== operatorId) {
    throw new AppError(403, "This request is not assigned to you", ERROR_CODES.FORBIDDEN);
  }
  if (request.requestStatus !== "PAID") {
    throw new AppError(
      409,
      "Recycling can be recorded only for PAID requests",
      ERROR_CODES.INVALID_TRANSITION
    );
  }

  const requestItems = new Map(request.items.map((item) => [String(item.categoryId), item]));

  for (const entry of input.items) {
    const requestItem = requestItems.get(entry.categoryId);
    if (!requestItem) {
      throw new AppError(422, "Category is not part of this request", ERROR_CODES.VALIDATION_ERROR);
    }
    const collectedWeightKg = requestItem.actualWeightKg ?? 0;
    const total = Number((entry.recyclableWeightKg + entry.nonRecyclableWeightKg).toFixed(3));
    if (Math.abs(total - collectedWeightKg) > 0.001) {
      throw new AppError(
        422,
        `Recyclable + non-recyclable weight for ${requestItem.categoryNameSnapshot} must equal collected weight (${collectedWeightKg} kg)`,
        ERROR_CODES.VALIDATION_ERROR
      );
    }

    await RecyclingRecordModel.findOneAndUpdate(
      { requestId: request._id, categoryId: requestItem.categoryId },
      {
        $set: {
          operatorId,
          categoryNameSnapshot: requestItem.categoryNameSnapshot,
          collectedWeightKg,
          recyclableWeightKg: entry.recyclableWeightKg,
          nonRecyclableWeightKg: entry.nonRecyclableWeightKg,
          recyclingCenter: entry.recyclingCenter,
          notes: entry.notes,
          status: "PENDING",
        },
      },
      { upsert: true, new: true }
    );
  }

  return request.toObject();
}

export async function listRecyclingRecords(
  actor: { userId: string; role: string },
  query: Record<string, unknown>
) {
  const { page, limit, skip } = getPagination(query);
  const filter: Record<string, unknown> = {};
  if (actor.role === "OPERATOR") filter.operatorId = actor.userId;
  if (typeof query.status === "string") filter.status = query.status;
  if (typeof query.requestId === "string" && Types.ObjectId.isValid(query.requestId)) {
    filter.requestId = new Types.ObjectId(query.requestId);
  }
  const [items, total] = await Promise.all([
    RecyclingRecordModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    RecyclingRecordModel.countDocuments(filter),
  ]);
  return { items, meta: buildMeta(page, limit, total) };
}

export async function processRecyclingRecord(recordId: string, operatorId: string) {
  if (!Types.ObjectId.isValid(recordId)) {
    throw new AppError(404, "Recycling record not found", ERROR_CODES.NOT_FOUND);
  }
  const record = await RecyclingRecordModel.findById(recordId);
  if (!record) throw new AppError(404, "Recycling record not found", ERROR_CODES.NOT_FOUND);
  if (record.operatorId !== operatorId) {
    throw new AppError(403, "This recycling record is not yours", ERROR_CODES.FORBIDDEN);
  }
  if (record.status !== "PROCESSED") {
    record.status = "PROCESSED";
    record.processedAt = new Date();
    await record.save();
  }

  const completedRequest = await tryCompleteRequest(String(record.requestId));
  return { record: record.toObject(), request: completedRequest };
}
