import { z } from "zod";
import { ORDER_STATUS } from "./order.state.js";

const allowedStatuses = Object.values(ORDER_STATUS);

export const updateOrderStatusSchema = z.object({
    status: z.enum(allowedStatuses),
});

export function validateOrderStatus(req, res, next) {
    const result = updateOrderStatusSchema.safeParse(req.body);

    if (!result.success) {
        return res.status(400).json({
            success: false,
            error: {
                code: "VALIDATION_ERROR",
                message: "Invalid order status",
            },
        });
    }

    req.body = result.data;
    next();
}