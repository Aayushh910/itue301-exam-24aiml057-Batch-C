# SwiftParcel — Courier Booking & Tracking System

SwiftParcel is a full-stack courier booking, dispatch, and tracking platform built on the MERN stack. It enforces strict three-role access control (`customer`, `agent`, `admin`), backend-verified weight-based fare calculation, `node-cache` hub directory caching, asynchronous `EventEmitter` parcel booking notifications, and route-level React lazy loading.

---

## 2. Technology Stack

- **Frontend:** React 19, Vite 6, JavaScript (JSX), React Router DOM 7, Context API, Axios, CSS (centralized design tokens)
- **Backend:** Node.js, Express.js, Mongoose, MongoDB Atlas, `bcrypt`, `jsonwebtoken`, `dotenv`, `cors`, `node-cache`, Node.js `events` (`EventEmitter`)

---

## 3. User Roles & Dashboards

| Role | Dashboard Route | Responsibilities |
|---|---|---|
| **Customer** | `/dashboard`, `/book`, `/my-parcels` | View shipment summary & recent bookings, quick-track waybills, book parcels from operational hubs with live fare estimates, filter parcel history, and cancel `booked` parcels. |
| **Agent** | `/agent` | Look up parcels by tracking ID or parcel ID, advance delivery milestones along valid transitions, and toggle hub operational availability. |
| **Admin** | `/admin` | View live database overview stats, search/inspect customers, view & provision agent accounts, create/update hubs, and search/inspect all parcels. |

---

## 4. Main Features

- JWT authentication with `bcrypt` password hashing and `1h` token expiration.
- Public customer registration (strictly locked to `customer` role) and secure environment/admin staff provisioning.
- Operational-only origin hub booking enforcement and independent server-side charge calculation.
- Unique backend-generated tracking IDs (`SP-XXXXXXXX`) with collision retry handling.
- Strict parcel delivery state machine (`booked → in_transit → out_for_delivery → delivered`, plus `booked → cancelled`).
- In-memory `node-cache` caching on `GET /api/v1/hubs` (`hubs:all`, 60s TTL) with automatic invalidation on hub mutations.
- Non-blocking `EventEmitter` notification pipeline (`parcel-booked`) with simulated 2-second async SMS delivery.
- Lazy-loaded `/agent` and `/admin` routes using `React.lazy()` and `Suspense`.

---

## 5. Project Folder Structure

```text
SwiftParcel/
├── .env.example
├── .gitignore
├── README.md
├── backend/
│   ├── config/db.js
│   ├── controllers/
│   │   ├── adminController.js
│   │   ├── authController.js
│   │   ├── hubController.js
│   │   └── parcelController.js
│   ├── events/parcelEvents.js
│   ├── listeners/parcelNotificationListener.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   ├── errorMiddleware.js
│   │   ├── requestLogger.js
│   │   ├── validateObjectId.js
│   │   └── validateParcel.js
│   ├── models/
│   │   ├── Customer.js
│   │   ├── Hub.js
│   │   └── Parcel.js
│   ├── routes/
│   │   ├── adminRoutes.js
│   │   ├── authRoutes.js
│   │   ├── healthRoutes.js
│   │   ├── hubRoutes.js
│   │   └── parcelRoutes.js
│   ├── seed/
│   │   ├── seedHubs.js
│   │   └── seedStaff.js
│   ├── utils/
│   │   ├── cacheService.js
│   │   └── parcelUtils.js
│   ├── package.json
│   └── server.js
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── components/
        ├── context/AuthContext.jsx
        ├── hooks/useAuth.js
        ├── pages/
        │   ├── AdminDashboardPage.jsx
        │   ├── AgentPanelPage.jsx
        │   ├── AuthPage.jsx
        │   ├── BookParcelPage.jsx
        │   ├── CustomerDashboardPage.jsx
        │   └── MyParcelsPage.jsx
        ├── services/
        ├── styles/
        ├── App.jsx
        └── main.jsx
```

---

## 6. Installation Instructions

```powershell
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ..\frontend
npm install
```

---

## 7. Environment Variable Configuration

Use [.env.example](file:///d:/MATERIAL/5/AWDF/External/.env.example) as the template. Never commit `.env` files.

**`backend/.env`**
- `PORT` — API server port (default `5000`)
- `MONGODB_URI` — MongoDB Atlas connection string
- `JWT_SECRET` — Strong secret key for signing JWTs
- `JWT_EXPIRES_IN` — `1h`
- `CLIENT_URL` — Frontend origin (e.g., `http://localhost:5173`)
- `SEED_AGENT_NAME`, `SEED_AGENT_EMAIL`, `SEED_AGENT_PHONE`, `SEED_AGENT_PASSWORD`
- `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PHONE`, `SEED_ADMIN_PASSWORD`

**`frontend/.env`**
- `VITE_API_URL` — Backend API base URL (`http://localhost:5000/api/v1`)

---

## 8. MongoDB Atlas Setup

1. Create a MongoDB Atlas cluster and database user with read/write permissions.
2. Allow your machine's IP address in Atlas **Network Access**.
3. Copy the connection string into `MONGODB_URI` inside `backend/.env` with database name `swiftparcel`.

---

## 9. Hub & Staff Seeding Commands

Run inside `backend/`:

```powershell
# Idempotently seed 4 courier hubs (Mumbai, New Delhi, Bengaluru, Chennai)
npm run seed:hubs

# Idempotently provision initial Agent and Admin accounts from backend/.env
npm run seed:staff
```

---

## 10. Startup Commands

```powershell
# Terminal 1 — Backend (http://localhost:5000)
cd backend
npm run dev

# Terminal 2 — Frontend (http://localhost:5173)
cd frontend
npm run dev
```

Production frontend build:

```powershell
cd frontend
npm run build
```

---

## 11. Eight Mandatory Examination APIs

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Public | Register a new `customer` account |
| `POST` | `/api/v1/auth/login` | Public | Authenticate user and issue `1h` JWT |
| `GET` | `/api/v1/hubs` | Public | Fetch courier hubs (`X-Cache: HIT/MISS`) |
| `PATCH` | `/api/v1/hubs/:id` | Agent | Toggle hub operational status & invalidate cache |
| `POST` | `/api/v1/parcels` | Customer | Book parcel, compute charge, emit `parcel-booked` |
| `GET` | `/api/v1/parcels/my` | Customer | List authenticated customer's parcels (newest first) |
| `PATCH` | `/api/v1/parcels/:id/cancel` | Parcel Owner | Cancel own parcel when status is `booked` |
| `PATCH` | `/api/v1/parcels/:id/status` | Agent | Advance parcel status along allowed lifecycle |

---

## 12. Additional Agent & Admin APIs

- **Health Check:** `GET /api/health` (Public)
- **Session Profile:** `GET /api/v1/auth/me` (Authenticated)
- **Agent Lookup:** `GET /api/v1/parcels/lookup/:identifier` (Agent — search by MongoDB `_id` or `trackingId`)
- **Admin Overview:** `GET /api/v1/admin/stats` (Admin)
- **Admin Customers:** `GET /api/v1/admin/customers`, `GET /api/v1/admin/customers/:id` (Admin)
- **Admin Agents:** `GET /api/v1/admin/agents`, `POST /api/v1/admin/agents` (Admin)
- **Admin Hubs:** `POST /api/v1/admin/hubs`, `PATCH /api/v1/admin/hubs/:id` (Admin)
- **Admin Parcels:** `GET /api/v1/admin/parcels`, `GET /api/v1/admin/parcels/:id` (Admin)

---

## 13. Authentication & Role-Based Access Control

- `authGuard` verifies the `Authorization: Bearer <token>` JWT, checks expiration (`1h`), loads the user's current record from MongoDB, and attaches `req.user`. Invalid/expired tokens return `401`.
- `authorize(...roles)` restricts endpoints by role (`customer`, `agent`, `admin`) and returns `403` for insufficient permissions.
- On the frontend, `AuthContext` stores session state in `sessionStorage`, validates JWT `exp` claims, clears state on `401`, preserves valid sessions on `403`, and enforces role routes via `ProtectedRoute`.

---

## 14. Parcel Charge Formula

$$\text{Charge} = \text{round}\big((50 + 20 \times \text{weightKg}) \times \text{multiplier}\big)$$

- **Standard multiplier:** `1`
- **Express multiplier:** `1.5`
- **Example:** A `5 kg` Express parcel computes `round((50 + 20 × 5) × 1.5) = round(150 × 1.5) = ₹225`. The frontend previews this live during rendering while the backend independently calculates and stores the authoritative charge.

---

## 15. Caching Implementation (`node-cache`, 60s TTL)

- Implemented in `backend/utils/cacheService.js` using `node-cache` with key `hubs:all` and `stdTTL: 60` seconds.
- `GET /api/v1/hubs` checks `hubs:all`:
  - **Cache MISS:** Queries MongoDB `.lean()`, caches only the hub array for 60s, sets `X-Cache: MISS`.
  - **Cache HIT:** Returns cached hubs without querying MongoDB, sets `X-Cache: HIT`.
- Creating (`POST /api/v1/admin/hubs`) or updating (`PATCH /api/v1/hubs/:id`, `PATCH /api/v1/admin/hubs/:id`) any hub immediately calls `invalidateHubsCache()`.

---

## 16. EventEmitter Notification Flow

1. `POST /api/v1/parcels` saves the parcel to MongoDB and emits `parcel-booked` on a shared singleton `ParcelEventEmitter` (`backend/events/parcelEvents.js`) with `{ trackingId, destinationCity, customerEmail }` sourced from `req.user.email`.
2. Express returns HTTP `201` immediately without awaiting notification completion.
3. The registered listener (`backend/listeners/parcelNotificationListener.js`) schedules its async handler on the next tick (`setImmediate`), simulates a 2-second SMS dispatch inside `try/catch`, and logs:
   - `[API] POST /api/v1/parcels | 201 | ...ms`
   - `[NOTIFY] Started | Tracking: ... | Time: ...`
   - `[NOTIFY] SMS sent | Destination: ...`
   - `[NOTIFY] Completed | Tracking: ... | Time: ...`

---

## 17. Lazy Loading & Build Comparison

`AgentPanelPage` and `AdminDashboardPage` are loaded on demand via `React.lazy()` and `<Suspense>` in `frontend/src/App.jsx`, keeping role-specific consoles out of the initial Customer bundle.

| Build Configuration | Initial JS (`index.js`) | Initial CSS (`index.css`) | Lazy Chunks Generated |
|---|---|---|---|
| **Before Lazy Loading** (eager imports) | `399.35 kB` (`122.88 kB` gzip) | `32.48 kB` (`5.16 kB` gzip) | None (bundled in initial JS/CSS) |
| **After Lazy Loading** (`React.lazy`) | `370.37 kB` (`118.06 kB` gzip) | `25.44 kB` (`4.49 kB` gzip) | `AgentPanelPage` (`8.01 kB` JS / `3.49 kB` CSS) & `AdminDashboardPage` (`22.58 kB` JS / `3.55 kB` CSS) |

---

## 18. Cache Performance Measurements (`GET /api/v1/hubs`)

Measured sequentially against the live backend connected to MongoDB Atlas (cache invalidated before each MISS):

| Request | Cache Status | Response Time |
|---|---|---|
| 1 | `MISS` | `75.37 ms` |
| 2 | `HIT` | `2.96 ms` |
| 3 | `MISS` | `71.95 ms` |
| 4 | `HIT` | `2.92 ms` |
| 5 | `MISS` | `25.49 ms` |
| 6 | `HIT` | `2.21 ms` |

- **Average MISS:** `(75.37 + 71.95 + 25.49) / 3 = 57.60 ms`
- **Average HIT:** `(2.96 + 2.92 + 2.21) / 3 = 2.70 ms`

*(Actual timings vary with network conditions, MongoDB Atlas latency, and local machine load.)*

---

## 19. Richardson Maturity Model

SwiftParcel implements **Level 2** of the Richardson Maturity Model: endpoints expose distinct resource-oriented URIs (`/api/v1/hubs`, `/api/v1/parcels`, `/api/v1/admin/customers`) rather than a single RPC endpoint, and use semantic HTTP verbs (`GET`, `POST`, `PATCH`) with proper status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`). It is not Level 3 because JSON responses do not embed HATEOAS hypermedia links for dynamic state transitions.

---

## 20. Three-Instance Scaling Analysis

Running three independent Node.js backend instances behind a load balancer exposes two single-process limitations: `node-cache` stores `hubs:all` in each instance's private RAM (so a hub update on Instance 1 leaves stale caches on Instances 2 and 3), and `EventEmitter` only delivers `parcel-booked` events to listeners inside the emitting process (risking dropped notifications on process restart). To scale horizontally, keep the API stateless with shared JWT verification and MongoDB Atlas, replace `node-cache` with a centralized **Redis** cache for cross-instance invalidation, and replace in-process `EventEmitter` with **RabbitMQ** so dedicated notification workers reliably consume parcel booking events.

```text
                        ┌─────────────────────────┐
                        │     Load Balancer       │
                        └───────────┬─────────────┘
              ┌─────────────────────┼─────────────────────┐
              ▼                     ▼                     ▼
     ┌─────────────────┐   ┌─────────────────┐   ┌─────────────────┐
     │ Backend Inst 1  │   │ Backend Inst 2  │   │ Backend Inst 3  │
     └────────┬────────┘   └────────┬────────┘   └────────┬────────┘
              │                     │                     │
              └─────────────────────┼─────────────────────┘
                                    │
         ┌──────────────────────────┼──────────────────────────┐
         ▼                          ▼                          ▼
  ┌─────────────┐           ┌──────────────┐           ┌──────────────┐
  │   MongoDB   │           │    Redis     │           │   RabbitMQ   │
  │   (Shared)  │           │(Shared Cache)│           │(Event Broker)│
  └─────────────┘           └──────────────┘           └──────┬───────┘
                                                              ▼
                                                      ┌──────────────┐
                                                      │Notification  │
                                                      │   Workers    │
                                                      └──────────────┘
```
