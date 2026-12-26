
import { Router } from "express";

import { paymentWebhookController } from "./payment.controller.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

const router = Router();

router.post(
    "/webhook",
    asyncHandler(paymentWebhookController)
);

export default router;
