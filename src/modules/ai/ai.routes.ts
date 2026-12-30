import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../../shared/middleware/authenticate.js";
import { aiLimiter } from "../../shared/middleware/rate-limit.js";
import { validate } from "../../shared/middleware/validate.js";
import { asyncHandler } from "../../shared/utils/async-handler.js";
import { chat } from "./ai.controller.js";

const chatSchema = z.object({
  message: z.string().min(1).max(1000),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "model"]),
        text: z.string().max(2000),
      })
    )
    .max(20)
    .optional(),
});

const router = Router();

router.post("/chat", aiLimiter, authenticate, validate({ body: chatSchema }), asyncHandler(chat));

export default router;
