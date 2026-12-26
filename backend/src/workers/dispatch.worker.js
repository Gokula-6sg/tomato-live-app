import { Worker } from "bullmq";
import { redis } from "../config/redis.js";
import { dispatchOrder } from "../modules/dispatch/dispatch.service.js";

export function startDispatchWorker() {
    const worker = new Worker(
        "order-dispatch",
        async (job) => {
            const { orderId } = job.data;

            console.log(`Processing dispatch job for order: ${orderId}`);

            const result = await dispatchOrder(orderId);

            console.log(`Dispatch result for ${orderId}:`, result);

            return result;
        },
        {
            connection: redis,
            concurrency: 10,
        }
    );

    worker.on("completed", (job, result) => {
        console.log(`Dispatch job ${job.id} completed:`, result);
    });

    worker.on("failed", (job, error) => {
        console.error(`Dispatch job ${job?.id} failed:`, error.message);
    });

    worker.on("error", (error) => {
        console.error("Dispatch worker error:", error.message);
    });

    console.log("Dispatch worker started");

    return worker;
}