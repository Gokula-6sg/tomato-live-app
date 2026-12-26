import { redis } from "../src/config/redis.js";
import { updateRiderLocation } from "../src/modules/riders/rider-location.service.js";
import { findNearbyRiders } from "../src/modules/riders/find-nearby-riders.service.js";

try {
    // Example location: Chennai
    const center = {
        lat: 13.0827,
        lng: 80.2707,
    };

    await updateRiderLocation({
        riderId: "test-rider-1",
        lat: 13.0837,
        lng: 80.2717,
    });

    await updateRiderLocation({
        riderId: "test-rider-2",
        lat: 13.0850,
        lng: 80.2750,
    });

    const riders = await findNearbyRiders({
        ...center,
        radiusKm: 5,
        limit: 20,
    });

    console.log("Nearby riders:", riders);
} catch (error) {
    console.error("Nearby rider test failed:", error);
} finally {
    await redis.del(
        "riders:geo",
        "rider:location:test-rider-1",
        "rider:location:test-rider-2"
    );

    await redis.quit();
}