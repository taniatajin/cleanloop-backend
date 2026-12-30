import { rateLimit } from "express-rate-limit";
import { env } from "../../config/env.js";
import { ERROR_CODES } from "../errors/error-codes.js";

const base = {
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  standardHeaders: "draft-8" as const,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Please try again later.",
    code: ERROR_CODES.RATE_LIMITED,
  },
};

export const generalLimiter = rateLimit({ ...base, limit: env.RATE_LIMIT_MAX });
export const authLimiter = rateLimit({ ...base, limit: 20 });
export const aiLimiter = rateLimit({ ...base, limit: 15 });
export const uploadLimiter = rateLimit({ ...base, limit: 30 });
export const paymentLimiter = rateLimit({ ...base, limit: 30 });
