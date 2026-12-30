import { Router } from "express";
import { authenticate } from "../../shared/middleware/authenticate";
import { authorize } from "../../shared/middleware/authorize";
import { validate } from "../../shared/middleware/validate";
import { ROLES } from "../../shared/constants/roles";
import { asyncHandler } from "../../shared/utils/async-handler";
import * as controller from "./recycling.controller";
import * as validation from "./recycling.validation";

export const operatorRecyclingRouter = Router();
operatorRecyclingRouter.use(authenticate, authorize(ROLES.OPERATOR));
operatorRecyclingRouter.post(
  "/requests/:requestId/recycling",
  validate({ params: validation.requestIdParamsSchema, body: validation.submitRecyclingSchema }),
  asyncHandler(controller.submit)
);
operatorRecyclingRouter.get("/recycling", asyncHandler(controller.listMine));
operatorRecyclingRouter.patch(
  "/recycling/:recordId/process",
  validate({ params: validation.recordIdParamsSchema }),
  asyncHandler(controller.processRecord)
);

export const adminRecyclingRouter = Router();
adminRecyclingRouter.use(authenticate, authorize(ROLES.ADMIN));
adminRecyclingRouter.get("/", asyncHandler(controller.listMine));
