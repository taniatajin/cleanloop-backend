import { Router } from "express";
import mongoose from "mongoose";
import { env } from "../config/env.js";
import usersRouter from "../modules/users/users.routes.js";
import categoriesRouter from "../modules/categories/categories.routes.js";
import serviceAreasRouter from "../modules/service-areas/service-areas.routes.js";
import notificationsRouter from "../modules/notifications/notifications.routes.js";
import uploadsRouter from "../modules/uploads/uploads.routes.js";
import aiRouter from "../modules/ai/ai.routes.js";
import {
  customerRequestsRouter,
  operatorRequestsRouter,
  adminRequestsRouter,
} from "../modules/requests/requests.routes.js";
import {
  customerPaymentsRouter,
  paymentsCallbackRouter,
} from "../modules/payments/payments.routes.js";
import { operatorRecyclingRouter, adminRecyclingRouter } from "../modules/recycling/recycling.routes.js";
import {
  customerDashboardRouter,
  operatorDashboardRouter,
  adminDashboardRouter,
} from "../modules/dashboard/dashboard.routes.js";
import {
  adminCategoriesRouter,
  adminServiceAreasRouter,
  adminOperatorsRouter,
} from "../modules/users/admin.routes.js";

const router = Router();

router.get("/version", (_req, res) => {
  res.json({
    success: true,
    data: { name: env.APP_NAME, version: "1.0.0", node: process.version },
  });
});

router.get("/health", async (_req, res) => {
  const dbState = mongoose.connection.readyState;
  const dbStatus = dbState === 1 ? "connected" : dbState === 2 ? "connecting" : "disconnected";
  res.json({
    success: true,
    message: "CleanLoop API is healthy",
    data: { status: "ok", database: dbStatus },
  });
});

// Public
router.use("/categories", categoriesRouter);
router.use("/service-areas", serviceAreasRouter);

// Shared authenticated
router.use("/users", usersRouter);
router.use("/notifications", notificationsRouter);
router.use("/uploads", uploadsRouter);
router.use("/ai", aiRouter);

// Customer
router.use("/requests", customerRequestsRouter);
router.use("/customer", customerDashboardRouter);
router.use("/payments", paymentsCallbackRouter);
router.use("/payments", customerPaymentsRouter);

// Operator
router.use("/operator", operatorRequestsRouter);
router.use("/operator", operatorRecyclingRouter);
router.use("/operator", operatorDashboardRouter);

// Admin
router.use("/admin/categories", adminCategoriesRouter);
router.use("/admin/service-areas", adminServiceAreasRouter);
router.use("/admin/operators", adminOperatorsRouter);
router.use("/admin/requests", adminRequestsRouter);
router.use("/admin/recycling", adminRecyclingRouter);
router.use("/admin", adminDashboardRouter);

export default router;
