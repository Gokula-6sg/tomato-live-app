
import { z } from "zod";

export const paymentWebhookSchema = z.object({
    id: z.string().min(1, "Webhook event ID is required"),

    type: z.literal("payment.succeeded"),

    data: z.object({
        order_id: z.string().uuid("Invalid order ID"),

        amount: z.coerce.number().positive(
            "Payment amount must be greater than zero"
        ),
    }).strict(),
}).strict();
