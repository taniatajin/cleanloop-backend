import { Router } from "express";
import * as controller from "./service-areas.controller";
import { asyncHandler } from "../../shared/utils/async-handler";

const router = Router();

router.get("/", asyncHandler(controller.listPublic));

export default router;
