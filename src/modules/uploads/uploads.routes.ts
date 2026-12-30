import { Router } from "express";
import { authenticate } from "../../shared/middleware/authenticate.js";
import { uploadLimiter } from "../../shared/middleware/rate-limit.js";
import { asyncHandler } from "../../shared/utils/async-handler.js";
import { createSignature } from "./uploads.controller.js";

const router = Router();

router.post("/signature", uploadLimiter, authenticate, asyncHandler(createSignature));

export default router;
