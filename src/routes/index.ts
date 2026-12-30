import { Router } from "express";
import usersRouter from "../modules/users/users.routes";
import categoriesRouter from "../modules/categories/categories.routes";
import serviceAreasRouter from "../modules/service-areas/service-areas.routes";
import notificationsRouter from "../modules/notifications/notifications.routes";
import uploadsRouter from "../modules/uploads/uploads.routes";
import aiRouter from "../modules/ai/ai.routes";
import {
  customerRequestsRouter,
  operatorRequestsRouter,
  adminRequestsRouter,
} from "../modules/requests/requests.routes";
import {
  customerPaymentsRouter,
  paymentsCallbackRouter,
} from "../modules/payments/payments.routes";
import { operatorRecyclingRouter, adminRecyclingRouter } from "../modules/recycling/recycling.routes";
import {
  customerDashboardRouter,
  operatorDashboardRouter,
  adminDashboardRouter,
} from "../modules/dashboard/dashboard.routes";
import {
  adminCategoriesRouter,
  adminServiceAreasRouter,
  adminOperatorsRouter,
} from "../modules/users/admin.routes";

const router = Router();

router.get("/health", (_req, res) => {
  res.json({ success: true, message: "CleanLoop API is healthy", data: { status: "ok" } });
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
