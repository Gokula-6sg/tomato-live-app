
import { createOrder } from "./order.service.js";
import { ApiError } from "../../utils/ApiError.js";
import { db } from "../../config/db.js";
import { updateOrderStatus } from "./order-status.service.js";

export const createOrderController = async (req, res) => {
    if (req.user.role !== "customer") {
        throw new ApiError(
            403,
            "Only customers can create orders"
        );
    }

    const result = await createOrder({
        userId: req.user.id,
        restaurantId: req.body.restaurantId,
        items: req.body.items,
        idempotencyKey: req.idempotencyKey,
    });

    res.status(result.replayed ? 200 : 201).json({
        success: true,
        message: result.replayed
            ? "Existing order returned"
            : "Order created successfully",
        data: {
            id: result.order.id,
            status: result.order.status,
            total: result.order.total.toString(),
            items: result.order.items,
            payment: result.order.payment,
        },
    });
};

export const getOrderController = async (req, res) => {
    const order = await db.orm.public.Order
        .whereUnique({ id: req.params.id })
        .include("items")
        .include("payment")
        .first();

    if (!order) {
        throw new ApiError(404, "Order not found");
    }

    const user = req.user;

    let authorized = user.role === "admin";

    if (user.role === "customer") {
        authorized = order.customerId === user.id;
    }

    if (user.role === "restaurant") {
        const restaurant = await db.orm.public.Restaurant
            .whereUnique({ id: order.restaurantId })
            .first();

        authorized = restaurant?.ownerId === user.id;
    }

    if (user.role === "rider") {
        const rider = await db.orm.public.Rider
            .whereUnique({ userId: user.id })
            .first();

        authorized = Boolean(
            rider && order.riderId === rider.id
        );
    }

    if (!authorized) {
        throw new ApiError(403, "Access forbidden");
    }

    res.status(200).json({
        success: true,
        data: {
            id: order.id,
            status: order.status,
            total: order.total.toString(),
            items: order.items,
            payment: order.payment,
        },
    });
};

export const updateOrderStatusController = async (req, res) => {
    const order = await updateOrderStatus({
        orderId: req.params.id,
        userId: req.user.id,
        role: req.user.role,
        nextStatus: req.body.status,
    });

    res.status(200).json({
        success: true,
        message: "Order status updated successfully",
        data: {
            id: order.id,
            status: order.status,
            total: order.total.toString(),
        },
    });
};
