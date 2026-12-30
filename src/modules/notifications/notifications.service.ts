import { AppError } from "../../shared/errors/app-error.js";
import { ERROR_CODES } from "../../shared/errors/error-codes.js";
import { NotificationModel } from "./notifications.model.js";

type CreateNotificationInput = {
  userId: string;
  type: string;
  title: string;
  message: string;
  resourceType?: string;
  resourceId?: string;
};

export async function createNotification(input: CreateNotificationInput) {
  return NotificationModel.create(input);
}

export async function listMyNotifications(userId: string, limit = 30) {
  const notifications = await NotificationModel.find({ userId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();
  const unreadCount = await NotificationModel.countDocuments({ userId, isRead: false });
  return { notifications, unreadCount };
}

export async function markAsRead(userId: string, notificationId: string) {
  const notification = await NotificationModel.findOneAndUpdate(
    { _id: notificationId, userId },
    { $set: { isRead: true } },
    { new: true }
  ).lean();
  if (!notification) {
    throw new AppError(404, "Notification not found", ERROR_CODES.NOT_FOUND);
  }
  return notification;
}
