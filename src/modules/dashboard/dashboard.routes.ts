import { Router } from "express";
import { authenticate } from "../../shared/middleware/authenticate.js";
import { authorize } from "../../shared/middleware/authorize.js";
import { ROLES } from "../../shared/constants/roles.js";
import { asyncHandler } from "../../shared/utils/async-handler.js";
import * as controller from "./dashboard.controller.js";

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
