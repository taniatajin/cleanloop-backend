import { Router } from "express";
import { authenticate } from "../../shared/middleware/authenticate";
import { uploadLimiter } from "../../shared/middleware/rate-limit";
import { asyncHandler } from "../../shared/utils/async-handler";
import { createSignature } from "./uploads.controller";

const router = Router();

router.post("/signature", uploadLimiter, authenticate, asyncHandler(createSignature));

export default router;
