import { Router } from "express";
import { authenticate } from "../../shared/middleware/authenticate";
import { authorize } from "../../shared/middleware/authorize";
import { validate } from "../../shared/middleware/validate";
import { ROLES } from "../../shared/constants/roles";
import { asyncHandler } from "../../shared/utils/async-handler";
import * as controller from "./requests.controller";
import * as validation from "./requests.validation";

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
