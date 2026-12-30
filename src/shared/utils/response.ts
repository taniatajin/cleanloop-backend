import type { Response } from "express";
import type { PaginationMeta } from "./pagination.js";

export function ok<T>(res: Response, data: T, message = "Success", status = 200) {
  return res.status(status).json({ success: true, message, data });
}

export function created<T>(res: Response, data: T, message = "Created") {
  return ok(res, data, message, 201);
}

export function okPaginated<T>(
  res: Response,
  data: T[],
  meta: PaginationMeta,
  message = "Success"
) {
  return res.status(200).json({ success: true, message, data, meta });
}
