import { Router } from "express";
import { authenticate } from "../../shared/middleware/authenticate";
import { authorize } from "../../shared/middleware/authorize";
import { ROLES } from "../../shared/constants/roles";
import { asyncHandler } from "../../shared/utils/async-handler";
import * as controller from "./dashboard.controller";

export const customerDashboardRouter = Router();
customerDashboardRouter.use(authenticate, authorize(ROLES.CUSTOMER));
customerDashboardRouter.get("/dashboard", asyncHandler(controller.customerDashboard));

export const operatorDashboardRouter = Router();
operatorDashboardRouter.use(authenticate, authorize(ROLES.OPERATOR));
operatorDashboardRouter.get("/dashboard", asyncHandler(controller.operatorDashboard));

export const adminDashboardRouter = Router();
adminDashboardRouter.use(authenticate, authorize(ROLES.ADMIN));
adminDashboardRouter.get("/dashboard", asyncHandler(controller.adminDashboard));
adminDashboardRouter.get("/analytics", asyncHandler(controller.adminAnalytics));
