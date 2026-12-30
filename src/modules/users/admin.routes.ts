import { Router } from "express";
import { authenticate } from "../../shared/middleware/authenticate.js";
import { authorize } from "../../shared/middleware/authorize.js";
import { validate } from "../../shared/middleware/validate.js";
import { ROLES } from "../../shared/constants/roles.js";
import { asyncHandler } from "../../shared/utils/async-handler.js";
import * as categoriesController from "../categories/categories.controller.js";
import * as categoriesValidation from "../categories/categories.validation.js";
import * as areasController from "../service-areas/service-areas.controller.js";
import * as areasValidation from "../service-areas/service-areas.validation.js";
import * as operatorsController from "./operators.controller.js";

export const adminCategoriesRouter = Router();
adminCategoriesRouter.use(authenticate, authorize(ROLES.ADMIN));
adminCategoriesRouter.get("/", asyncHandler(categoriesController.listAdmin));
adminCategoriesRouter.post(
  "/",
  validate({ body: categoriesValidation.createCategorySchema }),
  asyncHandler(categoriesController.create)
);
adminCategoriesRouter.patch(
  "/:categoryId",
  validate({
    params: categoriesValidation.categoryIdParamsSchema,
    body: categoriesValidation.updateCategorySchema,
  }),
  asyncHandler(categoriesController.update)
);
adminCategoriesRouter.delete(
  "/:categoryId",
  validate({ params: categoriesValidation.categoryIdParamsSchema }),
  asyncHandler(categoriesController.remove)
);

export const adminServiceAreasRouter = Router();
adminServiceAreasRouter.use(authenticate, authorize(ROLES.ADMIN));
adminServiceAreasRouter.get("/", asyncHandler(areasController.listAdmin));
adminServiceAreasRouter.post(
  "/",
  validate({ body: areasValidation.createServiceAreaSchema }),
  asyncHandler(areasController.create)
);
adminServiceAreasRouter.patch(
  "/:areaId",
  validate({
    params: areasValidation.areaIdParamsSchema,
    body: areasValidation.updateServiceAreaSchema,
  }),
  asyncHandler(areasController.update)
);
adminServiceAreasRouter.delete(
  "/:areaId",
  validate({ params: areasValidation.areaIdParamsSchema }),
  asyncHandler(areasController.remove)
);

export const adminOperatorsRouter = Router();
adminOperatorsRouter.use(authenticate, authorize(ROLES.ADMIN));
adminOperatorsRouter.get("/", asyncHandler(operatorsController.list));
adminOperatorsRouter.post(
  "/",
  validate({ body: operatorsController.createOperatorSchema }),
  asyncHandler(operatorsController.create)
);
adminOperatorsRouter.patch(
  "/:operatorId",
  validate({ body: operatorsController.updateOperatorSchema }),
  asyncHandler(operatorsController.update)
);
adminOperatorsRouter.delete("/:operatorId", asyncHandler(operatorsController.remove));
