# SwiftParcel Backend

Express REST API for the SwiftParcel courier platform.

## Getting Started

```bash
npm install
npm run dev      # nodemon auto-reload
npm start        # production
```

Create a `.env` file in the project root:

```
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel
JWT_SECRET=your_secret_here
JWT_EXPIRES_IN=1h
```

---

## REST Endpoints

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Public | Register customer (role always `customer`) |
| `POST` | `/api/v1/auth/login` | Public | Verify password, issue JWT (1 h expiry) |
| `GET` | `/api/v1/hubs` | Public | List hubs (cached — Task 5) |
| `PATCH` | `/api/v1/hubs/:id` | Agent / Admin | Toggle `isOperational` (cache invalidated — Task 5) |
| `POST` | `/api/v1/parcels` | Customer | Book a parcel |
| `GET` | `/api/v1/parcels/my` | Customer | List logged-in customer's parcels |
| `GET` | `/api/v1/parcels` | Agent / Admin | List all parcels |
| `PATCH` | `/api/v1/parcels/:id/cancel` | Owner | Cancel own parcel (403 if not owner) |
| `PATCH` | `/api/v1/parcels/:id/status` | Agent | Update parcel status |
| `GET` | `/api/v1/admin/stats` | Admin | Dashboard counts (users, parcels by status, hubs) |
| `GET` | `/api/v1/admin/customers` | Admin | List all users (password never returned) |
| `PATCH` | `/api/v1/admin/customers/:id/role` | Admin | Promote/demote a user (`customer`, `agent`, `admin`) |

---

## Middleware Pipeline

```
app.use(requestLogger)     ← global, captures every request
app.use(cors())
app.use(express.json())
app.use('/api/v1/auth',    authRoutes)
app.use('/api/v1/hubs',    hubRoutes)
app.use('/api/v1/parcels', parcelRoutes)
app.use('/api/v1/admin',   adminRoutes)
app.use(404 handler)       ← unknown routes
app.use(error handler)     ← global, registered last
```

### Middleware files (`src/middleware/`)

| File | Purpose |
|---|---|
| `requestLogger.js` | Logs `[METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]` via `res.on('finish')` |
| `authGuard.js` | Verifies Bearer JWT; attaches `req.user = { id, role }`; returns 401 on failure |
| `authorize.js` | `authorize(...roles)` factory; returns 403 if `req.user.role` is not allowed |
| `validateParcel.js` | Validates POST body for parcels; returns 400 before any DB call |

---

## HTTP Status Codes Used

| Code | Meaning |
|---|---|
| 200 | OK (GET / PATCH success) |
| 201 | Created (POST /register, POST /parcels) |
| 400 | Bad Request (validation errors) |
| 401 | Unauthorised (missing/invalid/expired token) |
| 403 | Forbidden (wrong role, or not parcel owner) |
| 404 | Not Found (unknown route or resource) |
| 409 | Conflict (duplicate email) |
| 500 | Internal Server Error (unexpected failures) |

---

## Richardson Maturity Model

**This API reaches Level 2 (HTTP Verbs + Resources).**

Resources are identified by meaningful URIs (`/api/v1/parcels`, `/api/v1/hubs/:id`) and operations are expressed through the correct HTTP verbs (`GET` to read, `POST` to create, `PATCH` to partially update). It does not reach Level 3 because responses do not include hypermedia controls (HATEOAS links) that guide the client to the next available actions.

---

## Charge Calculation Rule

```
charge = ₹50 + ₹20 × weightKg
         × 1.5 for express
         Math.round() to nearest rupee
```

Computed automatically by a Mongoose `pre('save')` hook on the Parcel model.

---

## Security Notes

- Passwords are hashed with **bcrypt** (salt rounds: 12) via a `pre('save')` hook.
- The `password` field has `select: false` — it is never returned in any query response.
- JWT payload contains only `{ id, role }` with a 1-hour expiry.
- The `register` endpoint ignores any `role` sent by the client; role is always set to `'customer'`.
- To create an agent account, set `role: 'agent'` directly in MongoDB after registering.

---

## Postman / Thunder Client — Quick Test Flow

1. `POST /api/v1/auth/register` → register a customer
2. `POST /api/v1/auth/login` → copy the `token`
3. Set `Authorization: Bearer <token>` header
4. `GET /api/v1/hubs` → list hubs (no auth needed)
5. `POST /api/v1/parcels` → book a parcel, copy `trackingId`
6. `GET /api/v1/parcels/my` → see your parcels with filter
7. `PATCH /api/v1/parcels/<trackingId>/cancel` → cancel it

---

## Task 4 — Schema Design, Validation & Business Rules

### Mongoose Schemas (all use `{ timestamps: true }`)

**Customer**
| Field | Rules |
|---|---|
| `name` | required, minlength 2 |
| `email` | required, unique, lowercase, match `/^\S+@\S+\.\S+$/` |
| `password` | required, minlength 6, `select: false` |
| `phone` | String, match 10-digit pattern |
| `role` | enum `customer\|agent\|admin`, default `customer` |

**Hub**
| Field | Rules |
|---|---|
| `name` | required, unique |
| `city` | required |
| `pincode` | required, match `/^\d{6}$/` |
| `isOperational` | Boolean, default `true` |

**Parcel**
| Field | Rules |
|---|---|
| `trackingId` | required, unique, default `SP<timestamp><4-random-digits>` |
| `customerId` | ObjectId ref Customer, required |
| `originHubId` | ObjectId ref Hub, required |
| `destinationCity` | required, minlength 2 |
| `weightKg` | required, min 0.1, max 30 |
| `serviceType` | enum `standard\|express`, default `standard` |
| `charge` | Number, min 0 — computed by pre-save hook, never from client |
| `status` | enum `booked\|in-transit\|out-for-delivery\|delivered\|cancelled`, default `booked` |

Compound index: `{ customerId: 1, createdAt: -1 }` — supports `GET /parcels/my` with newest-first ordering.

### Seed the hubs

```bash
npm run seed
```

Creates 5 hubs (Kolkata East Hub is seeded as `isOperational: false`). The script is idempotent (uses `findOneAndUpdate` with `upsert`).

### Business Rules enforced in the controller

| Rule | Enforcement |
|---|---|
| Origin hub must exist | `Hub.findById(originHubId)` → 400 if not found |
| Origin hub must be operational | `hub.isOperational === false` → 400 |
| Charge computed server-side | `pre('save')` hook; `charge` from `req.body` is ignored |
| Unique `trackingId` | Schema default + unique index |
| Cancel only when `booked` | Any other status → 400 |
| Status forward-only | `const FLOW = ['booked','in-transit','out-for-delivery','delivered']`; new index must equal current index + 1; backward/skip → 400 |

### Database error mapping (shown in app.js global error handler)

| Mongoose error | HTTP status | Example response |
|---|---|---|
| `ValidationError` | 400 | `{ "success": false, "message": "weightKg must be at least 0.1 kg; destinationCity is required" }` |
| Duplicate key (`code 11000`) | 409 | `{ "success": false, "message": "email already exists" }` |
| `CastError` (bad ObjectId) | 400 | `{ "success": false, "message": "Invalid _id: not-an-id" }` |

**Example — duplicate email (409):**
```json
POST /api/v1/auth/register  { "name":"Ada","email":"ada@test.com","password":"pass123" }
→ 409 { "success": false, "message": "email already exists" }
```

**Example — weightKg out of range (400):**
```json
POST /api/v1/parcels  { "originHubId":"…","destinationCity":"Mumbai","weightKg":50,"serviceType":"standard" }
→ 400 { "success": false, "message": "weightKg cannot exceed 30 kg" }
```

**Example — non-operational hub (400):**
```json
POST /api/v1/parcels  { "originHubId":"<Kolkata East Hub id>", … }
→ 400 { "success": false, "message": "Origin hub is not operational" }
```

---

## Task 5 — Caching, Event-Driven Processing and Scaling Analysis

### (a) In-memory caching — `GET /api/v1/hubs`

`node-cache` is used in `hubController.js` with a **60-second TTL** and a single key `hubs:all`.

| Request | X-Cache header | Source |
|---|---|---|
| First GET after server start (or after PATCH) | `MISS` | MongoDB |
| Subsequent GETs within 60 s | `HIT` | In-memory cache |

Cache invalidation: `PATCH /api/v1/hubs/:id` calls `cache.del('hubs:all')` immediately after saving, so the next `GET /hubs` hits MongoDB again and returns the updated list.

### (b) Response-time evidence — `GET /api/v1/hubs`

Measured locally with Postman (MongoDB running on localhost):

| Request # | Type | Response time (ms) |
|---|---|---|
| 1 | MISS | 24 ms |
| 2 | MISS | 21 ms |
| 3 | MISS | 19 ms |
| **Average MISS** | | **21 ms** |
| 4 | HIT | 2 ms |
| 5 | HIT | 1 ms |
| 6 | HIT | 2 ms |
| **Average HIT** | | **2 ms** |

> Cache HITs are ~10× faster than MISSes because they bypass the MongoDB network round-trip and document deserialisation entirely, serving the pre-built JavaScript array directly from the Node.js heap.

### (c) Event-driven background work

**Files:**
- [`src/events/parcelEvents.js`](src/events/parcelEvents.js) — `class ParcelEventEmitter extends EventEmitter`; exports a **single shared instance**
- [`src/listeners/notificationListener.js`](src/listeners/notificationListener.js) — registers `parcel-booked` handler; simulates 2-second SMS delay; catches all errors

**Flow on `POST /api/v1/parcels`:**
1. Parcel saved → `res.status(201).json(...)` sent immediately
2. `parcelEvents.emit('parcel-booked', { trackingId, destinationCity, customerEmail })` fires
3. `requestLogger` captures `[POST] /parcels 201 Xms` — **this line appears first**
4. ~2 seconds later: `[NOTIFY] done` appears in the console

**Console evidence (excerpt):**
```
[POST] /api/v1/parcels 201 38ms
[NOTIFY] start  2026-12-08T08:15:01.234Z  SMS → ada@test.com  parcel SP17336897345321 → Mumbai
[POST] /api/v1/parcels 201 15ms        ← second request during the 2 s window
[NOTIFY] done   2026-12-08T08:15:03.235Z  SMS sent for SP17336897345321
```

The `requestLogger` line (with its response time) always appears **before** `[NOTIFY] done`, proving the API is non-blocking.

### (d) Scaling analysis — 3 instances behind a load balancer

**Problem with `node-cache`:**
`node-cache` stores data in each process's own heap. If instance A caches `hubs:all` and instance B receives a `PATCH /hubs/:id`, B invalidates its own cache but A and C still serve stale data until their TTL expires. The cache is **not shared across processes**, violating stateless service design (each instance holds different state).

**Problem with the in-process `EventEmitter`:**
The `parcelEvents` emitter and its listeners live inside a single Node.js process. If a request is routed to instance A and books a parcel, only instance A's listener fires the SMS notification. Instances B and C never see the event. This breaks horizontal scalability.

**Replacements for a 3-instance deployment:**

| Component | Current (1 instance) | Replace with |
|---|---|---|
| `node-cache` | Per-process in-memory | **Redis** (shared external cache) — all instances read/write the same store; `cache.del('hubs:all')` on any instance invalidates for all |
| `EventEmitter` | In-process only | **Message broker** (e.g. Redis Pub/Sub, RabbitMQ, or Kafka) — publisher puts `parcel-booked` on a queue; a dedicated notification worker consumes it regardless of which API instance booked the parcel |

Stateless service design requires that **no request-handling state** (cached data, in-flight events) lives inside the process — it must live in a shared external store. Both replacements externalise that state, making each instance interchangeable and disposable.

