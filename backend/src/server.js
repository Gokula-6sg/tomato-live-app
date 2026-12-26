import "dotenv/config";
import { createServer } from "node:http";
import app from "./app.js";
import { initializeSocket } from "./config/socket.js";
import { startDispatchWorker } from "./workers/dispatch.worker.js";

const PORT = process.env.PORT || 5000;

const httpServer = createServer(app);

initializeSocket(httpServer);
startDispatchWorker();

httpServer.listen(PORT, () => {
    console.log(`Tomato Live running on port ${PORT}`);
});