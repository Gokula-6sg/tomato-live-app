import { db } from "../src/config/db.js";

const models = [
    ["Order", db.orm.public.Order],
    ["DispatchOffer", db.orm.public.DispatchOffer],
];

for (const [name, model] of models) {
    console.log(`\n--- ${name}.updateFirst ---`);
    console.log(model.updateFirst.toString());
}

await db.close();