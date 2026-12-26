
import Decimal from "decimal.js";
import { db } from "../../config/db.js";
import { ApiError } from "../../utils/ApiError.js";

export async function processSuccessfulPayment({
                                                   eventId,
                                                   orderId,
                                                   amount,
                                               }) {
    // Check whether this webhook event was already processed.
    const existingEvent = await db.orm.public.Payment
        .whereUnique({ providerEventId: eventId })
        .first();

    if (existingEvent) {
        const sameOrder = existingEvent.orderId === orderId;
        const sameAmount = new Decimal(existingEvent.amount.toString())
            .equals(new Decimal(String(amount)));

        if (!sameOrder || !sameAmount) {
            throw new ApiError(409, "Webhook event ID was reused with different data");
        }

        return {
            processed: true,
            replayed: true,
            message: "Webhook event already processed",
        };
    }

    return db.transaction(async (tx) => {
        const orderModel = tx.orm.public.Order;
        const paymentModel = tx.orm.public.Payment;

        // Lock the order to serialize payment processing for this order.
        const order = await orderModel
            .whereUnique({ id: orderId })
            .forUpdate()
            .first();

        if (!order) {
            throw new ApiError(404, "Order not found");
        }

        const payment = await paymentModel
            .whereUnique({ orderId })
            .forUpdate()
            .first();

        if (!payment) {
            throw new ApiError(404, "Payment record not found");
        }

        const expectedAmount = new Decimal(payment.amount.toString());
        const receivedAmount = new Decimal(String(amount));

        if (!expectedAmount.equals(receivedAmount)) {
            throw new ApiError(400, "Payment amount does not match order total");
        }

        // A different valid event may arrive after payment has succeeded.
        if (payment.status === "SUCCEEDED") {
            return {
                processed: true,
                replayed: true,
                message: "Payment already completed",
            };
        }

        if (payment.status !== "PENDING") {
            throw new ApiError(409, "Payment cannot be processed in its current state");
        }

        await paymentModel
            .whereUnique({ id: payment.id })
            .updateFirst({
                status: "SUCCEEDED",
                providerEventId: eventId,
            });

        return {
            processed: true,
            replayed: false,
            orderId,
            paymentId: payment.id,
            paymentStatus: "SUCCEEDED",
        };
    });
}
