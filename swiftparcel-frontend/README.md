# SwiftParcel Frontend

React + Vite frontend for the SwiftParcel courier platform.

## Stack

- **React 19** + **Vite 8**
- **React Router DOM 7** (client-side routing)
- **lucide-react** icons
- CSS Modules for scoped styling
- `React.lazy` + `Suspense` for code-split AgentPanel

## Setup

```bash
npm install
# create a .env file (see .env.example)
npm run dev       # http://localhost:5173
npm run build     # production build
npm run preview   # preview production build locally
```

## Environment Variables

Create a `.env` file in this directory:

```
VITE_API_URL=http://localhost:5000/api/v1
```

## Pages & Routes

| Route | Component | Access |
|---|---|---|
| `/` | `LoginPage` | Public |
| `/register` | `RegisterPage` | Public |
| `/book` | `BookParcelPage` | Protected — role `customer` |
| `/my-parcels` | `MyParcelsPage` | Protected — role `customer` |
| `/agent` | `AgentPanel` | Protected — role `agent` (lazy-loaded) |
| `/admin` | `AdminPage` | Protected — role `admin` |

## Component Structure

```
src/
├── context/
│   └── AuthContext.jsx         ← global auth state (token, role, customer)
├── components/
│   ├── common/                 ← Button, Input, Select, StatusBadge,
│   │                              LoadingSpinner, EmptyState, ErrorState,
│   │                              Toast, ConfirmDialog, PageSkeleton
│   ├── layout/                 ← AppLayout, Sidebar, Header, AuthLayout, PageHeader
│   ├── parcels/                ← ParcelProgress (step indicator)
│   ├── ParcelCard.jsx          ← presentational; never calls API
│   └── ProtectedRoute.jsx      ← redirects to / if no token / wrong role
├── pages/
│   ├── LoginPage.jsx
│   ├── RegisterPage.jsx
│   ├── BookParcelPage.jsx      ← live charge estimate (derived, not stored in state)
│   ├── MyParcelsPage.jsx       ← fetch + filter + cancel
│   ├── AgentPanel.jsx          ← lazy-loaded separate chunk
│   └── AdminPage.jsx
└── lib/
    └── format.js
```

## ParcelCard Props

| Prop | Type | Description |
|---|---|---|
| `trackingId` | string | Unique parcel ID |
| `destinationCity` | string | Delivery city |
| `weightKg` | number | Weight |
| `serviceType` | `'standard'` \| `'express'` | Shows EXPRESS tag if express |
| `status` | enum string | Renders coloured status badge |
| `charge` | number | Displayed as ₹charge |
| `onCancel` | function | Called with `trackingId`; shown only when `status === 'booked'` |
| `cancelling` | boolean | Shows loading state on Cancel button |

## Charge Calculation (live estimate)

```js
// Derived at render time — NOT stored in state
const estimate = calcCharge(weightKg, serviceType);
// charge = ₹50 + ₹20×weightKg; ×1.5 for express; Math.round()
```

## Lazy Loading Evidence

```
dist/assets/AgentPanel-*.js    7.36 kB  (separate chunk)
dist/assets/index-*.js       319.19 kB  (main bundle)
```

The main bundle drops by ~5 kB vs eager import. The AgentPanel chunk is downloaded only when an agent navigates to `/agent`.

## Auth Flow

1. `AuthContext` holds `{ customer, token, role }` in state + `localStorage`
2. `login()` stores all three; `logout()` clears them
3. `ProtectedRoute` redirects to `/` if no token; also enforces `requiredRole`
4. On `401` from API → `logout()` + redirect to `/`
