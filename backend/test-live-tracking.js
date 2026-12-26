
import "dotenv/config";
import { io } from "socket.io-client";

const token = process.env.TEST_CUSTOMER_TOKEN;
const orderId = "7cf75d2f-bfa8-4515-a34c-6c5d059263c9";
if (!token) {
    throw new Error("TEST_CUSTOMER_TOKEN is missing");
}

const socket = io("http://localhost:5000", {
    auth: { token },
    reconnection: false,
});

socket.on("connect", () => {
    console.log("Customer connected:", socket.id);
    socket.emit("order:subscribe", { orderId });
});

socket.on("order:subscription:success", (data) => {
    console.log("Subscribed:", data.message);
    console.log("Waiting for live order updates...");
});

socket.on("order:update", (data) => {
    console.log("\nLIVE ORDER UPDATE RECEIVED!");
    console.log(data);
    s
});

socket.on("rider:location", (data) => {
    console.log("\nLIVE RIDER LOCATION RECEIVED!");
    console.log(data);
});

socket.on("order:subscription:error", (error) => {
    console.error("Subscription error:", error);
    socket.disconnect();
    process.exitCode = 1;
});

socket.on("connect_error", (error) => {
    console.error("Connection failed:", error.message);
    process.exitCode = 1;
});

setTimeout(() => {
    if (socket.connected) {
        console.log("No update received within 60 seconds.");
        socket.disconnect();
        process.exitCode = 1;
    }
}, 60000).unref();
