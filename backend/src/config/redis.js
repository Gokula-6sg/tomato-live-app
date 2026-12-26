import "dotenv/config";
import Redis from "ioredis";

if (!process.env.REDIS_URL) {
    throw new Error("REDIS_URL is missing from environment");
}

export const redis = new Redis(process.env.REDIS_URL, {
    maxRetriesPerRequest: null,
    enableReadyCheck: true,

    retryStrategy(times) {
        if (times > 3) return null;
        return Math.min(times * 500, 2000);
    },
});

redis.on("connect", () => {
    console.log("Redis connected");
});

redis.on("error", (error) => {
    console.error("Redis error:", error.message);
});