
import { db } from "../../config/db.js";
import { ApiError } from "../../utils/ApiError.js";

const ACTIVE_ORDER_STATUSES = ["READY", "PICKED_UP"];

export async function acceptDispatchOffer({ offerId, userId }) {
    const initialOffer = await db.orm.public.DispatchOffer
        .whereUnique({ id: offerId })
        .first();

    if (!initialOffer) {
        throw new ApiError(404, "Offer not found");
    }

    const transactionResult = await db.transaction(async (tx) => {
        const orderModel = tx.orm.public.Order;
        const riderModel = tx.orm.public.Rider;
        const offerModel = tx.orm.public.DispatchOffer;

        // 1. Lock order
        const order = await orderModel
            .whereUnique({ id: initialOffer.orderId })
            .forUpdate()
            .first();

        if (!order) {
            throw new ApiError(404, "Order not found");
        }

        // 2. Lock rider
        const rider = await riderModel
            .whereUnique({ id: initialOffer.riderId })
            .forUpdate()
            .first();

        if (!rider || rider.userId !== userId) {
            throw new ApiError(403, "This offer does not belong to you");
        }

        // 3. Lock offer
        const offer = await offerModel
            .whereUnique({ id: offerId })
            .forUpdate()
            .first();

        if (!offer || offer.status !== "PENDING") {
            throw new ApiError(409, "Offer is no longer available");
        }

        // 4. Check expiry
        if (new Date(offer.expiresAt).getTime() <= Date.now()) {
            await offerModel
                .whereUnique({ id: offer.id })
                .updateFirst({
                    status: "EXPIRED",
                    respondedAt: new Date(),
                });

            return { expired: true };
        }

        // 5. Check order availability
        if (order.status !== "READY" || order.riderId) {
            throw new ApiError(409, "Order is no longer available");
        }

        // 6. Check rider availability
        if (!rider.isOnline) {
            throw new ApiError(409, "Rider is offline");
        }

        // 7. Check rider capacity
        // 1. Count assigned active orders
        const assignedOrders = await orderModel
            .where({ riderId: rider.id })
            .all();

        const activeOrders = assignedOrders.filter((item) =>
            ACTIVE_ORDER_STATUSES.includes(item.status)
        );

// 2. Count other unexpired pending offers
        const riderOffers = await offerModel
            .where({
                riderId: rider.id,
                status: "PENDING",
            })
            .all();

        const now = Date.now();

        const reservedOffers = riderOffers.filter(
            (item) =>
                item.id !== offer.id &&
                new Date(item.expiresAt).getTime() > now
        );

// 3. Enforce capacity
        const occupiedCapacity =
            activeOrders.length + reservedOffers.length;

        if (occupiedCapacity >= rider.capacity) {
            throw new ApiError(409, "Rider capacity reached");
        }

        // 8. Assign rider
        await orderModel
            .whereUnique({ id: order.id })
            .updateFirst({
                riderId: rider.id,
            });

        // 9. Accept offer
        await offerModel
            .whereUnique({ id: offer.id })
            .updateFirst({
                status: "ACCEPTED",
                respondedAt: new Date(),
            });

        return {
            success: true,
            orderId: order.id,
            riderId: rider.id,
            offerId: offer.id,
            status: "ACCEPTED",
        };
    });

    // IMPORTANT: This check must be outside the transaction.
    if (transactionResult.expired) {
        throw new ApiError(409, "Offer has expired");
    }

    return transactionResult;
}
