import type { Request, Response } from "express";
import { z } from "zod";
import { created, ok } from "../../shared/utils/response.js";
import * as usersService from "./users.service.js";
import { recordAuditFromRequest } from "../audit-logs/audit-logs.service.js";

export const createOperatorSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(8).max(100),
  phone: z.string().min(6).max(20).optional(),
});

export const updateOperatorSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  phone: z.string().min(6).max(20).optional(),
  isActive: z.boolean().optional(),
});

export async function list(_req: Request, res: Response) {
  const operators = await usersService.listUsersByRole("OPERATOR", false);
  return ok(res, operators);
}

export async function create(req: Request, res: Response) {
  const operator = await usersService.createOperatorAccount(req.body);
  await recordAuditFromRequest(req, {
    action: "OPERATOR_CREATED",
    resourceType: "operator",
    resourceId: operator?.authUserId,
    metadata: { email: req.body.email },
  });
  return created(res, operator, "Operator created");
}

export async function update(req: Request, res: Response) {
  const operator = await usersService.updateOperatorAccount(String(req.params.operatorId), req.body);
  return ok(res, operator, "Operator updated");
}

export async function remove(req: Request, res: Response) {
  const result = await usersService.deleteOperatorAccount(String(req.params.operatorId));
  await recordAuditFromRequest(req, {
    action: "OPERATOR_DEACTIVATED",
    resourceType: "operator",
    resourceId: String(req.params.operatorId),
  });
  return ok(res, result, "Operator deactivated");
}

export async function adminListCategories(req: Request, res: Response) {
  const service = await import("../categories/categories.service.js");
  const { items, meta } = await service.listCategories(req.query as Record<string, unknown>);
  return res.status(200).json({ success: true, message: "Success", data: items, meta });
}
