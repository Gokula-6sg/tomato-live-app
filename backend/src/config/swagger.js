
const swaggerSpec = {
    openapi: "3.0.3",

    info: {
        title: "Tomato Live API",
        version: "1.0.0",
        description:
            "Food delivery backend API featuring order management, rider dispatch, real-time tracking and payment processing.",
    },

    servers: [
        {
            url: "/",
            description: "Current server",
        },
    ],

    tags: [
        { name: "Health" },
        { name: "Authentication" },
        { name: "Orders" },
        { name: "Riders" },
        { name: "Payments" },
    ],

    paths: {
        "/health": {
            get: {
                tags: ["Health"],
                summary: "Check API health",
                responses: {
                    200: {
                        description: "API is running",
                    },
                },
            },
        },

        "/api/auth/register": {
            post: {
                tags: ["Authentication"],
                summary: "Register a new user",
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                $ref: "#/components/schemas/RegisterRequest",
                            },
                        },
                    },
                },
                responses: {
                    201: { description: "User registered successfully" },
                    400: { description: "Validation error" },
                    409: { description: "User already exists" },
                },
            },
        },

        "/api/auth/login": {
            post: {
                tags: ["Authentication"],
                summary: "Login and receive JWT",
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                $ref: "#/components/schemas/LoginRequest",
                            },
                        },
                    },
                },
                responses: {
                    200: { description: "Login successful" },
                    400: { description: "Invalid request" },
                    401: { description: "Invalid credentials" },
                },
            },
        },

        "/api/auth/me": {
            get: {
                tags: ["Authentication"],
                summary: "Get authenticated user",
                security: [{ bearerAuth: [] }],
                responses: {
                    200: { description: "Authenticated user details" },
                    401: { description: "Authentication required" },
                },
            },
        },

        "/api/orders": {
            post: {
                tags: ["Orders"],
                summary: "Create a new order",
                security: [{ bearerAuth: [] }],
                parameters: [
                    {
                        name: "Idempotency-Key",
                        in: "header",
                        required: true,
                        schema: {
                            type: "string",
                            minLength: 8,
                            maxLength: 128,
                        },
                        description: "Unique key used to prevent duplicate orders.",
                    },
                ],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                $ref: "#/components/schemas/CreateOrderRequest",
                            },
                        },
                    },
                },
                responses: {
                    201: { description: "Order created" },
                    200: { description: "Idempotent replay" },
                    400: { description: "Invalid order details or missing key" },
                    409: { description: "Idempotency conflict" },
                },
            },
        },

        "/api/orders/{id}": {
            get: {
                tags: ["Orders"],
                summary: "Get order details",
                security: [{ bearerAuth: [] }],
                parameters: [
                    {
                        name: "id",
                        in: "path",
                        required: true,
                        schema: { type: "string", format: "uuid" },
                    },
                ],
                responses: {
                    200: { description: "Order details" },
                    401: { description: "Authentication required" },
                    404: { description: "Order not found" },
                },
            },
        },

        "/api/orders/{id}/status": {
            post: {
                tags: ["Orders"],
                summary: "Update order status",
                security: [{ bearerAuth: [] }],
                parameters: [
                    {
                        name: "id",
                        in: "path",
                        required: true,
                        schema: { type: "string", format: "uuid" },
                    },
                ],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                $ref: "#/components/schemas/UpdateOrderStatusRequest",
                            },
                        },
                    },
                },
                responses: {
                    200: { description: "Order status updated" },
                    400: { description: "Invalid status" },
                    403: { description: "Permission denied" },
                    409: { description: "Illegal state transition" },
                },
            },
        },

        "/api/riders/{id}/location": {
            post: {
                tags: ["Riders"],
                summary: "Update rider location",
                security: [{ bearerAuth: [] }],
                parameters: [
                    {
                        name: "id",
                        in: "path",
                        required: true,
                        schema: { type: "string", format: "uuid" },
                    },
                ],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                $ref: "#/components/schemas/RiderLocationRequest",
                            },
                        },
                    },
                },
                responses: {
                    200: { description: "Rider location updated" },
                    400: { description: "Invalid coordinates" },
                    401: { description: "Authentication required" },
                },
            },
        },

        "/api/riders/{id}/offers": {
            get: {
                tags: ["Riders"],
                summary: "Get rider dispatch offers",
                security: [{ bearerAuth: [] }],
                parameters: [
                    {
                        name: "id",
                        in: "path",
                        required: true,
                        schema: { type: "string", format: "uuid" },
                    },
                ],
                responses: {
                    200: { description: "Rider offers retrieved" },
                    401: { description: "Authentication required" },
                },
            },
        },

        "/api/riders/{id}/offers/{offerId}/accept": {
            post: {
                tags: ["Riders"],
                summary: "Accept a dispatch offer",
                security: [{ bearerAuth: [] }],
                parameters: [
                    {
                        name: "id",
                        in: "path",
                        required: true,
                        schema: { type: "string", format: "uuid" },
                    },
                    {
                        name: "offerId",
                        in: "path",
                        required: true,
                        schema: { type: "string", format: "uuid" },
                    },
                ],
                responses: {
                    200: { description: "Offer accepted" },
                    403: { description: "Offer belongs to another rider" },
                    409: { description: "Offer expired or unavailable" },
                },
            },
        },

        "/api/payments/webhook": {
            post: {
                tags: ["Payments"],
                summary: "Process payment provider webhook",
                description:
                    "Verifies the HMAC-SHA256 signature using the raw request body.",
                parameters: [
                    {
                        name: "X-Signature",
                        in: "header",
                        required: true,
                        schema: { type: "string" },
                        description: "Signature format: t=<unix seconds>,v1=<hex HMAC-SHA256>",
                    },
                ],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                $ref: "#/components/schemas/PaymentWebhookRequest",
                            },
                        },
                    },
                },
                responses: {
                    200: { description: "Webhook processed or replayed" },
                    400: { description: "Invalid webhook payload" },
                    401: { description: "Invalid or expired signature" },
                    404: { description: "Order or payment not found" },
                    409: { description: "Payment conflict" },
                },
            },
        },
    },

    components: {
        securitySchemes: {
            bearerAuth: {
                type: "http",
                scheme: "bearer",
                bearerFormat: "JWT",
                description: "Enter your JWT access token.",
            },
        },

        schemas: {
            RegisterRequest: {
                type: "object",
                required: ["name", "email", "password"],
                properties: {
                    name: {
                        type: "string",
                        minLength: 2,
                        maxLength: 100,
                    },
                    email: {
                        type: "string",
                        format: "email",
                    },
                    password: {
                        type: "string",
                        minLength: 8,
                        maxLength: 72,
                    },
                },
            },

            LoginRequest: {
                type: "object",
                required: ["email", "password"],
                properties: {
                    email: {
                        type: "string",
                        format: "email",
                    },
                    password: {
                        type: "string",
                        minLength: 1,
                        maxLength: 72,
                    },
                },
            },

            CreateOrderRequest: {
                type: "object",
                required: ["restaurantId", "items"],
                properties: {
                    restaurantId: {
                        type: "string",
                        format: "uuid",
                    },
                    items: {
                        type: "array",
                        minItems: 1,
                        maxItems: 50,
                        items: {
                            type: "object",
                            required: ["menuItemId", "quantity"],
                            properties: {
                                menuItemId: {
                                    type: "string",
                                    format: "uuid",
                                },
                                quantity: {
                                    type: "integer",
                                    minimum: 1,
                                    maximum: 20,
                                },
                            },
                        },
                    },
                },
            },

            UpdateOrderStatusRequest: {
                type: "object",
                required: ["status"],
                properties: {
                    status: {
                        type: "string",
                        enum: [
                            "PLACED",
                            "CONFIRMED",
                            "PREPARING",
                            "READY",
                            "PICKED_UP",
                            "DELIVERED",
                            "CANCELLED",
                        ],
                    },
                },
            },

            RiderLocationRequest: {
                type: "object",
                required: ["lat", "lng"],
                properties: {
                    lat: {
                        type: "number",
                        minimum: -90,
                        maximum: 90,
                    },
                    lng: {
                        type: "number",
                        minimum: -180,
                        maximum: 180,
                    },
                },
            },

            PaymentWebhookRequest: {
                type: "object",
                required: ["id", "type", "data"],
                properties: {
                    id: {
                        type: "string",
                    },
                    type: {
                        type: "string",
                        enum: ["payment.succeeded"],
                    },
                    data: {
                        type: "object",
                        required: ["order_id", "amount"],
                        properties: {
                            order_id: {
                                type: "string",
                                format: "uuid",
                            },
                            amount: {
                                type: "number",
                                exclusiveMinimum: 0,
                            },
                        },
                    },
                },
            },
        },
    },
};

export default swaggerSpec;
