import { redis } from "../../config/redis.js";

const RIDER_GEO_KEY = "riders:geo";

export async function findNearbyRiders({
                                           lat,
                                           lng,
                                           radiusKm = 5,
                                           limit = 20,
                                       }) {
    // 1. Search Redis GEO for nearby riders.
    const results = await redis.call(
        "GEOSEARCH",
        RIDER_GEO_KEY,
        "FROMLONLAT",
        String(lng),
        String(lat),
        "BYRADIUS",
        String(radiusKm),
        "km",
        "ASC",
        "COUNT",
        String(limit),
        "WITHDIST"
    );

    if (!results.length) return [];

    // 2. Extract rider IDs.
    const riderIds = results.map(([riderId]) => riderId);

    // 3. Retrieve their latest location records.
    const locationRecords = await redis.mget(
        ...riderIds.map(id => `rider:location:${id}`)
    );

    // 4. Exclude expired/offline riders.
    const nearbyRiders = [];

    for (let i = 0; i < riderIds.length; i++) {
        const record = locationRecords[i];

        if (!record) continue;

        const location = JSON.parse(record);

        nearbyRiders.push({
            riderId: riderIds[i],
            lat: location.lat,
            lng: location.lng,
            distanceKm: Number(results[i][1]),
            updatedAt: location.updatedAt,
        });
    }

    return nearbyRiders;
}