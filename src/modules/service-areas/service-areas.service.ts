import { AppError } from "../../shared/errors/app-error.js";
import { ERROR_CODES } from "../../shared/errors/error-codes.js";
import { buildMeta, getPagination } from "../../shared/utils/pagination.js";
import { ServiceAreaModel } from "./service-areas.model.js";

type ServiceAreaInput = {
  name: string;
  city: string;
  district: string;
  description?: string;
  status?: "ACTIVE" | "INACTIVE";
};

export async function listActiveServiceAreas() {
  return ServiceAreaModel.find({ status: "ACTIVE" }).sort({ name: 1 }).lean();
}

export async function listServiceAreas(query: Record<string, unknown>) {
  const { page, limit, skip } = getPagination(query);
  const filter: Record<string, unknown> = {};
  if (typeof query.status === "string") filter.status = query.status;
  const [items, total] = await Promise.all([
    ServiceAreaModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    ServiceAreaModel.countDocuments(filter),
  ]);
  return { items, meta: buildMeta(page, limit, total) };
}

export async function getServiceAreaById(areaId: string, activeOnly = false) {
  const area = await ServiceAreaModel.findById(areaId).lean();
  if (!area || (activeOnly && area.status !== "ACTIVE")) {
    throw new AppError(404, "Service area not found", ERROR_CODES.NOT_FOUND);
  }
  return area;
}

export async function createServiceArea(input: ServiceAreaInput) {
  return ServiceAreaModel.create(input);
}

export async function updateServiceArea(areaId: string, input: Partial<ServiceAreaInput>) {
  const area = await ServiceAreaModel.findByIdAndUpdate(
    areaId,
    { $set: input },
    { new: true }
  ).lean();
  if (!area) throw new AppError(404, "Service area not found", ERROR_CODES.NOT_FOUND);
  return area;
}

export async function deleteServiceArea(areaId: string) {
  const area = await ServiceAreaModel.findByIdAndDelete(areaId).lean();
  if (!area) throw new AppError(404, "Service area not found", ERROR_CODES.NOT_FOUND);
  return area;
}
