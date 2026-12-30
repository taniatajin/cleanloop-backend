import type { NextFunction, Request, Response } from "express";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { env } from "../../config/env.js";
import { AppError } from "../errors/app-error.js";
import { ERROR_CODES } from "../errors/error-codes.js";
import { AppUserModel } from "../../modules/users/users.model.js";

const jwksUrl = new URL(
  `${env.BETTER_AUTH_BASE_PATH}/jwks`,
  env.BETTER_AUTH_URL.endsWith("/") ? env.BETTER_AUTH_URL : `${env.BETTER_AUTH_URL}/`
);
const jwks = createRemoteJWKSet(jwksUrl);

export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
      throw new AppError(401, "Authentication required", ERROR_CODES.UNAUTHORIZED);
    }
    const token = header.slice("Bearer ".length).trim();
    if (!token) {
      throw new AppError(401, "Authentication required", ERROR_CODES.UNAUTHORIZED);
    }

    let payload;
    try {
      const result = await jwtVerify(token, jwks);
      payload = result.payload;
    } catch {
      throw new AppError(401, "Invalid or expired token", ERROR_CODES.UNAUTHORIZED);
    }

    const authUserId = payload.sub;
    if (!authUserId) {
      throw new AppError(401, "Invalid token subject", ERROR_CODES.UNAUTHORIZED);
    }

    const profile = await AppUserModel.findOne({ authUserId }).lean();
    if (!profile || !profile.isActive) {
      throw new AppError(401, "User profile not found or inactive", ERROR_CODES.UNAUTHORIZED);
    }

    req.user = {
      userId: profile.authUserId,
      role: profile.role,
      profile: {
        id: String(profile._id),
        name: profile.name,
        email: profile.email,
        phone: profile.phone ?? undefined,
        avatar: profile.avatar ?? undefined,
      },
    };
    next();
  } catch (err) {
    next(err);
  }
}
