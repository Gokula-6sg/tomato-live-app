
import { Router } from "express";

import {
    createOrderController,
    getOrderController, updateOrderStatusController,
} from "./order.controller.js";

import { validateCreateOrder } from "./order.validation.js";

import { authenticate } from "../../middlewares/auth.middleware.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import {validateOrderStatus} from "./order-status.validation.js";

const router = Router();

router.use(authenticate);

router.post(
    "/",
    validateCreateOrder,
    asyncHandler(createOrderController)
);

router.get(
    "/:id",
    asyncHandler(getOrderController)
);

router.post(
    "/:id/status",
    validateOrderStatus,
    authenticate,
    asyncHandler(updateOrderStatusController)
);
export default router;
