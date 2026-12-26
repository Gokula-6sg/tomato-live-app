
import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import { db } from "./db.js";

let io;

async function authorizeOrderAccess(user, orderId) {
    const order = await db.orm.public.Order
        .whereUnique({ id: orderId })
        .first();

    if (!order) return false;

    if (user.role === "admin") return true;

    if (user.role === "customer") {
        return order.customerId === user.id;
    }

    if (user.role === "restaurant") {
        const restaurant = await db.orm.public.Restaurant
            .whereUnique({ id: order.restaurantId })
            .first();

        return restaurant?.ownerId === user.id;
    }

    if (user.role === "rider") {
        const rider = await db.orm.public.Rider
            .whereUnique({ userId: user.id })
            .first();

        return Boolean(rider && order.riderId === rider.id);
    }

    return false;
}

export function initializeSocket(httpServer) {
    io = new Server(httpServer, {
        cors: {
            origin: process.env.CLIENT_ORIGIN || "*",
            methods: ["GET", "POST"],
        },
    });

    // JWT authentication
    io.use((socket, next) => {
        try {
            const token = socket.handshake.auth?.token;

            if (!token) {
                return next(new Error("Authentication required"));
            }

            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            if (
                typeof decoded !== "object" ||
                !decoded.sub ||
                !decoded.role
            ) {
                return next(new Error("Invalid token payload"));
            }

            socket.user = {
                id: decoded.sub,
                role: decoded.role,
            };

            next();
        } catch {
            next(new Error("Invalid or expired token"));
        }
    });

    io.on("connection", (socket) => {
        console.log(
            `Socket connected: ${socket.user.id} (${socket.user.role})`
        );

        // Subscribe to an authorized order room
        socket.on("order:subscribe", async ({ orderId } = {}) => {
            try {
                if (
                    typeof orderId !== "string" ||
                    !/^[0-9a-f-]{36}$/i.test(orderId)
                ) {
                    return socket.emit("order:subscription:error", {
                        message: "Invalid order ID",
                    });
                }

                const authorized = await authorizeOrderAccess(
                    socket.user,
                    orderId
                );

                if (!authorized) {
                    return socket.emit("order:subscription:error", {
                        message: "Access denied or order not found",
                    });
                }

                await socket.join(`order:${orderId}`);

                socket.emit("order:subscription:success", {
                    orderId,
                    message: "Subscribed to order updates",
                });

            } catch (error) {
                console.error("Order subscription error:", error.message);

                socket.emit("order:subscription:error", {
                    message: "Unable to subscribe to order updates",
                });
            }
        });

        // Unsubscribe from an order room
        socket.on("order:unsubscribe", async ({ orderId } = {}) => {
            if (typeof orderId !== "string") return;

            await socket.leave(`order:${orderId}`);

            socket.emit("order:unsubscription:success", {
                orderId,
            });
        });

        socket.on("disconnect", () => {
            console.log(`Socket disconnected: ${socket.user.id}`);
        });
    });

    console.log("Socket.IO initialized");

    return io;
}

export function getIO() {
    if (!io) {
        throw new Error("Socket.IO has not been initialized");
    }

    return io;
}
