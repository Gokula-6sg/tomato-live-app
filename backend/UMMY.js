
import "dotenv/config";

import { db } from "./src/config/db.js";
import { dispatchOrder } from "./src/modules/dispatch/dispatch.service.js";
import { acceptDispatchOffer } from "./src/modules/dispatch/accept-offer.service.js";
import { updateRiderLocation } from "./src/modules/riders/rider-location.service.js";

const ORDER_ID = "e9c03339-c9cf-4e2a-9799-189c8abf969b";

async function main() {
    try {
        // 1. Find order and its restaurant
        const order = await db.orm.public.Order
            .whereUnique({ id: ORDER_ID })
            .include("restaurant")
            .first();

        if (!order) throw new Error("Order not found");

        // 2. Find the test rider
        const riders = await db.orm.public.Rider
            .where({ isOnline: true })
            .all();

        if (!riders.length) throw new Error("No online riders");

        const rider = riders[0];

        // 3. Refresh rider location
        await updateRiderLocation({
            riderId: rider.id,
            lat: order.restaurant.latitude,
            lng: order.restaurant.longitude,
        });

        // 4. Create dispatch offer
        const dispatch = await dispatchOrder(ORDER_ID);
        console.log("DISPATCH:", dispatch);

        if (!dispatch.dispatched) {
            throw new Error(dispatch.reason);
        }

        // 5. Accept immediately
        const acceptance = await acceptDispatchOffer({
            offerId: dispatch.offer.id,
            userId: rider.userId,
        });

        console.log("ACCEPTANCE:", acceptance);

        // 6. Verify database records
        const updatedOrder = await db.orm.public.Order
            .whereUnique({ id: ORDER_ID })
            .first();

        const updatedOffer = await db.orm.public.DispatchOffer
            .whereUnique({ id: dispatch.offer.id })
            .first();

        console.log("FINAL ORDER:", {
            status: updatedOrder.status,
            riderId: updatedOrder.riderId,
        });

        console.log("FINAL OFFER:", {
            status: updatedOffer.status,
        });

    } catch (error) {
        console.error("TEST FAILED:", error.message);
    }
}

main();
