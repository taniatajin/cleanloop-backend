import type { Request, Response } from "express";
import { ok } from "../../shared/utils/response.js";
import * as dashboardService from "./dashboard.service.js";

export async function customerDashboard(req: Request, res: Response) {
  const data = await dashboardService.getCustomerDashboard(req.user!.userId);
  return ok(res, data);
}

export async function operatorDashboard(req: Request, res: Response) {
  const data = await dashboardService.getOperatorDashboard(req.user!.userId);
  return ok(res, data);
}

export async function adminDashboard(_req: Request, res: Response) {
  const data = await dashboardService.getAdminDashboard();
  return ok(res, data);
}

export async function adminAnalytics(_req: Request, res: Response) {
  const data = await dashboardService.getAdminAnalytics();
  return ok(res, data);
}
