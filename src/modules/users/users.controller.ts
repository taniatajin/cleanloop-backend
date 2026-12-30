import type { Request, Response } from "express";
import { z } from "zod";
import * as usersService from "./users.service.js";
import { ok } from "../../shared/utils/response.js";

export const updateProfileSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  phone: z.string().min(6).max(20).optional(),
  avatar: z.object({ url: z.string().url(), publicId: z.string() }).optional(),
});

export async function getMe(req: Request, res: Response) {
  const profile = await usersService.getMyProfile(req.user!.userId);
  return ok(res, profile);
}

export async function updateMe(req: Request, res: Response) {
  const profile = await usersService.updateMyProfile(req.user!.userId, req.body);
  return ok(res, profile, "Profile updated");
}
