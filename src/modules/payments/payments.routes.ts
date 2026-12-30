import { Router } from "express";
import { authenticate } from "../../shared/middleware/authenticate";
import { authorize } from "../../shared/middleware/authorize";
import { paymentLimiter } from "../../shared/middleware/rate-limit";
import { validate } from "../../shared/middleware/validate";
import { ROLES } from "../../shared/constants/roles";
import { asyncHandler } from "../../shared/utils/async-handler";
import { z } from "zod";
import * as controller from "./payments.controller";

export const customerPaymentsRouter = Router();
customerPaymentsRouter.use(authenticate, authorize(ROLES.CUSTOMER));
customerPaymentsRouter.get("/my", asyncHandler(controller.listMine));
customerPaymentsRouter.post(
  "/requests/:requestId/initiate",
  paymentLimiter,
  validate({ params: z.object({ requestId: z.string().regex(/^[a-f\d]{24}$/i) }) }),
  asyncHandler(controller.initiate)
);
customerPaymentsRouter.get(
  "/:paymentId",
  validate({ params: z.object({ paymentId: z.string().regex(/^[a-f\d]{24}$/i) }) }),
  asyncHandler(controller.getOne)
);

export const paymentsCallbackRouter = Router();
paymentsCallbackRouter.post("/sslcommerz/success", asyncHandler(controller.sslcommerzCallback("success")));
paymentsCallbackRouter.post("/sslcommerz/fail", asyncHandler(controller.sslcommerzCallback("fail")));
paymentsCallbackRouter.post("/sslcommerz/cancel", asyncHandler(controller.sslcommerzCallback("cancel")));
paymentsCallbackRouter.post("/sslcommerz/ipn", asyncHandler(controller.sslcommerzIpn));
paymentsCallbackRouter.post("/stripe/webhook", asyncHandler(controller.stripeWebhook));
