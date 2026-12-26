
import { ApiError } from "../../utils/ApiError.js";
import { verifyWebhookSignature } from "./payment-signature.js";
import { paymentWebhookSchema } from "./payment.validation.js";
import { processSuccessfulPayment } from "./payment.service.js";

export const paymentWebhookController = async (req, res) => {
    // 1. Verify the original request body signature.
    const signature = req.get("X-Signature");

    const isValid = verifyWebhookSignature({
        signature,
        rawBody: req.rawBody,
    });

    if (!isValid) {
        throw new ApiError(401, "Invalid or expired webhook signature");
    }

    // 2. Validate the webhook payload.
    const validation = paymentWebhookSchema.safeParse(req.body);

    if (!validation.success) {
        throw new ApiError(400, "Invalid payment webhook payload", {
            issues: validation.error.issues,
        });
    }

    const { id, type, data } = validation.data;

    // 3. Process successful payment.
    if (type !== "payment.succeeded") {
        throw new ApiError(400, "Unsupported payment event");
    }

    const result = await processSuccessfulPayment({
        eventId: id,
        orderId: data.order_id,
        amount: data.amount,
    });

    // 4. Respond to the payment provider.
    return res.status(200).json({
        success: true,
        eventId: id,
        ...result,
    });
};
