import type { NextFunction, Request, Response } from "express";
import type { Role } from "../constants/roles.js";
import { AppError } from "../errors/app-error.js";
import { ERROR_CODES } from "../errors/error-codes.js";

export function authorize(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError(401, "Authentication required", ERROR_CODES.UNAUTHORIZED));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError(403, "You do not have permission for this action", ERROR_CODES.FORBIDDEN));
    }
    return next();
  };
}
