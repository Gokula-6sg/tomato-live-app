import { Router } from "express";

import { authenticate } from "../../middlewares/auth.middleware.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import {
    getRiderOffersController,
    acceptRiderOfferController,
} from "./rider-offer.controller.js";
import { validateRiderLocation } from "./rider-location.validation.js";
import { updateRiderLocationController } from "./rider-location.controller.js";

const router = Router();

router.post(
    "/:id/location",
    authenticate,
    validateRiderLocation,
    asyncHandler(updateRiderLocationController)
);
router.get(
    "/:id/offers",
    authenticate,
    asyncHandler(getRiderOffersController)
);

router.post(
    "/:id/offers/:offerId/accept",
    authenticate,
    asyncHandler(acceptRiderOfferController)
);

export default router;