# SwiftParcel — Courier Booking & Tracking Platform

SwiftParcel is a full-stack courier booking, tracking, and dispatch management application built with the MERN stack (MongoDB, Express.js, React + Vite, Node.js).

## Project Structure

```text
SwiftParcel/
├── backend/
│   ├── config/          # Database connection configuration
│   ├── controllers/     # Route controllers (Phase 2)
│   ├── events/          # Domain event definitions (Phase 2+)
│   ├── listeners/       # Event listeners (Phase 2+)
│   ├── middleware/      # Express error & auth middleware
│   ├── models/          # Mongoose schemas (Customer, Hub, Parcel)
│   ├── routes/          # Express route definitions
│   ├── seed/            # Idempotent database seed scripts
│   ├── utils/           # Shared backend helpers
│   └── server.js        # Express app initialization & server startup
├── frontend/
│   └── src/
│       ├── assets/      # Static assets
│       ├── components/  # Reusable UI & routing components
│       ├── context/     # AuthContext for session & role state
│       ├── hooks/       # Custom React hooks
│       ├── pages/       # Route views (Auth, BookParcel, MyParcels, AgentPanel)
│       ├── services/    # Axios API client & endpoint wrappers
│       ├── styles/      # Centralized CSS design tokens & global styles
│       ├── App.jsx      # Route configuration & lazy loading
│       └── main.jsx     # React application entry point
├── .env.example         # Template environment variables
├── .gitignore
└── README.md
```

## Phase 1 Scope

- **Frontend UI & Architecture:** Complete React + Vite application with centralized design tokens, responsive layouts, AuthContext, protected role-based routing, lazy-loaded Agent Panel (`React.lazy` + `Suspense`), and all four pages (`/`, `/book`, `/my-parcels`, `/agent`).
- **Backend Foundation:** Express server setup with CORS, JSON parsing, `dotenv`, `/api/health` endpoint, centralized error handling, separate MongoDB connection module, Mongoose models (`Customer`, `Hub`, `Parcel`) with validation and indexes, and an idempotent hub seed script.

## Environment Setup

1. Copy `.env.example` values into `backend/.env` and `frontend/.env` respectively.
2. Install dependencies:
   - `cd backend && npm install`
   - `cd frontend && npm install`
3. Seed initial hubs:
   - `cd backend && npm run seed:hubs`
4. Run development servers:
   - Backend: `cd backend && npm run dev` (or `npm start`)
   - Frontend: `cd frontend && npm run dev`
