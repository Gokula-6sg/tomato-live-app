import "dotenv/config";
import argon2 from "argon2";
import { db } from "../src/config/db.js";
import { BigNumber } from "@prisma/orm-postgres/runtime";
try {
    let owner = await db.orm.public.User
        .whereUnique({ email: "restaurant@test.com" })
        .first();

    if (!owner) {
        owner = await db.orm.public.User.create({
            name: "Test Restaurant Owner",
            email: "restaurant@test.com",
            passwordHash: await argon2.hash("Restaurant@123"),
            role: "restaurant",
        });
    }

    let restaurant = await db.orm.public.Restaurant
        .whereUnique({ ownerId: owner.id })
        .first();

    if (!restaurant) {
        restaurant = await db.orm.public.Restaurant.create({
            name: "Tomato Test Restaurant",
            address: "Chennai, Tamil Nadu",
            ownerId: owner.id,
        });
    }

    let menuItem = await db.orm.public.MenuItem
        .where({
            restaurantId: restaurant.id,
            name: "Veg Burger",
        })
        .first();

    if (!menuItem) {
        menuItem = await db.orm.public.MenuItem.create({
            restaurantId: restaurant.id,
            name: "Veg Burger",
            price: new BigNumber("100.00"),
        });
    }

    console.log("Test data created successfully!");
    console.log("Restaurant ID:", restaurant.id);
    console.log("Menu Item ID:", menuItem.id);
} catch (error) {
    console.error(error);
    process.exitCode = 1;
} finally {
    await db.close();
}