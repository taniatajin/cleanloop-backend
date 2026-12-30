import { z } from "zod";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const submitRecyclingSchema = z.object({
  items: z
    .array(
      z.object({
        categoryId: objectId,
        recyclableWeightKg: z.number().min(0).max(10000),
        nonRecyclableWeightKg: z.number().min(0).max(10000),
        recyclingCenter: z.string().max(200).optional(),
        notes: z.string().max(500).optional(),
      })
    )
    .min(1),
});

export const requestIdParamsSchema = z.object({ requestId: objectId });
export const recordIdParamsSchema = z.object({ recordId: objectId });
