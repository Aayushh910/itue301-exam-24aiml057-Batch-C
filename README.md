# SwiftParcel — Courier Booking & Tracking Platform

SwiftParcel is a full-stack courier booking, tracking, and dispatch management application built with the MERN stack (MongoDB, Express.js, React + Vite, Node.js).

## Project Structure

```text
SwiftParcel/
├── backend/
│   ├── config/          # Database connection configuration
│   ├── controllers/     # Auth, Hub, Parcel, and Admin controllers
│   ├── events/          # Domain event definitions (Phase 3)
│   ├── listeners/       # Event listeners (Phase 3)
│   ├── middleware/      # Request logger, JWT auth/authorize, validation, error handling
│   ├── models/          # Mongoose schemas (Customer, Hub, Parcel)
│   ├── routes/          # Express route definitions (/api/health, /api/v1/*)
│   ├── seed/            # Idempotent hub and staff provisioning seed scripts
│   ├── utils/           # Parcel charge, tracking ID, and transition helpers
│   └── server.js        # Express app initialization & server startup
├── frontend/
│   └── src/
│       ├── assets/      # Static assets
│       ├── components/  # Reusable UI & role-based routing components
│       ├── context/     # AuthContext using sessionStorage & JWT expiry checks
│       ├── hooks/       # Custom React hooks
│       ├── pages/       # Auth, Customer Dashboard, Book Parcel, My Parcels, Agent Panel, Admin Dashboard
│       ├── services/    # Axios API client & endpoint wrappers
│       ├── styles/      # Centralized CSS design tokens & global styles
│       ├── App.jsx      # Role-protected routes & lazy loading
│       └── main.jsx     # React application entry point
├── .env.example         # Template environment variables
├── .gitignore
└── README.md
```

## Environment Setup

1. Create `backend/.env` and `frontend/.env` using the template keys in `.env.example` (ensure `JWT_EXPIRES_IN=1h` and `VITE_API_URL=http://localhost:5000/api/v1`).
2. Install dependencies:
   - `cd backend && npm install`
   - `cd frontend && npm install`
3. Seed initial hubs and provision initial Agent / Admin accounts:
   - `cd backend && npm run seed:hubs`
   - `cd backend && npm run seed:staff`
4. Run development servers:
   - Backend: `cd backend && npm run dev`
   - Frontend: `cd frontend && npm run dev`
