
import { z } from "zod";
import { ApiError } from "../../utils/ApiError.js";

const createOrderSchema = z.object({
    restaurantId: z.string().uuid(),

    items: z.array(
        z.object({
            menuItemId: z.string().uuid(),
            quantity: z.number().int().min(1).max(20),
        })
    ).min(1).max(50),
}).superRefine((data, ctx) => {
    const ids = data.items.map(item => item.menuItemId);

    if (new Set(ids).size !== ids.length) {
        ctx.addIssue({
            code: "custom",
            message: "Duplicate menu items are not allowed",
            path: ["items"],
        });
    }
});

export const validateCreateOrder = (req, res, next) => {
    const result = createOrderSchema.safeParse(req.body);

    if (!result.success) {
        return next(new ApiError(400, "Invalid order details"));
    }

    const key = req.get("Idempotency-Key");

    if (!key || key.length < 8 || key.length > 128) {
        return next(
            new ApiError(400, "Valid Idempotency-Key header required")
        );
    }

    req.body = result.data;
    req.idempotencyKey = key;

    next();
};
