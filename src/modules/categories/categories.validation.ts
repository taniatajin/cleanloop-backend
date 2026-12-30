import { z } from "zod";

const imageSchema = z.object({ url: z.string().url(), publicId: z.string().min(1) });

export const createCategorySchema = z.object({
  name: z.string().min(2).max(80),
  slug: z.string().min(2).max(80).optional(),
  description: z.string().min(5).max(1000),
  image: imageSchema,
  acceptedExamples: z.array(z.string().min(1)).max(30).optional(),
  pricePerKg: z.number().min(0),
  status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
});

export const updateCategorySchema = createCategorySchema.partial();

export const categoryIdParamsSchema = z.object({
  categoryId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid category id"),
});
