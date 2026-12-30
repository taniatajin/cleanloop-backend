import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";
import { AppError } from "../errors/app-error.js";
import { ERROR_CODES } from "../errors/error-codes.js";

type ValidationSchema = Partial<{
  body: ZodType;
  params: ZodType;
  query: ZodType;
}>;

export function validate(schema: ValidationSchema) {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      if (schema.params) req.params = schema.params.parse(req.params) as typeof req.params;
      if (schema.query) req.query = schema.query.parse(req.query) as typeof req.query;
      if (schema.body) req.body = schema.body.parse(req.body);
      next();
    } catch (error) {
      const zodError = error as { issues?: unknown[] };
      next(
        new AppError(422, "Validation failed", ERROR_CODES.VALIDATION_ERROR, zodError.issues)
      );
    }
  };
}
