export const REQUEST_STATUS = {
  REQUESTED: "REQUESTED",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
  SCHEDULED: "SCHEDULED",
  COLLECTED: "COLLECTED",
  AWAITING_PAYMENT: "AWAITING_PAYMENT",
  PAID: "PAID",
  COMPLETED: "COMPLETED",
  CANCELLED: "CANCELLED",
} as const;

export type RequestStatus = (typeof REQUEST_STATUS)[keyof typeof REQUEST_STATUS];

export const PAYMENT_STATUS = {
  UNPAID: "UNPAID",
  PENDING: "PENDING",
  PAID: "PAID",
  FAILED: "FAILED",
} as const;

export type PaymentStatus = (typeof PAYMENT_STATUS)[keyof typeof PAYMENT_STATUS];

export const TIME_SLOTS = {
  MORNING: "MORNING",
  AFTERNOON: "AFTERNOON",
  EVENING: "EVENING",
} as const;

export type TimeSlot = (typeof TIME_SLOTS)[keyof typeof TIME_SLOTS];

export const ALLOWED_TRANSITIONS: Record<RequestStatus, RequestStatus[]> = {
  REQUESTED: ["APPROVED", "REJECTED", "CANCELLED"],
  APPROVED: ["SCHEDULED"],
  SCHEDULED: ["COLLECTED"],
  COLLECTED: ["AWAITING_PAYMENT"],
  AWAITING_PAYMENT: ["PAID"],
  PAID: ["COMPLETED"],
  COMPLETED: [],
  REJECTED: [],
  CANCELLED: [],
};
