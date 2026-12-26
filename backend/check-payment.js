import "dotenv/config";
import { db } from "./src/config/db.js";

async function main() {
    try {
        // Use the same connection pattern as your working application.
        const payment = await db.orm.public.Payment
            .whereUnique({
                orderId: "e9c03339-c9cf-4e2a-9799-189c8abf969b",
            })
            .first();

        console.log("Payment record:", payment);
    } finally {
        await db.close();
    }
}

main().catch(console.error);