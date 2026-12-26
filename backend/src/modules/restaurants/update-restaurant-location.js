import "dotenv/config";
import { db } from "../../config/db.js";

const restaurantId = "26bab718-5316-42ac-9fd8-63625c551dfc";

await db.orm.public.Restaurant
    .whereUnique({ id: restaurantId })
    .updateFirst({
        latitude: 13.0827,
        longitude: 80.2707,
    });

console.log("Restaurant coordinates updated successfully");

process.exit(0);