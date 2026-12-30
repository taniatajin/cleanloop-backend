import type { Request, Response } from "express";
import { ok } from "../../shared/utils/response";
import * as aiService from "./ai.service";

export async function chat(req: Request, res: Response) {
  const result = await aiService.chat(req.body);
  return ok(res, result);
}
