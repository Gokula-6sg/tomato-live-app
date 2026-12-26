
import { db } from "../../config/db.js";
import { getIO } from "../../config/socket.js";
import { ApiError } from "../../utils/ApiError.js";
import { canTransition } from "./order.state.js";
import { canRoleTransition } from "./order.permissions.js";
import { dispatchQueue } from "../../queues/dispatch.queue.js";
export async function updateOrderStatus({
                                            orderId,
                                            userId,
                                            role,
                                            nextStatus,
                                        }) {
    // Perform the database transaction first.
    const updatedOrder = await db.transaction(async (tx) => {
        const orderModel = tx.orm.public.Order;

        // 1. Lock the order row.
        const order = await orderModel
            .whereUnique({ id: orderId })
            .forUpdate()
            .first();

        if (!order) {
            throw new ApiError(404, "Order not found");
        }

        // 2. Validate state transition.
        if (!canTransition(order.status, nextStatus)) {
            throw new ApiError(
                409,
                `Cannot change order from ${order.status} to ${nextStatus}`
            );
        }

        // 3. Validate role permissions.
        if (!canRoleTransition(role, order.status, nextStatus)) {
            throw new ApiError(
                403,
                "You are not allowed to perform this status update"
            );
        }

        // 4. Verify ownership.
        if (role === "customer") {
            if (order.customerId !== userId) {
                throw new ApiError(403, "You do not own this order");
            }
        }

        if (role === "restaurant") {
            const restaurant = await tx.orm.public.Restaurant
                .whereUnique({ id: order.restaurantId })
                .first();

            if (!restaurant || restaurant.ownerId !== userId) {
                throw new ApiError(403, "You do not own this restaurant");
            }
        }

        if (role === "rider") {
            const rider = await tx.orm.public.Rider
                .whereUnique({ userId })
                .first();

            if (!rider || order.riderId !== rider.id) {
                throw new ApiError(403, "This order is not assigned to you");
            }
        }

        if (!["customer", "restaurant", "rider", "admin"].includes(role)) {
            throw new ApiError(403, "Invalid role");
        }

        // 5. Update while holding the row lock.
        await orderModel
            .whereUnique({ id: orderId })
            .updateFirst({ status: nextStatus });

        // 6. Retrieve updated order.
        const result = await orderModel
            .whereUnique({ id: orderId })
            .first();

        if (!result || result.status !== nextStatus) {
            throw new ApiError(409, "Order status update failed");
        }

        return result;
    });

    // Transaction has committed successfully.
    // Now broadcast the update to authorized subscribers.
    try {
        getIO().to(`order:${orderId}`).emit("order:update", {
            orderId: updatedOrder.id,
            status: updatedOrder.status,
            updatedAt: updatedOrder.updatedAt,
        });
    } catch (error) {
        // A socket notification failure must not undo a committed order update.
        console.error("Order update broadcast failed:", error.message);
    }

    if (nextStatus === "READY") {
        await dispatchQueue.add(
            "dispatch-order",
            { orderId },
            { jobId: `dispatch-${orderId}` }
        );

        console.log(`Dispatch job queued for order: ${orderId}`);
    }

    return updatedOrder;
}
