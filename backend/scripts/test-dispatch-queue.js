import { Worker } from "bullmq";
import { redis } from "../src/config/redis.js";
import { dispatchQueue } from "../src/queues/dispatch.queue.js";

const worker = new Worker(
    "order-dispatch",
    async (job) => {
        console.log("Processing job:", job.name);
        console.log("Job data:", job.data);

        return { processed: true };
    },
    {
        connection: redis,
        concurrency: 5,
    }
);

try {
    await worker.waitUntilReady();

    const completion = new Promise((resolve, reject) => {
        worker.once("completed", (job, result) => {
            resolve({ jobId: job.id, result });
        });

        worker.once("failed", (job, error) => {
            reject(error);
        });
    });

    await dispatchQueue.add("connection-test", {
        message: "Tomato Live BullMQ is working!",
    });

    const result = await Promise.race([
        completion,
        new Promise((_, reject) =>
            setTimeout(() => reject(new Error("Job timed out")), 10000)
        ),
    ]);

    console.log("BullMQ test successful:", result);
} catch (error) {
    console.error("BullMQ test failed:", error.message);
} finally {
    await worker.close();
    await dispatchQueue.close();
    await redis.quit();
}