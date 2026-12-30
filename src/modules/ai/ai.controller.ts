import type { Request, Response } from "express";
import { ok } from "../../shared/utils/response.js";
import * as aiService from "./ai.service.js";

export async function chat(req: Request, res: Response) {
  const result = await aiService.chat(req.body);
  return ok(res, result);
}
