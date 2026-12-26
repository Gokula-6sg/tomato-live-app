
import { createHash } from "node:crypto";
import Decimal from "decimal.js";
import { BigNumber } from "@prisma/orm-postgres/runtime";
import { db } from "../../config/db.js";
import { ApiError } from "../../utils/ApiError.js";

const orderModel = db.orm.public.Order;
const keyModel = db.orm.public.IdempotencyKey;

function createRequestHash(restaurantId, items) {
    const canonicalRequest = JSON.stringify({
        restaurantId,
        items: [...items].sort((a, b) =>
            a.menuItemId.localeCompare(b.menuItemId)
        ),
    });

    return createHash("sha256")
        .update(canonicalRequest)
        .digest("hex");
}

function getSqlState(error) {
    let current = error;

    for (let i = 0; i < 4 && current; i++) {
        if (current.sqlState) return current.sqlState;
        current = current.cause;
    }

    return null;
}

async function findExistingOrder(userId, key, requestHash) {
    const existingKey = await keyModel
        .whereUnique({ userId, key })
        .first();

    if (!existingKey) return null;

    if (existingKey.requestHash !== requestHash) {
        throw new ApiError(
            409,
            "Idempotency key reused with different request"
        );
    }

    const order = await orderModel
        .whereUnique({ id: existingKey.orderId })
        .include("items")
        .include("payment")
        .first();

    return { order, replayed: true };
}

export async function createOrder({
                                      userId,
                                      restaurantId,
                                      items,
                                      idempotencyKey,
                                  }) {
    const requestHash = createRequestHash(
        restaurantId,
        items
    );

    try {
        return await db.transaction(async (tx) => {
            // 1. Check idempotency
            const previous = await tx.orm.public.IdempotencyKey
                .whereUnique({
                    userId,
                    key: idempotencyKey,
                })
                .first();

            if (previous) {
                if (previous.requestHash !== requestHash) {
                    throw new ApiError(
                        409,
                        "Idempotency key reused with different request"
                    );
                }

                const existingOrder = await tx.orm.public.Order
                    .whereUnique({ id: previous.orderId })
                    .include("items")
                    .include("payment")
                    .first();

                return {
                    order: existingOrder,
                    replayed: true,
                };
            }

            // 2. Verify restaurant
            const restaurant = await tx.orm.public.Restaurant
                .whereUnique({ id: restaurantId })
                .first();

            if (!restaurant || !restaurant.isActive) {
                throw new ApiError(404, "Restaurant unavailable");
            }

            // 3. Fetch available menu items
            const menuItemIds = items.map(
                item => item.menuItemId
            );

            const menuItems = await tx.orm.public.MenuItem
                .where({
                    restaurantId,
                    isAvailable: true,
                })
                .where(menu => menu.id.in(menuItemIds))
                .all();

            if (menuItems.length !== items.length) {
                throw new ApiError(
                    400,
                    "One or more menu items are unavailable"
                );
            }

            // 4. Calculate prices using database values
            const menuMap = new Map(
                menuItems.map(item => [item.id, item])
            );

            let total = new Decimal(0);

            const orderLines = items.map(input => {
                const menuItem = menuMap.get(input.menuItemId);

                const unitPrice = new Decimal(
                    menuItem.price.toString()
                );

                const lineTotal = unitPrice.mul(input.quantity);

                total = total.plus(lineTotal);

                return {
                    menuItemId: menuItem.id,
                    itemName: menuItem.name,
                    quantity: input.quantity,
                    unitPrice: new BigNumber(unitPrice.toFixed(2)),
                    lineTotal: new BigNumber(lineTotal.toFixed(2)),
                };
            });

            // 5. Create order
            const order = await tx.orm.public.Order.create({
                customerId: userId,
                restaurantId,
                status: "PLACED",
                total: new BigNumber(total.toFixed(2)),
            });

            // 6. Create order items
            await tx.orm.public.OrderItem.createAll(
                orderLines.map(item => ({
                    ...item,
                    orderId: order.id,
                }))
            );

            // 7. Create pending payment
            await tx.orm.public.Payment.create({
                orderId: order.id,
                amount: new BigNumber(total.toFixed(2)),
                status: "PENDING",
                provider: "MOCK",
            });

            // 8. Store idempotency record
            await tx.orm.public.IdempotencyKey.create({
                key: idempotencyKey,
                userId,
                orderId: order.id,
                requestHash,
            });

            // 9. Return complete order
            const completeOrder = await tx.orm.public.Order
                .whereUnique({ id: order.id })
                .include("items")
                .include("payment")
                .first();

            return {
                order: completeOrder,
                replayed: false,
            };
        });
    } catch (error) {
        // Concurrent requests with the same key:
        // recover the order created by the winning transaction.
        if (getSqlState(error) === "23505") {
            const recovered = await findExistingOrder(
                userId,
                idempotencyKey,
                requestHash
            );

            if (recovered) return recovered;
        }

        throw error;
    }
}
