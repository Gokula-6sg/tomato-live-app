
import { redis } from "../../config/redis.js";
import { db } from "../../config/db.js";
import { getIO } from "../../config/socket.js";

const RIDER_GEO_KEY = "riders:geo";
const LOCATION_TTL = 60;

const ACTIVE_ORDER_STATUSES = ["READY", "PICKED_UP"];

export async function updateRiderLocation({
                                              riderId,
                                              lat,
                                              lng,
                                          }) {
    const updatedAt = Date.now();

    // 1. Update Redis GEO and latest location.
    const result = await redis
        .multi()
        .geoadd(RIDER_GEO_KEY, lng, lat, riderId)
        .set(
            `rider:location:${riderId}`,
            JSON.stringify({
                lat,
                lng,
                updatedAt,
            }),
            "EX",
            LOCATION_TTL
        )
        .exec();

    if (!result || result.some(([error]) => error)) {
        throw new Error("Failed to update rider location");
    }

    // 2. Find orders currently assigned to this rider.
    const assignedOrders = await db.orm.public.Order
        .where({ riderId })
        .all();

    const activeOrders = assignedOrders.filter((order) =>
        ACTIVE_ORDER_STATUSES.includes(order.status)
    );

    // 3. Broadcast location only to authorized order rooms.
    try {
        const io = getIO();

        for (const order of activeOrders) {
            io.to(`order:${order.id}`).emit("rider:location", {
                orderId: order.id,
                riderId,
                lat,
                lng,
                updatedAt,
            });
        }
    } catch (error) {
        console.error(
            "Rider location broadcast failed:",
            error.message
        );
    }

    // 4. Return updated location.
    return {
        riderId,
        lat,
        lng,
        updatedAt,
    };
}
