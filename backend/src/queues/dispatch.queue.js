import { Queue } from "bullmq";
import { redis } from "../config/redis.js";

export const dispatchQueue = new Queue("order-dispatch", {
    connection: redis,
    defaultJobOptions: {
        attempts: 3,
        backoff: {
            type: "exponential",
            delay: 1000,
        },
        removeOnComplete: {
            age: 3600,
            count: 1000,
        },
        removeOnFail: {
            age: 86400,
        },
    },
});