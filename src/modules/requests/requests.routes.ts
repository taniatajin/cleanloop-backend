import { Router } from "express";
import { authenticate } from "../../shared/middleware/authenticate.js";
import { authorize } from "../../shared/middleware/authorize.js";
import { validate } from "../../shared/middleware/validate.js";
import { ROLES } from "../../shared/constants/roles.js";
import { asyncHandler } from "../../shared/utils/async-handler.js";
import * as controller from "./requests.controller.js";
import * as validation from "./requests.validation.js";

export const customerRequestsRouter = Router();
customerRequestsRouter.use(authenticate, authorize(ROLES.CUSTOMER));
customerRequestsRouter.post("/", validate({ body: validation.createRequestSchema }), asyncHandler(controller.create));
customerRequestsRouter.get("/my", asyncHandler(controller.listMy));
customerRequestsRouter.get(
  "/:requestId",
  validate({ params: validation.requestIdParamsSchema }),
  asyncHandler(controller.getOne)
);
customerRequestsRouter.patch(
  "/:requestId/cancel",
  validate({ params: validation.requestIdParamsSchema }),
  asyncHandler(controller.cancel)
);

export const operatorRequestsRouter = Router();
operatorRequestsRouter.use(authenticate, authorize(ROLES.OPERATOR));
operatorRequestsRouter.get("/requests", asyncHandler(controller.listOperator));
operatorRequestsRouter.get(
  "/requests/:requestId",
  validate({ params: validation.requestIdParamsSchema }),
  asyncHandler(controller.getOne)
);
operatorRequestsRouter.patch(
  "/requests/:requestId/schedule",
  validate({ params: validation.requestIdParamsSchema, body: validation.scheduleSchema }),
  asyncHandler(controller.schedule)
);
operatorRequestsRouter.post(
  "/requests/:requestId/collection",
  validate({ params: validation.requestIdParamsSchema, body: validation.recordCollectionSchema }),
  asyncHandler(controller.recordCollection)
);
operatorRequestsRouter.patch(
  "/requests/:requestId/finalize-fee",
  validate({ params: validation.requestIdParamsSchema }),
  asyncHandler(controller.finalizeFee)
);

export const adminRequestsRouter = Router();
adminRequestsRouter.use(authenticate, authorize(ROLES.ADMIN));
adminRequestsRouter.get("/", asyncHandler(controller.listAll));
adminRequestsRouter.get(
  "/:requestId",
  validate({ params: validation.requestIdParamsSchema }),
  asyncHandler(controller.getOne)
);
adminRequestsRouter.patch(
  "/:requestId/assign",
  validate({ params: validation.requestIdParamsSchema, body: validation.assignOperatorSchema }),
  asyncHandler(controller.assign)
);
adminRequestsRouter.patch(
  "/:requestId/reassign",
  validate({ params: validation.requestIdParamsSchema, body: validation.assignOperatorSchema }),
  asyncHandler(controller.reassign)
);
adminRequestsRouter.patch(
  "/:requestId/reject",
  validate({ params: validation.requestIdParamsSchema, body: validation.rejectRequestSchema }),
  asyncHandler(controller.reject)
);
