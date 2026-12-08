# SwiftParcel Backend

Express REST API for the SwiftParcel courier platform.

## Stack

- **Node.js** + **Express 4**
- **MongoDB Atlas** via **Mongoose 8**
- **JWT** authentication (jsonwebtoken) + **bcrypt** password hashing (bcryptjs)
- **node-cache** for in-memory hub caching
- Custom **EventEmitter** for async background notifications
- **nodemon** for development

## Setup

```bash
npm install
cp .env.example .env      # fill in MONGO_URI and JWT_SECRET
npm run seed              # seeds 5 hubs (Kolkata East Hub is non-operational)
npm run seed:staff        # creates agent + admin accounts
npm run dev               # starts on http://localhost:5000
```

## Environment Variables

| Variable | Description |
|---|---|
| `PORT` | Server port (default `5000`) |
| `MONGO_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Secret key for signing JWTs |
| `JWT_EXPIRES_IN` | Token expiry (default `1h`) |

## NPM Scripts

| Script | Purpose |
|---|---|
| `npm run dev` | Start with nodemon (auto-reload) |
| `npm start` | Start without nodemon (production) |
| `npm run seed` | Seed 5 hubs into Atlas |
| `npm run seed:staff` | Create agent + admin accounts |

## REST Endpoints

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Public | Register (role always `customer`) |
| `POST` | `/api/v1/auth/login` | Public | Login, receive JWT (1 h) |
| `GET` | `/api/v1/hubs` | Public | List hubs — cached 60 s, `X-Cache: HIT/MISS` |
| `PATCH` | `/api/v1/hubs/:id` | Agent/Admin | Toggle `isOperational`, invalidates cache |
| `POST` | `/api/v1/parcels` | Customer | Book parcel, charge computed server-side |
| `GET` | `/api/v1/parcels/my` | Customer | Own parcels, newest first |
| `GET` | `/api/v1/parcels` | Agent/Admin | All parcels |
| `PATCH` | `/api/v1/parcels/:id/cancel` | Owner | Cancel (only if `booked`) |
| `PATCH` | `/api/v1/parcels/:id/status` | Agent | Forward-only: booked→in-transit→out-for-delivery→delivered |
| `GET` | `/api/v1/admin/customers` | Admin | List all users (password never returned) |
| `PATCH` | `/api/v1/admin/customers/:id/role` | Admin | Promote / demote user |

## Middleware Pipeline

```
requestLogger  → cors  → express.json
  → /api/v1/auth    (public)
  → /api/v1/hubs    (GET public, PATCH agent/admin)
  → /api/v1/parcels (all protected)
  → /api/v1/admin   (admin only)
  → 404 handler
  → global error handler
```

### Middleware files (`src/middleware/`)

| File | Purpose |
|---|---|
| `requestLogger.js` | Logs `[METHOD] [PATH] [STATUS] [ms]` via `res.on('finish')` |
| `authGuard.js` | Verifies Bearer JWT; attaches `req.user = { id, role }`; 401 on failure |
| `authorize.js` | `authorize(...roles)` factory; 403 if role not allowed |
| `validateParcel.js` | Validates POST body before any DB call; returns 400 |

## Schemas (all use `{ timestamps: true }`)

| Model | Key constraints |
|---|---|
| `Customer` | email unique+lowercase; password select:false; role enum; bcrypt pre-save hook |
| `Hub` | name unique; pincode `/^\d{6}$/` |
| `Parcel` | compound index `{customerId:1, createdAt:-1}`; weightKg min 0.1 max 30; charge computed by pre-save hook |

## Business Rules

| Rule | Behaviour |
|---|---|
| Origin hub validation | 400 if hub not found or `isOperational: false` |
| Charge | Server-computed: `₹50 + ₹20×weightKg`, ×1.5 express, `Math.round()` |
| Cancel | Only allowed when `status === 'booked'`; else 400 |
| Status flow | Forward-only: `FLOW = ['booked','in-transit','out-for-delivery','delivered']`; skip/backward → 400 |
| Ownership | Cancel checks `customerId === req.user.id`; 403 if not owner |

## HTTP Status Codes

| Code | Used for |
|---|---|
| 200 | Successful GET / PATCH |
| 201 | Successful POST (register, book parcel) |
| 400 | Validation errors, bad business rule |
| 401 | Missing / expired / invalid token |
| 403 | Wrong role or not parcel owner |
| 404 | Unknown route or resource not found |
| 409 | Duplicate key (e.g. email already registered) |
| 500 | Unexpected server error (no stack trace exposed) |

## Richardson Maturity Model

**Level 2 — HTTP Verbs + Resources.**
Resources identified by meaningful URIs (`/api/v1/parcels`, `/api/v1/hubs/:id`); correct verbs used (`GET`/`POST`/`PATCH`). Level 3 not reached — no HATEOAS hypermedia links in responses.

## Caching (Task 5)

- `GET /api/v1/hubs` cached with **node-cache**, TTL 60 s, key `hubs:all`
- Response header `X-Cache: MISS` (from MongoDB) or `HIT` (from cache)
- `PATCH /api/v1/hubs/:id` calls `cache.del('hubs:all')` to force next GET as MISS

## Event-Driven Async (Task 5)

- `src/events/parcelEvents.js` — `class ParcelEventEmitter extends EventEmitter`, single shared instance
- `src/listeners/notificationListener.js` — handles `parcel-booked`, simulates 2 s SMS delay, errors caught
- Registered once at startup via `require('./listeners/notificationListener')` in `server.js`
- API sends `201` before the notification completes — fully non-blocking

## Scaling Analysis

Running 3 instances behind a load balancer breaks both:
- **node-cache** — per-process heap, invalidation on one instance leaves others stale → replace with **Redis**
- **EventEmitter** — in-process only, only the instance that handled the request fires the notification → replace with **message broker** (Redis Pub/Sub / RabbitMQ / Kafka)

Stateless design requires all shared state to live outside the process.
