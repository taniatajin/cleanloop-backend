import type { Request, Response } from "express";
import { created, ok, okPaginated } from "../../shared/utils/response.js";
import * as serviceAreasService from "./service-areas.service.js";

export async function listPublic(_req: Request, res: Response) {
  const areas = await serviceAreasService.listActiveServiceAreas();
  return ok(res, areas);
}

export async function listAdmin(req: Request, res: Response) {
  const { items, meta } = await serviceAreasService.listServiceAreas(req.query as Record<string, unknown>);
  return okPaginated(res, items, meta);
}

export async function create(req: Request, res: Response) {
  const area = await serviceAreasService.createServiceArea(req.body);
  return created(res, area, "Service area created");
}

export async function update(req: Request, res: Response) {
  const area = await serviceAreasService.updateServiceArea(String(req.params.areaId), req.body);
  return ok(res, area, "Service area updated");
}

export async function remove(req: Request, res: Response) {
  const area = await serviceAreasService.deleteServiceArea(String(req.params.areaId));
  return ok(res, area, "Service area deleted");
}
