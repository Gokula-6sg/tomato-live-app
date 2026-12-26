import { db } from "../../config/db.js";
import { ApiError } from "../../utils/ApiError.js";
import { acceptDispatchOffer } from "../dispatch/accept-offer.service.js";

export const getRiderOffersController = async (req, res) => {
    if (req.user.role !== "rider") {
        throw new ApiError(403, "Only riders can view offers");
    }

    const rider = await db.orm.public.Rider
        .whereUnique({ id: req.params.id })
        .first();

    if (!rider || rider.userId !== req.user.id) {
        throw new ApiError(403, "You cannot view these offers");
    }

    const offers = await db.orm.public.DispatchOffer
        .where({ riderId: rider.id })
        .all();

    const pendingOffers = offers
        .filter(
            (offer) =>
                offer.status === "PENDING" &&
                new Date(offer.expiresAt).getTime() > Date.now()
        )
        .map((offer) => ({
            offer_id: offer.id,
            order_id: offer.orderId,
            expires_at: offer.expiresAt,
        }));

    res.status(200).json({ offers: pendingOffers });
};

export const acceptRiderOfferController = async (req, res) => {
    if (req.user.role !== "rider") {
        throw new ApiError(403, "Only riders can accept offers");
    }

    const result = await acceptDispatchOffer({
        offerId: req.params.offerId,
        userId: req.user.id,
    });

    res.status(200).json({
        success: true,
        message: "Dispatch offer accepted",
        data: result,
    });
};