
import "dotenv/config";
import { createHmac } from "node:crypto";

const BASE_URL = "http://localhost:5000";
const SECRET = process.env.PAYMENT_WEBHOOK_SECRET;

if (!SECRET) {
    throw new Error("PAYMENT_WEBHOOK_SECRET is missing");
}

const timestamp = Math.floor(Date.now() / 1000);

const payload = {
    id: "evt_tomato_test_20261226_001",
    type: "payment.succeeded",
    data: {
        order_id: "e9c03339-c9cf-4e2a-9799-189c8abf969b",
        amount: 200,
    },
};

// Preserve the exact bytes used to generate the signature.
const rawBody = Buffer.from(JSON.stringify(payload));

const signature = createHmac("sha256", SECRET)
    .update(`${timestamp}.`)
    .update(rawBody)
    .digest("hex");

const headers = {
    "Content-Type": "application/json",
    "X-Signature": `t=${timestamp},v1=${signature}`,
};

async function sendWebhook(label) {
    const response = await fetch(`${BASE_URL}/api/payments/webhook`, {
        method: "POST",
        headers,
        body: rawBody,
    });

    const result = await response.json();

    console.log(`\n${label}`);
    console.log("HTTP Status:", response.status);
    console.log("Response:", result);
}

await sendWebhook("FIRST WEBHOOK DELIVERY");
await sendWebhook("DUPLICATE WEBHOOK DELIVERY");
