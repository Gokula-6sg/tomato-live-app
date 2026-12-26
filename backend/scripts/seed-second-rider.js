
import "dotenv/config";
import argon2 from "argon2";
import { db } from "../src/config/db.js";

async function main() {
    try {
        // Explicitly establish the PostgreSQL connection
        await db.connect();
        console.log("Database connected.");

        const email = "rider2@test.com";
        const password = "Rider2@123";

        let user = await db.orm.public.User
            .whereUnique({ email })
            .first();

        if (!user) {
            user = await db.orm.public.User.create({
                name: "Test Rider 2",
                email,
                passwordHash: await argon2.hash(password),
                role: "rider",
            });

            console.log("Second rider user created.");
        } else {
            console.log("Second rider user already exists.");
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

            console.log("Second rider profile created.");
        } else {
            console.log("Second rider profile already exists.");
        }

        console.log("\n========== SECOND RIDER ==========");
        console.log("Email:", email);
        console.log("Password:", password);
        console.log("User ID:", user.id);
        console.log("Rider ID:", rider.id);
        console.log("Capacity:", rider.capacity);
        console.log("Online:", rider.isOnline);
        console.log("==================================");

    } finally {
        await db.close();
    }
}

main().catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
});
