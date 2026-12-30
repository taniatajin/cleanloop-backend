import { Router } from "express";
import * as controller from "./categories.controller.js";
import { asyncHandler } from "../../shared/utils/async-handler.js";

const router = Router();

router.get("/", asyncHandler(controller.listPublic));
router.get("/:categoryId", asyncHandler(controller.getPublicOne));

export default router;
