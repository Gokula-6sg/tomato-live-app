import { db } from "../src/config/db.js";

const model = db.orm.public.Order;

console.log("\n--- updateFirst ---");
console.log(model.updateFirst.toString());

console.log("\n--- forUpdate ---");
console.log(model.forUpdate.toString());

console.log("\n--- where ---");
console.log(model.where.toString());

console.log("\n--- transaction ---");
console.log(db.transaction.toString());

await db.close();