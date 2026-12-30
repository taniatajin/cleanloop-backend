import { Router } from "express";
import { authenticate } from "../../shared/middleware/authenticate";
import { validate } from "../../shared/middleware/validate";
import { asyncHandler } from "../../shared/utils/async-handler";
import * as controller from "./users.controller";

const router = Router();

router.use(authenticate);
router.get("/me", asyncHandler(controller.getMe));
router.patch("/me", validate({ body: controller.updateProfileSchema }), asyncHandler(controller.updateMe));

export default router;
