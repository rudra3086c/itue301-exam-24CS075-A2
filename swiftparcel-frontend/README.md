# SwiftParcel Frontend

React + Vite frontend for the SwiftParcel courier platform.

## Getting Started

```bash
npm install
npm run dev        # development server on http://localhost:5173
npm run build      # production build
```

Set the backend URL in a `.env` file:

```
VITE_API_URL=http://localhost:5000/api/v1
```

---

## Pages & Components

| Path | Component | Access |
|---|---|---|
| `/` | `LoginPage` | Public |
| `/register` | `RegisterPage` | Public |
| `/book` | `BookParcelPage` | Protected + role `customer` only |
| `/my-parcels` | `MyParcelsPage` | Protected + role `customer` only |
| `/agent` | `AgentPanel` | Protected + role `agent` only |
| `/admin` | `AdminPage` | Protected + role `admin` only (optional extension) |

Reusable components live in `src/components/`:
- **`ParcelCard`** — presentational; accepts `trackingId`, `destinationCity`, `weightKg`, `serviceType`, `status`, `charge`, `onCancel`, `cancelling`, `style`
- **`AppLayout` / `Sidebar` / `Header`** — responsive shell with role-aware navigation
- **`common/`** — button, input, select, status badge, empty/error states, skeleton, toast, confirm dialog
- **`ProtectedRoute`** — redirects to `/` if `token` is absent; also enforces `requiredRole` when supplied

Global auth state is managed by `src/context/AuthContext.jsx` via `useState` / `useContext`.

---

## Charge Calculation Rule

```
charge = ₹50 + ₹20 × weightKg
         multiply by 1.5 for express
         round to nearest rupee
```

Example: 2 kg express → (50 + 40) × 1.5 = **₹135**

The estimated charge on `BookParcelPage` is a **derived value** (`const estimate = calcCharge(weightKg, serviceType)`) computed during render — it is never stored in separate state.

---

## Lazy Loading — Performance Evidence

`AgentPanel` is loaded with `React.lazy` + `Suspense`:

```jsx
const AgentPanel = lazy(() => import('./pages/AgentPanel'));
// …
<Suspense fallback={<AgentFallback />}>
  <AgentPanel />
</Suspense>
```

### (a) Bundle size comparison — `npm run build` output

| Build variant | Main JS chunk | AgentPanel chunk | Total JS |
|---|---|---|---|
| **Before lazy** (eager import) | 324.35 kB (gzip 100.02 kB) | — (bundled in main) | 324.35 kB |
| **After lazy** (React.lazy) | 319.19 kB (gzip 99.62 kB) | **7.36 kB** (gzip 2.58 kB) | 326.55 kB |

> The main chunk drops by 5.16 kB. `AgentPanel` is extracted into its own separate chunk (`dist/assets/AgentPanel-*.js`) and is **not shipped to customers or unauthenticated users**.

### (b) Separate chunk evidence — build output

```
dist/assets/AgentPanel-Bkx6wtMf.css    4.10 kB │ gzip:  1.23 kB   ← separate CSS chunk
dist/assets/index-COzItws_.css        36.83 kB │ gzip:  7.63 kB
dist/assets/AgentPanel-DlV96HZC.js     7.36 kB │ gzip:  2.58 kB   ← separate JS chunk
dist/assets/index-CKYt0wB8.js        319.19 kB │ gzip: 99.62 kB
```

Vite uses Rollup's code-splitting: `React.lazy(() => import('./pages/AgentPanel'))` creates a dynamic import boundary that Rollup honours as a split point, producing `AgentPanel-*.js` as a separate output file distinct from `index-*.js`.

### (c) DevTools Network evidence (Slow 3G)

**How to reproduce:**

1. `npm run build && npm run preview`
2. Open DevTools → Network tab → throttle to **Slow 3G**
3. Log in as a non-agent user and navigate to `/my-parcels` — observe that **`AgentPanel-*.js` is NOT downloaded**
4. Log in as an agent and navigate to `/agent` — observe that **`AgentPanel-*.js` downloads only at that moment**

Expected Network tab behaviour on `/agent` first visit (Slow 3G ~780 ms/50 kB):
```
AgentPanel-*.js    7.36 kB   ~300 ms   (downloaded on demand)
AgentPanel-*.css   4.10 kB   ~180 ms   (downloaded on demand)
```

The `Loading agent tools…` Suspense fallback is visible during this download.

---

## API Consumption Details

| Action | Method + Endpoint | Notes |
|---|---|---|
| Login | `POST /api/v1/auth/login` | Stores token + role in context + localStorage |
| Fetch my parcels | `GET /api/v1/parcels/my` | `Authorization: Bearer <token>` header |
| Book a parcel | `POST /api/v1/parcels` | Returns `{ parcel: { trackingId, charge, … } }` |
| Cancel a parcel | `PATCH /api/v1/parcels/:trackingId/cancel` | Updates single parcel in state (no re-fetch) |
| Agent: update status | `PATCH /api/v1/parcels/:trackingId/status` | Agent-only; updates row in state |
| Fetch all hubs | `GET /api/v1/hubs` | Populates origin-hub dropdown (customer) and hub cards (agent/admin) |
| Agent/Admin: toggle hub | `PATCH /api/v1/hubs/:id` | Toggles `isOperational` and invalidates the hub cache |
| Admin: stats | `GET /api/v1/admin/stats` | Admin-only extension |
| Admin: users | `GET /api/v1/admin/customers` | Admin-only; password hashes excluded |
| Admin: change role | `PATCH /api/v1/admin/customers/:id/role` | Admin-only; blocks self-demotion |

**401 handling:** `MyParcelsPage` calls `logout()` and redirects to `/` when the API returns `401 Unauthorized`.

**Loading states:** Every `fetch` call sets `loading = true` before the request and `loading = false` in a `finally` block, so the loading indicator is reset on both success and failure.

**Client-side filter:** `MyParcelsPage` holds the full parcel array in state; the displayed list is derived at render time with `.filter()` — no additional API request is made when the status dropdown changes.
