import { findNearbyRiders } from "../backend/src/modules/riders/find-nearby-riders.service.js";

const riders = await findNearbyRiders({
    lat: 13.0827,
    lng: 80.2707,
    radiusKm: 5,
    limit: 20,
});

console.log("Nearby riders:", riders);

process.exit(0);