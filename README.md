# NirogSetu — Unified Paperless Healthcare Management Platform

NirogSetu is a full-stack **MERN** (MongoDB, Express.js, React, Node.js) healthcare coordination platform with five role-isolated portals: **Patient**, **Doctor**, **Laboratory**, **Hospital Admin**, and **Super Admin**.

> **Important disclaimer:** This repository is a software engineering project using **synthetic demo data only**. It is **not** clinically certified or claimed compliant with healthcare regulations (e.g., HIPAA, DISHA, GDPR). Do not store real patient data in it.

---

## Architecture Overview

```text
NirogSetu/
├── client/   # React 19 + Vite + Tailwind CSS v4 (5 role portals, live API + optional demo mock mode)
└── server/   # Node.js + Express 4 + MongoDB (Mongoose 8) + Socket.IO + Helmet + Rate Limiting + Multer
```

- **Backend (`/api/v1`):** Layered `routes → controllers → services → models` architecture with centralized `AppError` handling, `asyncHandler`, JWT HS256 auth + `sessionVersion` revocation, RBAC, hospital tenant isolation, patient ownership checks, fail-closed audited Super Admin guards, NoSQL operator rejection, Helmet headers, strict CORS, rate limiting, and private (non-static) lab report file storage with magic-byte verification.
- **Frontend:** Existing React/Vite portal architecture (`AuthContext`, `AppDataContext`, `ProtectedRoute`, `axiosClient`, `apiMappers`, role normalization) supporting both:
  - **Live Backend Mode** (`VITE_USE_MOCK=false`): persists every workflow to MongoDB via `/api/v1`.
  - **Frontend Demo Mode** (`VITE_USE_MOCK=true`, default): standalone in-memory walkthrough using mock data.

### Role Identifier Mapping

| Portal | Frontend Route | Frontend Role | Backend Role |
| --- | --- | --- | --- |
| Patient | `/patient` | `patient` | `patient` |
| Doctor | `/doctor` | `doctor` | `doctor` |
| Laboratory | `/lab` | `lab` | `lab` |
| Hospital Admin | `/admin` | `admin` | `hospital_admin` |
| Super Admin | `/super-admin` | `superadmin` | `super_admin` |

---

## Prerequisites

- **Node.js** >= 20 (verified on Node `v24.13.0`)
- **npm** >= 10
- **MongoDB** 6+ / 8+ running locally (default `mongodb://127.0.0.1:27017`) or an isolated test/dev connection string

---

## Quick Start (Local Development)

### 1. Backend Setup

```bash
cd server
npm install
cp .env.example .env
# Edit server/.env as needed (never commit .env!)
```

Seed synthetic demo data (idempotent; never drops existing data; refuses to run in production):

```bash
npm run seed
```

Start the API server:

```bash
npm run dev     # auto-restart in development
# or
npm start
```

Verify health:

```bash
curl http://localhost:5000/api/v1/health
```

### 2. Frontend Setup

```bash
cd client
npm install
cp .env.example .env
```

For **live backend mode**, set inside `client/.env`:

```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
VITE_SOCKET_URL=http://localhost:5000
VITE_USE_MOCK=false
```

Start the frontend:

```bash
npm run dev
```

Open `http://localhost:5173`.

---

## Synthetic Demo Accounts (after `npm run seed`)

All accounts use the value of `DEMO_SEED_PASSWORD` (if set before running `npm run seed`) or the local development seed default in `server/src/scripts/seed.js`:

| Email | Role | Portal |
| --- | --- | --- |
| `patient@nirogsetu.demo` | `patient` | `/patient` |
| `doctor@nirogsetu.demo` | `doctor` | `/doctor` |
| `lab@nirogsetu.demo` | `lab` | `/lab` |
| `admin@nirogsetu.demo` | `hospital_admin` | `/admin` |
| `superadmin@nirogsetu.demo` | `super_admin` | `/super-admin` |

---

## Testing, Linting & Build

### Backend Tests (isolated `nirogsetu_test` DB only)

```bash
cd server
npm test
```

Runs `node --test --test-concurrency=1` covering:
- `test/auth.test.js` — registration, duplicate email, role escalation rejection, bcrypt hashing, login, JWT expiry/malformed token, logout invalidation, RBAC, tenant isolation, patient ownership, fail-closed Super Admin auditing.
- `test/domain.test.js` — full hospital → department → doctor → availability → appointment booking → duplicate slot `409` → atomic tokens → queue privacy & transitions → consultation → auto follow-up → prescription → lab order lifecycle → private report PDF upload (magic byte check + storageKey suppression) → authorized downloads → notifications → all 5 dashboards.
- `test/security.test.js` — fail-closed production env checks, CORS rejection, malformed JSON, invalid ObjectId, `404`, oversized upload `413`.

### Frontend Tests, Lint & Build

```bash
cd client
npm test        # Vitest + React Testing Library
npm run lint    # oxlint
npm run build   # Vite production bundle
```

---

## End-to-End Workflow Walkthrough

1. Sign in as **Patient** (`patient@nirogsetu.demo`) → Book Appointment → pick specialty, doctor, date, available slot → confirm → receive atomic token (`T-001`, `T-002`, ...).
2. Sign in as **Doctor** (`doctor@nirogsetu.demo`) → Open Queue → Call Next Patient → Open Digital Consultation → record vitals/diagnosis/follow-up → Issue Digital Prescription → Order Lab Test.
3. Sign in as **Lab Staff** (`lab@nirogsetu.demo`) → Test Requests / Sample Management → advance status (`requested → sample_collected → in_processing → report_uploaded`) → upload PDF report (stored privately in `server/private_uploads/`).
4. Return to **Patient** → view Consultation, Prescription, Care Plan reminders, Notifications, and download the verified Lab Report via authorized stream (`GET /api/v1/reports/:id/download`).
5. Sign in as **Hospital Admin** (`admin@nirogsetu.demo`) → manage departments, doctors, lab staff, patients, and hospital analytics.
6. Sign in as **Super Admin** (`superadmin@nirogsetu.demo`) → onboard/manage hospitals, provision hospital admins, update platform settings, and review immutable `AuditLog` entries.

---

## Known Limitations

- Public self-registration creates **patient** accounts only; password reset email delivery and MFA are not implemented (no SMTP provider connected).
- Live frontend currently uses REST API refresh rather than a full `socket.io-client` connection (the backend Socket.IO server is fully implemented with JWT handshake authentication and authorized room joins).
- Multi-document MongoDB transactions are not used for registration/doctor creation compensating rollbacks so standalone local MongoDB instances work out of the box without requiring a replica set.
- Uploaded medical files are stored on local disk inside `server/private_uploads/` (gitignored); production deployments should use encrypted private object storage (e.g., S3/GCS with short-lived presigned access).
- Some secondary admin/lab modals (e.g., creating new doctor/staff accounts from the admin table) can be further wired to the existing `POST /doctors` and `POST /admin/staff` backend endpoints.

---

## Further Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — Mermaid system architecture, auth revocation, and private upload/download diagrams.
- [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md) — Complete REST API reference for `/api/v1`.
- [docs/TESTING_REPORT.md](docs/TESTING_REPORT.md) — Executed backend, frontend, E2E, security, lint, build, and `npm audit` results.
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) — Production deployment checklist and environment variable guide.
- [docs/DEMO_AND_SUBMISSION.md](docs/DEMO_AND_SUBMISSION.md) — 5–10 minute demo script, known limitations, screenshot checklist, and honest AI/CodeZero usage log.
- [server/README.md](server/README.md) — Backend architecture, Mongoose schema relationships, and commands.
