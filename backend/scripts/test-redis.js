import { redis } from "../src/config/redis.js";
import "dotenv/config";
try {
    const result = await redis.ping();

    console.log("Redis connection:", result);

    await redis.set("tomato-live:test", "connected");
    console.log(
        "Redis test value:",
        await redis.get("tomato-live:test")
    );
} catch (error) {
    console.error("Redis test failed:", error.message);
} finally {
    await redis.quit();
}


