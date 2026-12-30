import { Router } from "express";
import { authenticate } from "../../shared/middleware/authenticate.js";
import { validate } from "../../shared/middleware/validate.js";
import { asyncHandler } from "../../shared/utils/async-handler.js";
import * as controller from "./users.controller.js";

const router = Router();

router.use(authenticate);
router.get("/me", asyncHandler(controller.getMe));
router.patch("/me", validate({ body: controller.updateProfileSchema }), asyncHandler(controller.updateMe));

export default router;
