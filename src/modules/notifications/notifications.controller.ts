import type { Request, Response } from "express";
import { ok } from "../../shared/utils/response.js";
import * as notificationsService from "./notifications.service.js";

export async function listMine(req: Request, res: Response) {
  const result = await notificationsService.listMyNotifications(req.user!.userId);
  return ok(res, result);
}

export async function markRead(req: Request, res: Response) {
  const notification = await notificationsService.markAsRead(
    req.user!.userId,
    String(req.params.id)
  );
  return ok(res, notification, "Notification marked as read");
}
