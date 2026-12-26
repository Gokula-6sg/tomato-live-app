import argon2 from "argon2";
import { db } from "../src/config/db.js";

async function main() {
    const email = "rider@test.com";

    let user = await db.orm.public.User
        .whereUnique({ email })
        .first();

    if (!user) {
        user = await db.orm.public.User.create({
            name: "Test Rider",
            email,
            passwordHash: await argon2.hash("Rider@123"),
            role: "rider",
        });
    }

    let rider = await db.orm.public.Rider
        .whereUnique({ userId: user.id })
        .first();

    if (!rider) {
        rider = await db.orm.public.Rider.create({
            userId: user.id,
            capacity: 2,
            isOnline: true,
        });
    }

    console.log("Rider created/found:");
    console.log("User ID:", user.id);
    console.log("Rider ID:", rider.id);
    console.log("Email:", email);

    await db.close();
}

main().catch(async (error) => {
    console.error(error);
    await db.close();
    process.exit(1);
});