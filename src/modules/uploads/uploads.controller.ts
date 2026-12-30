import crypto from "node:crypto";
import type { Request, Response } from "express";
import { env } from "../../config/env.js";
import { isCloudinaryConfigured } from "../../config/cloudinary.js";
import { AppError } from "../../shared/errors/app-error.js";
import { ERROR_CODES } from "../../shared/errors/error-codes.js";
import { ok } from "../../shared/utils/response.js";

const ALLOWED_FOLDERS = ["categories", "requests", "collections", "avatars"];

export async function createSignature(req: Request, res: Response) {
  if (!isCloudinaryConfigured()) {
    throw new AppError(503, "Cloudinary is not configured", ERROR_CODES.INTERNAL_ERROR);
  }
  const folder = typeof req.body?.folder === "string" ? req.body.folder : "requests";
  if (!ALLOWED_FOLDERS.includes(folder)) {
    throw new AppError(422, "Invalid upload folder", ERROR_CODES.VALIDATION_ERROR);
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folderPath = `${env.CLOUDINARY_UPLOAD_FOLDER}/${folder}`;
  const paramsToSign = `folder=${folderPath}&timestamp=${timestamp}`;
  const signature = crypto
    .createHash("sha1")
    .update(paramsToSign + env.CLOUDINARY_API_SECRET)
    .digest("hex");

  return ok(res, {
    cloudName: env.CLOUDINARY_CLOUD_NAME,
    apiKey: env.CLOUDINARY_API_KEY,
    timestamp,
    folder: folderPath,
    signature,
  });
}
