import type { Request, Response } from "express";
import { created, ok, okPaginated } from "../../shared/utils/response.js";
import * as recyclingService from "./recycling.service.js";

export async function submit(req: Request, res: Response) {
  const request = await recyclingService.submitRecycling(
    String(req.params.requestId),
    req.user!.userId,
    req.body
  );
  return created(res, request, "Recycling data saved");
}

export async function listMine(req: Request, res: Response) {
  const { items, meta } = await recyclingService.listRecyclingRecords(
    { userId: req.user!.userId, role: req.user!.role },
    req.query as Record<string, unknown>
  );
  return okPaginated(res, items, meta);
}

export async function processRecord(req: Request, res: Response) {
  const result = await recyclingService.processRecyclingRecord(
    String(req.params.recordId),
    req.user!.userId
  );
  return ok(res, result, "Recycling record processed");
}
