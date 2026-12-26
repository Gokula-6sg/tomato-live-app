import { dispatchOrder } from "./src/modules/dispatch/dispatch.service.js";

const orderId = "7cf75d2f-bfa8-4515-a34c-6c5d059263c9";

try {
    const result = await dispatchOrder(orderId);
    console.log("Dispatch result:", result);
} catch (error) {
    console.error("Dispatch failed:", error);
}

process.exit(0);