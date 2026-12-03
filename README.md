# DIGISOL Voting

A voucher-based voting platform for DIGISOL GROUP's internal awards and elections. Admins set up elections, categories and nominees, and hand out one-time voucher codes. Voters enter their code on any device and cast their ballot in under a minute. No accounts or sign-up needed.

---

## Features

**For voters**
- One voucher, one ballot. Each code works once and can't be reused.
- Mobile-first ballot: pick nominees in every category on a single page.
- Optional voter name, optional skipping of categories, shuffled nominee order.
- Optionally see results straight after voting.

**For admins**
- **Elections:** draft → published → closed lifecycle, with optional start and end dates.
- **Categories (positions):** single-choice or multi-vote ("pick up to N"), and can be restricted to a voter group.
- **Nominee pool:** reusable people with photo, division, role and email; bulk import supported. You can also add new nominees straight from a category.
- **Voter groups and vouchers:** generate codes in bulk and assign them to groups.
- **Results:** a full admin view with an audit trail, a public live monitor designed for a projector, and an option to seal results until voting closes.
- **Locked after publishing:** once an election is published, its categories and nominees can't be changed, so cast votes can't be altered or lost.

---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 |
| Backend | Node.js, Express 4, express-validator |
| Database | PostgreSQL via Prisma 7 (`@prisma/adapter-pg`) |
| Storage | Supabase Storage (nominee photos) |
| Auth | JWT (admin only), bcrypt password hashing |
| Docs | Swagger / OpenAPI at `/api-docs` |

---

## Project structure

```
Voting_System/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma        # Data model
│   │   └── migrations/          # SQL migrations
│   └── src/
│       ├── controllers/         # Request handlers
│       ├── models/              # Prisma data access
│       ├── routes/              # Express routes + Swagger annotations
│       ├── middleware/          # Auth, validation, uploads
│       ├── lib/storage.js       # Supabase photo storage
│       ├── db/                  # Prisma client + seed script
│       └── server.js            # App entry point
└── frontend/
    └── src/
        ├── app/                 # Routes (see "Pages" below)
        ├── components/          # Shared UI and brand components
        └── lib/                 # API client, types, hooks
```

---

## Getting started

### Prerequisites

- Node.js 20 or newer
- A PostgreSQL database (local, or hosted such as Neon or Supabase)
- A Supabase project with a storage bucket, for nominee photos. Optional: everything else works without it.

### 1. Backend

```bash
cd backend
npm install                 # also runs `prisma generate`
cp .env.example .env        # then fill in the values (see below)
npm run migrate             # apply database migrations
npm run seed                # create the default admin account
npm run dev                 # http://localhost:8000
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev                 # http://localhost:3000
```

The frontend calls the API at `http://localhost:8000/api` by default. To point it elsewhere, set `NEXT_PUBLIC_API_URL` in `frontend/.env.local`.

### 3. Sign in

Open `http://localhost:3000/admin/login` and sign in with the seeded account:

| Username | Password |
|---|---|
| `admin` | `admin123` |

> **Change this password before using the system for a real election.**

---

## Environment variables

### Backend (`backend/.env`)

| Variable | Required | Description |
|---|---|---|
| `PORT` | No | API port. Default `8000`. |
| `DATABASE_URL` | Yes | PostgreSQL connection string. |
| `JWT_SECRET` | Yes | Long random string used to sign admin tokens. |
| `JWT_EXPIRES_IN` | No | Admin session length, e.g. `24h`. |
| `NODE_ENV` | No | `development` or `production`. |
| `SUPABASE_URL` | For photos | Supabase project URL. |
| `SUPABASE_SERVICE_ROLE_KEY` | For photos | Service-role key. **Server-only, never expose it to the browser.** |
| `SUPABASE_BUCKET` | For photos | Storage bucket name, e.g. `nominee-photos`. |

### Frontend (`frontend/.env.local`)

| Variable | Required | Description |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | No | API base URL. Default `http://localhost:8000/api`. |

---

## Scripts

### Backend

| Command | Description |
|---|---|
| `npm run dev` | Start the API with auto-reload (nodemon). |
| `npm start` | Start the API in production mode. |
| `npm run migrate` | Apply pending migrations (`prisma migrate deploy`). |
| `npm run migrate:dev` | Create a new migration from schema changes. |
| `npm run seed` | Create or refresh the default admin account. |
| `npm run studio` | Open Prisma Studio to browse the database. |

### Frontend

| Command | Description |
|---|---|
| `npm run dev` | Start the development server. |
| `npm run build` | Create a production build. |
| `npm start` | Serve the production build. |
| `npm run lint` | Run ESLint. |

---

## Pages

| Route | Who | Purpose |
|---|---|---|
| `/` | Voters | Landing page |
| `/vote` | Voters | Enter a voucher code |
| `/vote/ballot` | Voters | Fill in and submit the ballot |
| `/results/[id]` | Public | Live results monitor (when enabled) |
| `/admin/login` | Admins | Sign in |
| `/admin/elections` | Admins | List and create elections |
| `/admin/elections/[id]` | Admins | Manage categories, voter groups, vouchers and settings |
| `/admin/elections/[id]/results` | Admins | Full results and audit trail |
| `/admin/nominees` | Admins | Nominee pool |

---

## API

Interactive documentation is served by the backend at **`http://localhost:8000/api-docs`**.

| Area | Base path |
|---|---|
| Auth | `/api/auth` (`login`, `me`) |
| Elections | `/api/elections` (CRUD, `publish`, `close`) |
| Categories | `/api/elections/:electionId/positions`, `/api/elections/positions/:id` |
| Voter groups | `/api/elections/:electionId/groups` |
| Vouchers | `/api/elections/:electionId/vouchers` |
| Results | `/api/elections/:id/results`, `/api/elections/:id/results/public` |
| Nominees | `/api/nominees` (CRUD, `bulk`, `:id/photo`) |
| Voting | `/api/vote/validate`, `/api/vote/submit` |

All admin endpoints need an `Authorization: Bearer <token>` header. The voting and public results endpoints are open.

---

## Security and integrity

- **One ballot per voucher:** the submission locks the voucher row inside a database transaction, so a code can't be used twice, even by two people submitting at the same moment.
- **Server-side ballot checks:** the server checks the election status, voting window, voter-group eligibility, vote limits and that each nominee belongs to the category.
- **Locked after publishing:** categories and nominee assignments can't be changed, and nominees on a live ballot can't be deleted, so recorded votes can't be lost.
- **Rate limiting:** limits are per IP address and sized for a whole office voting at once over one shared IP:
  - API: 3000 requests per 15 minutes.
  - Voting: 300 requests per minute.
- **Input validation:** all inputs are checked with `express-validator`.
- **Safe photo uploads:** uploads are checked by file content (JPG, PNG or WebP, max 5 MB), not just by file extension.

---

© DIGISOL GROUP. Internal use.
