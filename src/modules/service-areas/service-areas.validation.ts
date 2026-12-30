import { z } from "zod";

export const createServiceAreaSchema = z.object({
  name: z.string().min(2).max(100),
  city: z.string().min(2).max(80),
  district: z.string().min(2).max(80),
  description: z.string().max(500).optional(),
  status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
});

export const updateServiceAreaSchema = createServiceAreaSchema.partial();

export const areaIdParamsSchema = z.object({
  areaId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid area id"),
});
