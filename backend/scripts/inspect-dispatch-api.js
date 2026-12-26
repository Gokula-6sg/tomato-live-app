import { db } from "../src/config/db.js";

const model = db.orm.public.DispatchOffer;

console.log("DispatchOffer methods:");
console.log(
    Object.getOwnPropertyNames(Object.getPrototypeOf(model))
);

console.log("\nRider methods:");
console.log(
    Object.getOwnPropertyNames(
        Object.getPrototypeOf(db.orm.public.Rider)
    )
);

await db.close();