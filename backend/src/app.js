
import express from "express";
import cors from "cors";
import helmet from "helmet";
import paymentRoutes from "./modules/payments/payment.routes.js";
import riderRoutes from "./modules/riders/rider.routes.js";
import swaggerUi from "swagger-ui-express";
import swaggerSpec from "./config/swagger.js";
import orderRoutes from "./modules/orders/order.routes.js";
import authRoutes from "./modules/auth/auth.routes.js";
import { errorHandler } from "./middlewares/error.middleware.js";

const app = express();

app.use(helmet());
app.use(cors());
app.use(
    express.json({
        verify: (req, res, buf) => {
            if (req.originalUrl.split("?")[0] === "/api/payments/webhook") {
                req.rawBody = Buffer.from(buf);
            }
        },
    })
);

app.get("/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Tomato Live API is running",
    });
});

app.use(
    "/docs",
    swaggerUi.serve,
    swaggerUi.setup(swaggerSpec)
);

app.use("/api/auth", authRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/riders", riderRoutes);
app.use("/api/payments", paymentRoutes);


// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: {
            code: "NOT_FOUND",
            message: "Route not found",
        },
    });
});

// Must be registered last
app.use(errorHandler);

export default app;
