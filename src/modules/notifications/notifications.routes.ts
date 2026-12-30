import { Router } from "express";
import { authenticate } from "../../shared/middleware/authenticate.js";
import { asyncHandler } from "../../shared/utils/async-handler.js";
import * as controller from "./notifications.controller.js";

const router = Router();

router.use(authenticate);
router.get("/my", asyncHandler(controller.listMine));
router.patch("/:id/read", asyncHandler(controller.markRead));

export default router;
