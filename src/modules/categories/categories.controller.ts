import type { Request, Response } from "express";
import { created, ok, okPaginated } from "../../shared/utils/response.js";
import * as categoriesService from "./categories.service.js";

export async function listPublic(_req: Request, res: Response) {
  const categories = await categoriesService.listActiveCategories();
  return ok(res, categories);
}

export async function getPublicOne(req: Request, res: Response) {
  const category = await categoriesService.getCategoryById(String(req.params.categoryId), true);
  return ok(res, category);
}

export async function listAdmin(req: Request, res: Response) {
  const { items, meta } = await categoriesService.listCategories(req.query as Record<string, unknown>);
  return okPaginated(res, items, meta);
}

export async function create(req: Request, res: Response) {
  const category = await categoriesService.createCategory(req.body, req.user!.userId);
  return created(res, category, "Category created");
}

export async function update(req: Request, res: Response) {
  const category = await categoriesService.updateCategory(String(req.params.categoryId), req.body);
  return ok(res, category, "Category updated");
}

export async function remove(req: Request, res: Response) {
  const category = await categoriesService.deleteCategory(String(req.params.categoryId));
  return ok(res, category, "Category deleted");
}
