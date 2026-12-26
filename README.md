# Tomato Live

A food-delivery backend focused on order management, asynchronous rider
dispatch, live location updates, and payment webhook processing.

> **Status note:** This document records the implementation and tests
> reported during development. It does not claim that every challenge
> requirement is complete or production-verified.

## Overview

Tomato Live is a Node.js backend for a food-delivery workflow. It
exposes REST APIs for authentication, orders, riders, and payment
webhooks. PostgreSQL stores durable application data, Redis GEO supports
rider proximity lookup, BullMQ processes dispatch jobs asynchronously,
and Socket.IO delivers real-time order and rider updates.

## Technology stack

-   Node.js (ES modules), Express 5
-   PostgreSQL (Neon) and the project's Prisma v8 contract/ORM runtime
-   Redis, Redis GEO, BullMQ
-   Socket.IO
-   JWT authentication and Argon2 password hashing
-   Zod request validation
-   `swagger-ui-express` for API documentation

## Implemented functionality

-   JWT authentication and role-aware authorization for customer,
    restaurant, rider, and admin roles.
-   Registration, login, and authenticated-user endpoint.
-   Order creation with `Idempotency-Key` and request-payload hash
    checks.
-   Transactional order status updates with row locking and
    role/ownership checks.
-   Redis GEO rider location storage and nearby-rider lookup.
-   BullMQ background dispatch worker triggered when an order reaches
    `READY`.
-   Dispatch offers with a 30-second expiry, rider capacity checks, and
    transactional acceptance.
-   Socket.IO JWT authentication and authorized order-room
    subscriptions.
-   Real-time order status and rider location broadcasts.
-   Payment webhook HMAC-SHA256 signature verification, timestamp
    validation, amount validation, and duplicate-event handling.
-   Swagger/OpenAPI documentation added locally at `/docs`; deployed
    availability must be verified.

## Feature status against the challenge

  ------------------------------------------------------------------------------------------------------
  Requirement                         Current status
  ----------------------------------- ------------------------------------------------------------------
  M1 Authentication and roles         Implemented; consistent error-format behavior across every
                                      endpoint still needs verification

  M2 Order state machine and          Implemented with
  idempotent creation                 `PLACED → CONFIRMED → PREPARING → READY → PICKED_UP → DELIVERED`
                                      and cancellation rules; differs from the brief's `ACCEPTED`
                                      lifecycle

  M3 Rider locations                  Redis GEO and 60-second location TTL implemented; automatic
                                      offline status transition after 60 seconds is not verified

  M4 Dispatch                         Background dispatch, nearby rider lookup, 30-second offers,
                                      capacity checks and acceptance implemented; automatic next-rider
                                      retry and race tests remain

  M5 Live tracking                    Authenticated Socket.IO subscriptions, order status and rider
                                      location events tested; ETA is not implemented

  M6 Payments                         Signed webhook and basic duplicate-delivery tests passed;
                                      payment-before-order-acceptance integration and concurrent webhook
                                      hardening need verification

  M7 AI support                       Not implemented

  G1 Dispatch race integration tests  Not completed

  G2 200-order / 100-rider simulator  Not completed
  ------------------------------------------------------------------------------------------------------

## API endpoints

Confirmed from the Express route files:

  ------------------------------------------------------------------------------------------
  Method                  Path                                       Authentication
  ----------------------- ------------------------------------------ -----------------------
  GET                     `/health`                                  Public

  POST                    `/api/auth/register`                       Public

  POST                    `/api/auth/login`                          Public

  GET                     `/api/auth/me`                             JWT

  POST                    `/api/orders`                              JWT; requires
                                                                     `Idempotency-Key`

  GET                     `/api/orders/:id`                          JWT

  POST                    `/api/orders/:id/status`                   JWT

  POST                    `/api/riders/:id/location`                 JWT

  GET                     `/api/riders/:id/offers`                   JWT

  POST                    `/api/riders/:id/offers/:offerId/accept`   JWT

  POST                    `/api/payments/webhook`                    HMAC signature in
                                                                     `X-Signature`, not JWT
  ------------------------------------------------------------------------------------------

The reviewed route files did not include `/api/support/ask` or
`/api/eval/actors`; do not represent these as implemented unless they
are added and verified.

## Local setup

### Prerequisites

-   Node.js compatible with the project dependencies
-   PostgreSQL database
-   Redis instance

### Install

``` bash
git clone <YOUR_PUBLIC_REPOSITORY_URL>
cd tomato-live/backend
npm install
```

### Environment variables

Create `backend/.env` using your own local values. Never commit the real
`.env` file.

``` dotenv
PORT=5000
DATABASE_URL=postgresql://<user>:<password>@<host>/<database>?sslmode=require
REDIS_URL=rediss://<user>:<password>@<host>:<port>
JWT_SECRET=<long-random-secret>
PAYMENT_WEBHOOK_SECRET=<webhook-secret>
CLIENT_ORIGIN=http://localhost:3000
```

Check the source and deployment settings for any additional variables
required by your exact version. Keep `.env.example` placeholders only.

### Start

``` bash
cd backend
npm run dev
```

Health check:

``` bash
curl http://localhost:5000/health
```

Swagger UI, when mounted and the server is running:

``` text
http://localhost:5000/docs
```

## Authentication and demo accounts

Register through `POST /api/auth/register`, then log in through
`POST /api/auth/login` and use the returned JWT as a Bearer token.

Do not publish real passwords, production tokens, or personal
credentials in this repository. If evaluators need demo accounts, create
dedicated demo accounts and share credentials only through the
challenge's approved private channel.

## Important request details

### Create an order

`POST /api/orders` requires an `Idempotency-Key` header (8--128
characters). The JSON body contains `restaurantId` and an `items` array
with `menuItemId` and integer `quantity` values from 1 to 20.

``` json
{
  "restaurantId": "00000000-0000-4000-8000-000000000001",
  "items": [
    {
      "menuItemId": "00000000-0000-4000-8000-000000000002",
      "quantity": 2
    }
  ]
}
```

The UUIDs are illustrative; use IDs that exist in your database.

### Update order status

`POST /api/orders/:id/status` accepts a JSON body containing `status`.
The current implementation's values are `PLACED`, `CONFIRMED`,
`PREPARING`, `READY`, `PICKED_UP`, `DELIVERED`, and `CANCELLED`.

### Rider location

`POST /api/riders/:id/location` accepts:

``` json
{
  "lat": 13.0827,
  "lng": 80.2707
}
```

Use the Rider record ID in the path and authenticate with the
corresponding rider user's JWT.

### Payment webhook

`POST /api/payments/webhook` expects a provider event payload and an
`X-Signature` header:

``` text
t=<unix-seconds>,v1=<hex-hmac-sha256>
```

The HMAC is computed over `<timestamp>.<raw-request-body>` using the
configured webhook secret. Never expose the secret.

## Tests performed during development

Manual tests reported as passing:

-   Authentication and role-protected API flows.
-   Order creation idempotency: first request, same-key replay, and
    same-key/different-payload conflict.
-   Legal order transitions using the current `CONFIRMED` and
    `PREPARING` states.
-   Redis GEO rider lookup and distance calculation.
-   BullMQ worker startup and dispatch job processing.
-   Dispatch offer creation and successful rider acceptance.
-   Database verification of assigned rider and `ACCEPTED` offer status.
-   Socket.IO customer authentication and order-room subscription.
-   Live rider location event received by the customer.
-   Payment signature tests for valid, invalid, and expired signatures.
-   Payment webhook first delivery and duplicate replay.

These were development tests, not a complete automated integration or
load-test suite. G1 and G2 remain outstanding.

## Deployment

The deployment URL shared during development was
`https://tomato-live-app.vercel.app`.

The `/docs` route displayed a Vercel `FUNCTION_INVOCATION_FAILED` error
during the owner's check. Treat deployment health as unverified until
`/health`, API routes, WebSocket behavior, Redis connectivity, and
background dispatch are tested on the deployed environment.

A persistent BullMQ worker and Socket.IO server require hosting that
supports long-running processes and persistent connections. Confirm that
the deployment architecture supports these requirements.

## AI usage log

AI assistance was used during development for:

-   Reviewing backend architecture and implementation choices.
-   Troubleshooting Node.js, database, Redis, BullMQ, and Socket.IO
    integration.
-   Reviewing order state transitions, dispatch logic, and payment
    webhook behavior.
-   Preparing API and project documentation.
-   Suggesting manual test procedures and debugging steps.

AI assistance did not replace verification. Status and test claims here
are limited to features and test outputs observed during development.

## Security notes

-   Never commit `.env`, database URLs, JWT secrets, webhook secrets,
    access tokens, or real test-account passwords.
-   Use dedicated demo accounts with non-sensitive credentials.
-   Rotate any credential that has ever been committed or exposed.
-   Review Git history, not only the latest working tree, before making
    the repository public.
