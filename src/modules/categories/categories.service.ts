import { AppError } from "../../shared/errors/app-error.js";
import { ERROR_CODES } from "../../shared/errors/error-codes.js";
import { buildMeta, getPagination } from "../../shared/utils/pagination.js";
import { WasteCategoryModel } from "./categories.model.js";

type CategoryInput = {
  name: string;
  slug?: string;
  description: string;
  image: { url: string; publicId: string };
  acceptedExamples?: string[];
  pricePerKg: number;
  status?: "ACTIVE" | "INACTIVE";
};

export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function listActiveCategories() {
  return WasteCategoryModel.find({ status: "ACTIVE" }).sort({ name: 1 }).lean();
}

export async function listCategories(query: Record<string, unknown>) {
  const { page, limit, skip } = getPagination(query);
  const filter: Record<string, unknown> = {};
  if (typeof query.status === "string") filter.status = query.status;
  if (typeof query.search === "string" && query.search.trim()) {
    const regex = new RegExp(query.search.trim(), "i");
    filter.$or = [{ name: regex }, { description: regex }];
  }
  const [items, total] = await Promise.all([
    WasteCategoryModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    WasteCategoryModel.countDocuments(filter),
  ]);
  return { items, meta: buildMeta(page, limit, total) };
}

export async function getCategoryById(categoryId: string, activeOnly = false) {
  const category = await WasteCategoryModel.findById(categoryId).lean();
  if (!category || (activeOnly && category.status !== "ACTIVE")) {
    throw new AppError(404, "Category not found", ERROR_CODES.NOT_FOUND);
  }
  return category;
}

export async function createCategory(input: CategoryInput, adminId: string) {
  const slug = input.slug ? slugify(input.slug) : slugify(input.name);
  const existing = await WasteCategoryModel.findOne({ slug }).lean();
  if (existing) throw new AppError(409, "Category slug already exists", ERROR_CODES.CONFLICT);
  return WasteCategoryModel.create({ ...input, slug, createdBy: adminId });
}

export async function updateCategory(categoryId: string, input: Partial<CategoryInput>) {
  const category = await WasteCategoryModel.findById(categoryId);
  if (!category) throw new AppError(404, "Category not found", ERROR_CODES.NOT_FOUND);
  if (input.slug && input.slug !== category.slug) {
    const slug = slugify(input.slug);
    const clash = await WasteCategoryModel.findOne({ slug, _id: { $ne: category._id } }).lean();
    if (clash) throw new AppError(409, "Category slug already exists", ERROR_CODES.CONFLICT);
    category.slug = slug;
  }
  if (input.name !== undefined) category.name = input.name;
  if (input.description !== undefined) category.description = input.description;
  if (input.image !== undefined) category.image = { url: input.image.url, publicId: input.image.publicId };
  if (input.acceptedExamples !== undefined) category.acceptedExamples = input.acceptedExamples;
  if (input.pricePerKg !== undefined) category.pricePerKg = input.pricePerKg;
  if (input.status !== undefined) category.status = input.status;
  await category.save();
  return category.toObject();
}

export async function deleteCategory(categoryId: string) {
  const category = await WasteCategoryModel.findByIdAndDelete(categoryId).lean();
  if (!category) throw new AppError(404, "Category not found", ERROR_CODES.NOT_FOUND);
  return category;
}
