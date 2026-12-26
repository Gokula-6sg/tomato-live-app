import "dotenv/config";
import { createHmac } from "node:crypto";
import { verifyWebhookSignature } from "../backend/src/modules/payments/payment-signature.js";

const secret = process.env.PAYMENT_WEBHOOK_SECRET;

if (!secret) {
    throw new Error("PAYMENT_WEBHOOK_SECRET is missing");
}

const timestamp = Math.floor(Date.now() / 1000);

const payload = {
    id: "evt_test_001",
    type: "payment.succeeded",
    data: {
        order_id: "e9c03339-c9cf-4e2a-9799-189c8abf969b",
        amount: 200,
    },
};

const rawBody = Buffer.from(JSON.stringify(payload));

const signature = createHmac("sha256", secret)
    .update(`${timestamp}.`)
    .update(rawBody)
    .digest("hex");

const validSignature = `t=${timestamp},v1=${signature}`;

const validResult = verifyWebhookSignature({
    signature: validSignature,
    rawBody,
    secret,
});

const invalidResult = verifyWebhookSignature({
    signature: `t=${timestamp},v1=${"0".repeat(64)}`,
    rawBody,
    secret,
});

const expiredResult = verifyWebhookSignature({
    signature: `t=${timestamp - 600},v1=${signature}`,
    rawBody,
    secret,
});

console.log("Valid signature:", validResult);
console.log("Invalid signature:", invalidResult);
console.log("Expired signature:", expiredResult);

if (
    validResult !== true ||
    invalidResult !== false ||
    expiredResult !== false
) {
    throw new Error("Signature verification test failed");
}

console.log("\nAll signature tests passed!");
