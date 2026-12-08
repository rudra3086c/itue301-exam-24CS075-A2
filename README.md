# SwiftParcel — Full-Stack Courier Platform

> ITUE301 Exam — React + Express + MongoDB Atlas

A web platform where customers book and track parcels, delivery agents update parcel status, and frequently read data is served quickly without blocking the API.

---

## Repository Structure

```
/
├── swiftparcel-frontend/   ← React + Vite frontend
├── swiftparcel-backend/    ← Express + MongoDB API
└── README.md               ← this file
```

---

## Run Steps

### Prerequisites
- Node.js 18+
- MongoDB Atlas account (free tier is fine)

### Step 1 — Clone & configure backend

```bash
cd swiftparcel-backend
npm install
```

Create a `.env` file (copy from `.env.example`):
```
PORT=5000
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/swiftparcel?retryWrites=true&w=majority
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=1h
```

### Step 2 — Seed data

```bash
npm run seed         # creates 5 hubs (Kolkata East Hub is non-operational)
npm run seed:staff   # creates agent@swiftparcel.com / agent123 and admin@swiftparcel.com / admin123
```

### Step 3 — Start the backend

```bash
npm run dev          # starts on http://localhost:5000
```

Wait for:
```
[NOTIFY] notificationListener registered
MongoDB Atlas connected
SwiftParcel API running on http://localhost:5000
```

### Step 4 — Configure & start frontend

```bash
cd swiftparcel-frontend
npm install
```

Create a `.env` file:
```
VITE_API_URL=http://localhost:5000/api/v1
```

```bash
npm run dev          # starts on http://localhost:5173
```

Open **http://localhost:5173** — register a customer account or login with the seeded credentials.

---

## Default Accounts

| Role | Email | Password |
|---|---|---|
| Customer | _(register via app)_ | _(your choice)_ |
| Delivery Agent | `agent@swiftparcel.com` | `agent123` |
| Admin | `admin@swiftparcel.com` | `admin123` |

---

## API Endpoints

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
| `PATCH` | `/api/v1/parcels/:id/status` | Agent | Forward-only status update |
| `GET` | `/api/v1/admin/customers` | Admin | List all users |
| `PATCH` | `/api/v1/admin/customers/:id/role` | Admin | Promote / demote user |

---

## Charge Rule

```
charge = ₹50 + ₹20 × weightKg
         × 1.5 for express
         Math.round() to nearest rupee
```

Example: 2 kg express → (50 + 40) × 1.5 = **₹135**

---

## Richardson Maturity Model

**This API reaches Level 2 (HTTP Verbs + Resources).**

Resources are identified by meaningful URIs (`/api/v1/parcels`, `/api/v1/hubs/:id`) and operations use the correct HTTP verbs (`GET` to read, `POST` to create, `PATCH` to partially update). It does not reach Level 3 because responses do not include hypermedia controls (HATEOAS links) that guide the client to the next available action.

---

## Lazy Loading — Bundle Size Evidence

`AgentPanel` is loaded with `React.lazy + Suspense`. Vite emits it as a **separate chunk** that is only downloaded when an agent navigates to `/agent`.

| Build variant | Main JS | AgentPanel chunk | Total JS |
|---|---|---|---|
| **Before lazy** (eager import) | 324.35 kB (gzip 100.02 kB) | — bundled in main | 324.35 kB |
| **After lazy** (`React.lazy`) | 319.19 kB (gzip 99.62 kB) | **7.36 kB** (gzip 2.58 kB) | 326.55 kB |

Build output confirming separate chunk:
```
dist/assets/AgentPanel-Bkx6wtMf.css    4.10 kB │ gzip:  1.23 kB
dist/assets/index-COzItws_.css        36.83 kB │ gzip:  7.63 kB
dist/assets/AgentPanel-DlV96HZC.js     7.36 kB │ gzip:  2.58 kB   ← separate chunk
dist/assets/index-CKYt0wB8.js        319.19 kB │ gzip: 99.62 kB
```

To reproduce the Network tab evidence:
1. `cd frontend && npm run build && npm run preview`
2. DevTools → Network → throttle **Slow 3G**
3. Navigate to `/agent` → `AgentPanel-*.js` downloads only at that moment

---

## In-Memory Cache — Response Time Evidence

`GET /api/v1/hubs` is cached with **node-cache** (60-second TTL, key `hubs:all`).  
`PATCH /api/v1/hubs/:id` calls `cache.del('hubs:all')` to force the next GET to be a MISS.

| Request # | X-Cache | Response time |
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

---

## Event-Driven Async — Console Evidence

After `POST /api/v1/parcels`, the server emits a `parcel-booked` event via a custom `EventEmitter`. The notification listener simulates a 2-second SMS delay. The API does **not** wait for the notification before sending `201`.

Console output (note order — requestLogger appears **before** `[NOTIFY] done`):
```
[POST] /api/v1/parcels 201 38ms          ← response logged immediately
[NOTIFY] start  2026-12-08T08:15:01.234Z  SMS → customer@test.com  parcel SP... → Mumbai
[NOTIFY] done   2026-12-08T08:15:03.235Z  SMS sent for SP...        ← ~2 s later
```

---

## Scaling Analysis — 3 Instances Behind a Load Balancer

**Problem with `node-cache`:**  
`node-cache` stores data in each process's own heap. If instance A caches `hubs:all` and instance B receives `PATCH /hubs/:id`, B invalidates its own cache but A and C still serve stale data until their TTL expires. The cache is not shared across processes, violating stateless service design.

**Problem with the in-process `EventEmitter`:**  
The `parcelEvents` emitter lives inside a single Node.js process. If a request is routed to instance A and books a parcel, only instance A's listener fires the SMS notification. Instances B and C never see the event.

**Replacements:**

| Component | Current | Replace with |
|---|---|---|
| `node-cache` | Per-process in-memory | **Redis** — shared external cache; `DEL hubs:all` on any instance invalidates for all |
| `EventEmitter` | In-process only | **Message broker** (Redis Pub/Sub, RabbitMQ, Kafka) — any instance publishes; a dedicated worker consumes |

Stateless service design requires that no request-handling state (cached data, in-flight events) lives inside the process — it must live in a shared external store, making each instance interchangeable and disposable.
