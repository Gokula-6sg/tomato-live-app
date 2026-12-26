import { db } from "./src/config/db.js";

const orderId = "7cf75d2f-bfa8-4515-a34c-6c5d059263c9";
const offerId = "bfcf815e-2753-4cdd-afd3-aeb5c5115469";

const order = await db.orm.public.Order
    .whereUnique({ id: orderId })
    .first();

const offer = await db.orm.public.DispatchOffer
    .whereUnique({ id: offerId })
    .first();

console.log("Order assignment:", {
    orderId: order.id,
    status: order.status,
    riderId: order.riderId,
});

console.log("Offer record:", {
    offerId: offer.id,
    status: offer.status,
    riderId: offer.riderId,
});

process.exit(0);