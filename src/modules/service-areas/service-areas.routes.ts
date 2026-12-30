import { Router } from "express";
import * as controller from "./service-areas.controller.js";
import { asyncHandler } from "../../shared/utils/async-handler.js";

const router = Router();

router.get("/", asyncHandler(controller.listPublic));

export default router;
