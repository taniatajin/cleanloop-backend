import express, { type NextFunction, type Request, type Response } from "express";
import helmetModule from "helmet";
import cors from "cors";
import { toNodeHandler } from "better-auth/node";
import { env } from "./config/env.js";
import { corsOptions } from "./config/cors.js";
import { getAuth } from "./config/better-auth.js";
import { generalLimiter } from "./shared/middleware/rate-limit.js";
import { notFound } from "./shared/middleware/not-found.js";
import { AppError } from "./shared/errors/app-error.js";
import { ERROR_CODES } from "./shared/errors/error-codes.js";
import routes from "./routes/index.js";

// Vercel's function builder resolves helmet's CommonJS types as a namespace.
const helmet = helmetModule as unknown as () => import("express").RequestHandler;

export function createApp() {
  const app = express();

  app.set("trust proxy", 1);
  app.use((req, res, next) => {
    const requestId = (req.headers["x-request-id"] as string) || `req-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    res.setHeader("X-Request-Id", requestId);
    (req as Request & { requestId?: string }).requestId = requestId;
    next();
  });
  app.use(helmet());
  app.use(cors(corsOptions));

  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true, limit: "1mb" }));

  // Better Auth handler (Email/Password + Google OAuth + JWT plugin)
  const basePath = env.BETTER_AUTH_BASE_PATH.replace(/\/$/, "");
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.path === basePath || req.path.startsWith(`${basePath}/`)) {
      Promise.resolve(toNodeHandler(getAuth())(req, res)).catch(next);
      return;
    }
    next();
  });

  app.use(env.API_PREFIX, generalLimiter, routes);

  app.use(notFound);

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (res.headersSent) return;

    if (err instanceof AppError) {
      res.status(err.statusCode).json({
        success: false,
        message: err.message,
        code: err.code,
        ...(err.details ? { details: err.details } : {}),
      });
      return;
    }

    const mongoError = err as { code?: number; keyValue?: Record<string, unknown> };
    if (mongoError?.code === 11000) {
      res.status(409).json({
        success: false,
        message: "A record with the same unique value already exists",
        code: ERROR_CODES.CONFLICT,
        details: mongoError.keyValue,
      });
      return;
    }

    if (err instanceof Error && err.message.startsWith("Origin ")) {
      res.status(403).json({
        success: false,
        message: err.message,
        code: ERROR_CODES.FORBIDDEN,
      });
      return;
    }

    console.error("Unhandled error:", { requestId: (_req as Request & { requestId?: string }).requestId, err });
    res.status(500).json({
      success: false,
      message: env.NODE_ENV === "production" ? "Internal server error" : (err as Error)?.message || "Internal server error",
      code: ERROR_CODES.INTERNAL_ERROR,
    });
  });

  return app;
}
