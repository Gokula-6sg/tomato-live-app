# Tomato Live --- Architecture

## 1. System overview

Tomato Live is a food-delivery backend composed of an Express REST API,
PostgreSQL persistence, Redis GEO location indexing, a BullMQ dispatch
queue/worker, and Socket.IO real-time communication.

``` mermaid
flowchart TD
    Client[Customer / Restaurant / Rider / Admin clients]
    API[Express REST API]
    Auth[JWT authentication and role checks]
    Orders[Order services]
    Riders[Rider location and offer services]
    Payments[Payment webhook service]
    PG[(PostgreSQL / Neon)]
    Redis[(Redis GEO and TTL keys)]
    Queue[BullMQ order-dispatch queue]
    Worker[Dispatch worker]
    Socket[Socket.IO server]
    Customer[Customer order-room subscribers]

    Client --> API
    API --> Auth
    Auth --> Orders
    Auth --> Riders
    API --> Payments
    Orders <--> PG
    Riders <--> PG
    Payments <--> PG
    Riders <--> Redis
    Orders -->|status becomes READY| Queue
    Queue --> Worker
    Worker --> Riders
    Worker <--> PG
    Worker <--> Redis
    Orders --> Socket
    Riders --> Socket
    Socket --> Customer
```

## 2. Main components

### Express API

The Express application is the HTTP entry point. It configures Helmet,
CORS, JSON parsing, raw-body capture for the payment webhook, a health
check, and route modules.

Mounted route groups:

-   `/api/auth`
-   `/api/orders`
-   `/api/riders`
-   `/api/payments`

Swagger UI is mounted at `/docs` in the local application code. The
deployed route returned `FUNCTION_INVOCATION_FAILED` during the owner's
check.

### Authentication and authorization

JWT middleware validates access tokens and attaches the authenticated
user ID and role to the request. Argon2 is used for password hashing.
Order and rider operations apply role and ownership checks.

Socket.IO connections authenticate using a JWT supplied in the
handshake. Before a socket joins `order:<orderId>`, the server checks
whether the user is authorized to access that order.

### PostgreSQL

PostgreSQL is the durable source of truth for users, restaurants,
orders, riders, dispatch offers, and payments.

Transactional operations include order status updates, dispatch offer
creation, rider offer acceptance, and payment processing. Row-level
locks are used in dispatch and acceptance paths to reduce conflicting
updates.

### Redis GEO

Rider coordinates are indexed in Redis GEO for radius-based nearby-rider
searches. A separate rider-location key stores the latest coordinates
and timestamp with a 60-second TTL. Nearby-rider lookup filters out
location records that have expired.

The current implementation uses location-key expiry to reject stale
coordinates. A separate automatic database status transition to offline
after 60 seconds has not been verified.

### BullMQ dispatch

When an order status update commits with status `READY`, the API adds a
job to the `order-dispatch` BullMQ queue. The worker consumes the job
and calls the dispatch service.

The dispatch service:

1.  Loads the order and restaurant.
2.  Checks that the order is `READY` and unassigned.
3.  Searches for nearby riders using Redis GEO.
4.  Locks the order row and candidate rider row in a database
    transaction.
5.  Checks rider online status and available capacity.
6.  Creates a pending offer with a 30-second expiry.

Offer acceptance checks rider ownership, offer status and expiry, order
availability, rider online status, and capacity. The transaction assigns
the rider to the order and marks the offer `ACCEPTED`.

Automatic next-rider retry after offer expiry and race-condition
integration testing remain incomplete.

### Socket.IO

Socket.IO authenticates connections with JWT. Authorized customers can
subscribe to an order room.

The application broadcasts:

-   `order:update` when order status changes.
-   `rider:location` when an assigned rider's location is updated.

Live rider location delivery was manually tested successfully. ETA
calculation and ETA broadcasts have not been implemented.

### Payment webhook

The webhook is exposed at `POST /api/payments/webhook`. The Express JSON
parser preserves the raw request body for this route. The service
verifies the `X-Signature` HMAC-SHA256 signature and timestamp,
validates the event payload and amount, and processes successful payment
events idempotently.

Basic signature and duplicate-delivery tests passed. Concurrent delivery
hardening and enforcement of payment success before order acceptance
require further verification.

## 3. Data model --- logical view

This is a conceptual relationship view based on models and fields used
in the implementation. It is not a replacement for the actual Prisma
schema.

``` mermaid
erDiagram
    USER ||--o| RIDER : "may have"
    USER ||--o| RESTAURANT : "owns"
    USER ||--o{ ORDER : "customer places"
    RESTAURANT ||--o{ ORDER : "receives"
    ORDER ||--o{ DISPATCH_OFFER : "has offers"
    RIDER ||--o{ DISPATCH_OFFER : "receives"
    RIDER ||--o{ ORDER : "is assigned"
    ORDER ||--o| PAYMENT : "has payment"

    USER {
        uuid id
        string email
        string passwordHash
        string role
    }
    RESTAURANT {
        uuid id
        uuid ownerId
        string name
        float latitude
        float longitude
    }
    RIDER {
        uuid id
        uuid userId
        boolean isOnline
        int capacity
    }
    ORDER {
        uuid id
        uuid customerId
        uuid restaurantId
        uuid riderId
        string status
    }
    DISPATCH_OFFER {
        uuid id
        uuid orderId
        uuid riderId
        string status
        datetime expiresAt
        datetime respondedAt
    }
    PAYMENT {
        uuid id
        uuid orderId
        string status
        string providerEventId
    }
```

Order items and menu-item relationships are omitted. Consult the
project's Prisma schema for exact columns, constraints, indexes, and
cardinalities.

## 4. Important workflows

### Order creation

``` mermaid
sequenceDiagram
    participant C as Customer
    participant API as Express API
    participant DB as PostgreSQL

    C->>API: POST /api/orders + Idempotency-Key
    API->>API: Authenticate and validate request
    API->>DB: Check idempotency record / request hash
    API->>DB: Create order in transaction
    DB-->>API: Persisted order
    API-->>C: Order response
```

The idempotency key and request hash distinguish a safe replay from
reuse of the same key with a different payload.

### Dispatch and acceptance

``` mermaid
sequenceDiagram
    participant R as Restaurant
    participant API as Express API
    participant Q as BullMQ
    participant W as Dispatch worker
    participant Redis as Redis GEO
    participant DB as PostgreSQL
    participant Rider

    R->>API: Update order to READY
    API->>DB: Commit status update
    API->>Q: Add dispatch job
    W->>Q: Consume job
    W->>DB: Load order and restaurant
    W->>Redis: Search nearby riders
    Redis-->>W: Nearby rider candidates
    W->>DB: Lock order/rider, check capacity, create offer
    Rider->>API: Accept offer
    API->>DB: Lock and validate order/rider/offer
    API->>DB: Assign rider and mark offer ACCEPTED
    API-->>Rider: Acceptance result
```

The current worker processes a dispatch job and creates an offer for an
eligible rider. A complete automatic retry chain for declined or expired
offers is not verified.

### Live tracking

``` mermaid
sequenceDiagram
    participant Rider
    participant API as Express API
    participant Redis
    participant Socket as Socket.IO
    participant Customer

    Customer->>Socket: Connect with JWT
    Customer->>Socket: Subscribe to order room
    Socket->>API: Authorize order access
    Socket-->>Customer: Subscription success
    Rider->>API: POST rider location
    API->>Redis: Update GEO and TTL location key
    API->>Socket: Emit rider:location to order room
    Socket-->>Customer: rider:location event
```

Customer subscription and rider location delivery were manually tested.
ETA is not part of the current workflow.

## 5. API route inventory

  ------------------------------------------------------------------------------------------
  Method                  Path                                       Purpose
  ----------------------- ------------------------------------------ -----------------------
  GET                     `/health`                                  Health check

  POST                    `/api/auth/register`                       Register user

  POST                    `/api/auth/login`                          Login

  GET                     `/api/auth/me`                             Current authenticated
                                                                     user

  POST                    `/api/orders`                              Create idempotent order

  GET                     `/api/orders/:id`                          Retrieve order

  POST                    `/api/orders/:id/status`                   Update order status

  POST                    `/api/riders/:id/location`                 Update rider
                                                                     coordinates

  GET                     `/api/riders/:id/offers`                   Retrieve rider offers

  POST                    `/api/riders/:id/offers/:offerId/accept`   Accept dispatch offer

  POST                    `/api/payments/webhook`                    Process signed payment
                                                                     event
  ------------------------------------------------------------------------------------------

The reviewed route files did not include `/api/support/ask` or
`/api/eval/actors`. Do not claim these endpoints exist unless they are
added and verified.

## 6. Design trade-offs

### PostgreSQL for durable state

Order, payment, rider, and offer records are persisted in PostgreSQL.
Transactions and row locks protect critical state changes. Redis and
socket events are not treated as the source of truth.

### Redis GEO for proximity lookup

Redis GEO provides radius-based rider lookup without requiring a
geospatial database extension. TTL keys reject stale coordinates. A
dedicated offline-status process is a separate concern and remains
unverified.

### BullMQ for asynchronous dispatch

Dispatch runs outside the HTTP request path so status updates do not
wait for rider discovery and offer creation. Queue retries are
configured, but application-level retry to the next rider after an offer
expires is not complete.

### Socket.IO for real-time updates

Socket.IO provides server-pushed order and rider updates, avoiding
frequent customer polling. Room subscription is authorized against the
order record. ETA calculation is not implemented.

### Signed webhooks for payment events

The payment webhook authenticates provider events with an HMAC signature
over the timestamp and raw body. Basic duplicate-event handling is
implemented. Concurrent delivery and payment-before-acceptance policy
require additional verification.

## 7. Known limitations and uncompleted challenge items

-   Order lifecycle currently uses `CONFIRMED` and `PREPARING`, while
    the brief specifies `ACCEPTED`.
-   Rider location keys expire after 60 seconds, but automatic rider
    offline status transition is not verified.
-   Automatic next-rider dispatch after a 30-second offer expires is not
    complete.
-   G1 parallel dispatch race integration tests are not complete.
-   G2 simulator for 200 orders and 100 moving riders is not complete.
-   ETA calculation and live ETA updates are not implemented.
-   M7 AI support endpoint, order-data tool calls, and operational delay
    classification are not implemented.
-   Payment-before-order-acceptance enforcement and concurrent webhook
    hardening need verification.
-   The deployed Vercel `/docs` URL returned
    `FUNCTION_INVOCATION_FAILED`. Deployment health and suitability for
    persistent Socket.IO/BullMQ processes need verification.
