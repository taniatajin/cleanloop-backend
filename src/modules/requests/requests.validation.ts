import { z } from "zod";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
const imageSchema = z.object({ url: z.string().url(), publicId: z.string().min(1) });

export const createRequestSchema = z.object({
  serviceAreaId: objectId,
  items: z
    .array(
      z.object({
        categoryId: objectId,
        estimatedWeightKg: z.number().positive().max(10000),
        description: z.string().max(300).optional(),
        wasteImage: imageSchema.optional(),
      })
    )
    .min(1)
    .max(20),
  pickup: z.object({
    address: z.string().min(5).max(300),
    preferredDate: z.coerce.date(),
    preferredTimeSlot: z.enum(["MORNING", "AFTERNOON", "EVENING"]),
    instructions: z.string().max(500).optional(),
  }),
});

export const requestIdParamsSchema = z.object({ requestId: objectId });

export const scheduleSchema = z.object({
  scheduledDate: z.coerce.date(),
  scheduledTimeSlot: z.enum(["MORNING", "AFTERNOON", "EVENING"]),
});

export const recordCollectionSchema = z.object({
  items: z
    .array(
      z.object({
        categoryId: objectId,
        actualWeightKg: z.number().min(0).max(10000),
      })
    )
    .min(1),
  collectedAt: z.coerce.date().optional(),
  notes: z.string().max(500).optional(),
  proofImages: z.array(imageSchema).max(5).optional(),
});

export const assignOperatorSchema = z.object({ operatorId: z.string().min(1) });

export const rejectRequestSchema = z.object({ rejectionReason: z.string().min(3).max(500) });
