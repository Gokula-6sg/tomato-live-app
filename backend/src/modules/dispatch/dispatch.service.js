import { db } from "../../config/db.js";
import { ApiError } from "../../utils/ApiError.js";
import { findNearbyRiders } from "../riders/find-nearby-riders.service.js";

const ACTIVE_ORDER_STATUSES = ["READY", "PICKED_UP"];

export async function dispatchOrder(orderId) {
    // 1. Fetch order and restaurant.
    const order = await db.orm.public.Order
        .whereUnique({ id: orderId })
        .include("restaurant")
        .first();

    if (!order) {
        throw new ApiError(404, "Order not found");
    }

    if (order.status !== "READY" || order.riderId) {
        return { dispatched: false, reason: "Order is not dispatchable" };
    }

    const restaurant = order.restaurant;

    if (
        restaurant.latitude == null ||
        restaurant.longitude == null
    ) {
        throw new ApiError(400, "Restaurant coordinates are missing");
    }

    // 2. Find nearby riders.
    const nearbyRiders = await findNearbyRiders({
        lat: restaurant.latitude,
        lng: restaurant.longitude,
        radiusKm: 5,
        limit: 20,
    });

    if (!nearbyRiders.length) {
        return { dispatched: false, reason: "No nearby riders" };
    }

    // 3. Process candidates under an order lock.
    return db.transaction(async (tx) => {
        const lockedOrder = await tx.orm.public.Order
            .whereUnique({ id: orderId })
            .forUpdate()
            .first();

        if (
            !lockedOrder ||
            lockedOrder.status !== "READY" ||
            lockedOrder.riderId
        ) {
            return {
                dispatched: false,
                reason: "Order is no longer available",
            };
        }

        // 4. Find riders already offered this order.
        const previousOffers = await tx.orm.public.DispatchOffer
            .where({ orderId })
            .all();

        const now = Date.now();

        const previouslyOffered = new Set(
            previousOffers
                .filter(
                    (offer) =>
                        offer.status === "PENDING" &&
                        new Date(offer.expiresAt).getTime() > now
                )
                .map((offer) => offer.riderId)
        );

        for (const candidate of nearbyRiders) {
            if (previouslyOffered.has(candidate.riderId)) {
                continue;
            }

            // 5. Lock candidate rider.
            const rider = await tx.orm.public.Rider
                .whereUnique({ id: candidate.riderId })
                .forUpdate()
                .first();

            if (!rider || !rider.isOnline) {
                continue;
            }

            // 6. Check active assignments.
            // 1. Count currently assigned active orders
            const assignedOrders = await tx.orm.public.Order
                .where({ riderId: rider.id })
                .all();

            const activeOrders = assignedOrders.filter((assigned) =>
                ACTIVE_ORDER_STATUSES.includes(assigned.status)
            );

// 2. Count other unexpired pending offers
            const riderOffers = await tx.orm.public.DispatchOffer
                .where({
                    riderId: rider.id,
                    status: "PENDING",
                })
                .all();


            const reservedOffers = riderOffers.filter(
                (offer) => new Date(offer.expiresAt).getTime() > now
            );

// 3. Enforce total capacity
            const occupiedCapacity = activeOrders.length + reservedOffers.length;

            if (occupiedCapacity >= rider.capacity) {
                continue;
            }

            // 7. Create a 30-second offer.
            const expiresAt = new Date(Date.now() + 30_000);

            const offer = await tx.orm.public.DispatchOffer.create({
                orderId,
                riderId: rider.id,
                status: "PENDING",
                expiresAt,
            });

            return {
                dispatched: true,
                offer: {
                    id: offer.id,
                    orderId,
                    riderId: rider.id,
                    expiresAt,
                    distanceKm: candidate.distanceKm,
                },
            };
        }

        return {
            dispatched: false,
            reason: "No eligible riders available",
        };
    });
}