# NirogSetu — Unified Paperless Healthcare Management Platform

NirogSetu is a full-stack **MERN** (MongoDB, Express.js, React, Node.js) healthcare coordination platform built for the **Frigga Cloud Labs** technical assessment. It connects five role-isolated portals — **Patient**, **Doctor**, **Laboratory**, **Hospital Admin**, and **Super Admin** — across a unified digital workflow from appointment booking and live OPD token queues to consultations, digital prescriptions, diagnostic lab orders, and private report delivery.

> **Important disclaimer:** This project is a software engineering demonstration using **synthetic demo data only**. It is **not** clinically certified and is **not** claimed compliant with healthcare regulations (e.g., HIPAA, DISHA, GDPR). Do **not** store real patient data or personal health information (PHI) in it.

---

## Live Links & Current Deployment Status

| Resource | URL | Verified Status (2026-12-22) |
| --- | --- | --- |
| **Frontend (Vercel)** | https://nirog-setu-fawn.vercel.app/login | Deployed; **pending dashboard config + redeploy** (currently built in Demo/Mock Mode, and direct deep links `/login`, `/patient` return `404` until `client/vercel.json` is pushed and redeployed). |
| **Backend API (Render)** | https://nirogsetu.onrender.com | Live (`NODE_ENV=production`); **pending `CLIENT_ORIGIN` update + redeploy** (CORS currently rejects `https://nirog-setu-fawn.vercel.app` with `403`). |
| **Health Endpoint** | https://nirogsetu.onrender.com/api/v1/health | HTTP `200`, MongoDB Atlas connected (`readyState: 1`). Local fix redacts DB host/name in production (pending redeploy). |
| **GitHub Repository** | https://github.com/codewithhype06/NirogSetu | Active repository |

> See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for the exact Render and Vercel settings required to switch the deployed site from Mock Mode to live end-to-end persistence.

---

## Problem Statement & Solution

**Problem:** Outpatient healthcare workflows often remain fragmented across paper slips, disconnected clinic queues, handwritten prescriptions, and manual lab report pickups — causing duplicate bookings, long waiting times, poor visibility for patients, and weak access isolation across hospital teams.

**Solution:** NirogSetu unifies these workflows into a single paperless multi-tenant web platform:
- **Role-isolated portals** tailored to patients, doctors, lab staff, hospital admins, and platform super admins.
- **Server-computed slots & atomic daily tokens** (`T-001`, `T-002`, ...) preventing double-booking with partial unique indexes and atomic counters.
- **Digital clinical continuity** linking appointment → consultation → auto-created follow-up → prescription → lab order → verified private report.
- **Security by design** with HS256 JWT + `sessionVersion` logout revocation, RBAC, hospital tenant scoping, patient ownership checks, fail-closed audited Super Admin actions, NoSQL operator rejection, Helmet headers, strict CORS, and magic-byte-verified private file storage.

---

## Features Across All Five Portals

| Portal | Key Features |
| --- | --- |
| **Patient** (`/patient`) | Dashboard command center, Find Doctors, 7-step Appointment Booking with live slots & atomic tokens, My Appointments (cancel/reschedule), Live Queue Tracking (PHI-minimized board), Digital Prescriptions, Lab Reports (authorized downloads), Medication Follow-Up reminders, Family Profiles, Digital Health Locker (private uploads), Profile Management. |
| **Doctor** (`/doctor`) | OPD Overview Dashboard, Appointments management, Live OPD Queue (`Call Next`, single-active-patient enforcement), Availability Management (days, hours, breaks, leaves, blocked slots), Digital Consultation (auto-creates follow-up when `followUpDate` is set), Prescription Builder, Lab Test Requests, Follow-Up Care Plans, Patient Medical History, Doctor Profile. |
| **Laboratory** (`/lab`) | Diagnostic Lab Dashboard, Test Requests queue, Sample Management (`requested → sample_collected → in_processing → verified → report_uploaded`), Report Management (private PDF/PNG/JPEG upload ≤ 5 MB with magic-byte check), Report History with authorized downloads. |
| **Hospital Admin** (`/admin`) | Hospital Operations Dashboard, Department Management (case-insensitive unique per hospital), Doctor Management (account provisioning & status toggle), Staff Management (lab staff provisioning), Patient Management, Appointment Monitoring, Hospital Analytics (tenant-scoped). |
| **Super Admin** (`/super-admin`) | SaaS Platform Overview, Hospital Management (onboarding & status), Hospital Admins provisioning, Platform Analytics, System Settings, and immutable `AuditLog` viewer. |

---

## Technology Stack & Architecture

```text
NirogSetu/
├── client/   # React 19, Vite 8, Tailwind CSS v4, React Router 7, Axios, Zod, React Hook Form, Recharts, Vitest
├── server/   # Node.js >= 20, Express 4, MongoDB (Mongoose 9.13.6), Socket.IO 4.8, bcrypt, JWT, Helmet, Multer
└── docs/     # Architecture, API Reference, Testing Report, Deployment Guide, Demo & Submission Guide, Screenshots folder
```

- **Frontend (`client/`):** Uses `AuthContext`, `AppDataContext`, `ProtectedRoute`, `axiosClient`, `apiMappers`, and `utils/roles.js` to support both:
  - **Live Backend Mode** (`VITE_USE_MOCK=false`): persists every workflow to MongoDB via `/api/v1`.
  - **Frontend Demo Mode** (`VITE_USE_MOCK=true`, default when unset): standalone in-memory walkthrough using synthetic mock data (`src/mocks/mockDb.js`).
- **Backend (`server/`):** Layered `routes → controllers → services → models` architecture exposing **17 mounted `/api/v1` route prefixes** across **15 route modules** and **17 Mongoose models** (plus `schemaOptions.js`). Includes centralized `AppError` handling, `asyncHandler`, and an authenticated Socket.IO server (`src/sockets/socketServer.js`).
- **Database:** MongoDB (local standalone or MongoDB Atlas) with strict schemas, partial unique booking indexes, case-insensitive department uniqueness, atomic `TokenCounter` documents, and append-oriented `AuditLog` records.

### Role Identifier Mapping

| Portal | Frontend Route | Frontend Role | Backend Role |
| --- | --- | --- | --- |
| Patient | `/patient` | `patient` | `patient` |
| Doctor | `/doctor` | `doctor` | `doctor` |
| Laboratory | `/lab` | `lab` | `lab` |
| Hospital Admin | `/admin` | `admin` | `hospital_admin` |
| Super Admin | `/super-admin` | `superadmin` | `super_admin` |

---

## Security Overview

- **Authentication & Revocation:** `bcrypt` password hashing (cost 12); HS256 JWT with issuer, audience, expiry, and `sessionVersion` verified against MongoDB on every request. Calling `POST /api/v1/auth/logout` increments `sessionVersion`, immediately invalidating prior tokens.
- **Public Registration Hardening:** `POST /api/v1/auth/register` creates **patient** accounts only and rejects `role` or unsupported fields (`400`).
- **Authorization & Isolation:** Role-based access control (`requireRoles`), hospital tenant scoping (`requireHospitalScope`), patient ownership checks (`requirePatientOwnership`), and fail-closed audited Super Admin checks (`requireAuditedSuperAdmin`).
- **Transport & Input Protection:** Helmet security headers (CSP, HSTS, `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`), strict CORS allowlist (no wildcard `*` in production; trailing slashes normalized), global & auth rate limits, 2 MB JSON limit, recursive NoSQL operator rejection (`$`, `.`, `__proto__`), ObjectId validation, and safe production error envelopes (no stack traces).
- **Private Medical File Storage:** Uploaded lab reports and locker documents are stored outside public static directories (`server/private_uploads/`, gitignored) using UUID keys, validated for MIME type, extension, size (≤ 5 MB), and magic bytes (`%PDF`, PNG, JPEG). `storageKey` and `sha256` are stripped from JSON responses, and downloads stream only through authenticated, authorized endpoints.
- **Fail-Closed Startup:** In `NODE_ENV=production`, `server/src/config/env.js` refuses to start if `MONGO_URI` is missing, `JWT_SECRET` is weak/placeholder/short (< 32 bytes), or `CLIENT_ORIGIN` contains `*`.

---

## Prerequisites

- **Node.js** `>= 20` (tested on `v24.13.0`)
- **npm** `>= 10`
- **MongoDB** 6+ / 8+ locally (`mongodb://127.0.0.1:27017`) or MongoDB Atlas

---

## Local Setup Instructions

### 1. Backend Setup

```bash
cd server
npm install
cp .env.example .env
# Windows CMD: copy .env.example .env
# Edit server/.env as needed (never commit .env)
```

Seed synthetic demo data (local dev only; idempotent; never drops existing data; refuses to run when `NODE_ENV=production`):

```bash
npm run seed
```

For **MongoDB Atlas / production demo databases**, use the dedicated production-safe idempotent seed script (never overwrites existing records or real patient data; requires explicit `ALLOW_PROD_SEED=true` and a strong `DEMO_SEED_PASSWORD` of >= 12 characters):

```bash
# Windows CMD (set MONGO_URI to your Atlas URI privately first):
set NODE_ENV=production
set ALLOW_PROD_SEED=true
set DEMO_SEED_PASSWORD=<strong-unique-password-12+-chars>
npm run seed:prod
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
# Windows CMD: copy .env.example .env
```

For **live backend mode**, configure `client/.env`:

```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
VITE_SOCKET_URL=http://localhost:5000
VITE_USE_MOCK=false
```

*(Set `VITE_USE_MOCK=true` only for standalone frontend-only mock demos.)*

Start the frontend:

```bash
npm run dev
```

Open `http://localhost:5173`.

---

## Environment Variables (No Secrets Included)

- **Backend (`server/.env.example`):** `NODE_ENV`, `PORT`, `CLIENT_ORIGIN`, `MONGO_URI`, `MONGO_REQUIRED`, `TEST_MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `UPLOAD_DIR`, `MAX_UPLOAD_BYTES`, `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX`, `AUTH_RATE_LIMIT_MAX`, `DEMO_SEED_PASSWORD`.
- **Frontend (`client/.env.example`):** `VITE_API_BASE_URL`, `VITE_SOCKET_URL`, `VITE_USE_MOCK`.

---

## Synthetic Demo Accounts (Local Dev Seed Only)

After running `npm run seed` locally (never in production), all synthetic accounts use `DEMO_SEED_PASSWORD` if set, or the local seed default defined in `server/src/scripts/seed.js`:

| Email | Role | Portal |
| --- | --- | --- |
| `patient@nirogsetu.demo` | `patient` | `/patient` |
| `doctor@nirogsetu.demo` | `doctor` | `/doctor` |
| `lab@nirogsetu.demo` | `lab` | `/lab` |
| `admin@nirogsetu.demo` | `hospital_admin` | `/admin` |
| `superadmin@nirogsetu.demo` | `super_admin` | `/super-admin` |

---

## Testing, Linting & Build Commands

### Backend (`server/`) — isolated `nirogsetu_test` DB only

```bash
cd server
npm test
```

Verified result on 2026-12-22: **`6/6` passed, `0` failed** (`14.1s`, `node --test --test-concurrency=1` covering `auth.test.js`, `domain.test.js`, `e2e.test.js`, and `security.test.js`).

### Frontend (`client/`)

```bash
cd client
npm test        # Vitest + React Testing Library — 5/5 passed (4.89s)
npm run lint    # oxlint — 0 errors, 7 warnings (118ms)
npm run build   # Vite 8.4.4 production build — passed (1.13s)
```

---

## End-to-End Workflow Walkthrough

1. **Patient** (`patient@nirogsetu.demo`) → Book Appointment → pick specialty, doctor, date, available slot → confirm → receive atomic token (`T-001`, `T-002`, ...).
2. **Doctor** (`doctor@nirogsetu.demo`) → Open Queue → Call Next Patient → Digital Consultation (vitals/notes/diagnosis/follow-up) → Issue Prescription → Order Lab Test.
3. **Lab Staff** (`lab@nirogsetu.demo`) → Test Requests / Sample Management → advance status (`requested → sample_collected → in_processing → verified → report_uploaded`) → upload PDF report to private storage.
4. **Patient** → view Consultation, Prescription, Follow-Up reminders, Notifications, and download the verified Lab Report via `GET /api/v1/reports/:id/download`.
5. **Hospital Admin** (`admin@nirogsetu.demo`) → manage departments, doctors, lab staff, patients, and hospital analytics.
6. **Super Admin** (`superadmin@nirogsetu.demo`) → onboard/manage hospitals, provision hospital admins, update platform settings, and review immutable `AuditLog` entries.

---

## Screenshots

Place genuine synthetic-data screenshots in [docs/screenshots/](docs/screenshots/README.md) following the checklist in [docs/DEMO_AND_SUBMISSION.md](docs/DEMO_AND_SUBMISSION.md). **No screenshots are committed yet** (submission screenshots should be captured after Vercel & Render are reconfigured in live backend mode).

---

## Known Limitations

- **Current live deployment gap:** Vercel is still serving Mock/Demo Mode with missing SPA rewrites on deep links, Render `CLIENT_ORIGIN` rejects the Vercel origin (`403`), and the production Atlas DB has 0 hospitals/doctors/departments/lab catalog records (exact dashboard steps in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)).
- **Socket.IO client:** Backend Socket.IO server is fully implemented with JWT handshake and authorized rooms; the live React frontend currently refreshes via REST (`AppDataContext.refreshAll`).
- **Auth extras:** Public self-registration creates **patient** accounts only; email password reset (SMTP) and MFA are not implemented.
- **File storage:** Private disk storage (`server/private_uploads/`) is ephemeral on container hosts like Render; production deployments should migrate to encrypted private object storage (S3/GCS/R2).
- **Standalone MongoDB compatibility:** Multi-document transactions are intentionally omitted so standalone local MongoDB instances work without requiring a replica set.
- **Production lint/bundle notices:** `oxlint` reports 7 non-blocking warnings (`react/only-export-components`, `react/set-state-in-effect`); Vite flags the main JS bundle chunk as > 500 kB minified (`1,267.92 kB` / `356.51 kB` gzip).

---

## Code0 & AI-Assisted Development Summary

Development history verified from repository commits and `.code0/tasks/`:
- **Initial project baseline (`59ca9a9`):** Five-portal React/Vite frontend with mock data and starter Express server.
- **Phase 2 via Code0 (`6b28e0cf9fdaa47ee653c43e`, commits `b0af17f`, `aa9d3fa`):** Core Mongoose models, hardened env validation, JWT + `sessionVersion` auth, RBAC middleware, and isolated auth tests.
- **Phases 3–7 via Code0/Antigravity (`6b296af818b0984e771541b6`, commit `5071abf`):** Full healthcare domain APIs, live frontend integration, private uploads, Socket.IO auth, E2E/security tests, dependency upgrade (`mongoose@9.13.6`), and docs.
- **Final QA & Readiness Audit (2026-12-22):** Live Render/Vercel/Atlas audit, CORS trailing-slash normalization, production `/health` redaction, `client/vercel.json`, and refreshed documentation & test verification.

Full breakdown with independent inspection & verification notes is in [docs/DEMO_AND_SUBMISSION.md](docs/DEMO_AND_SUBMISSION.md).

---

## Supplementary Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — Mermaid system architecture, JWT revocation, and private upload/download diagrams.
- [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md) — Complete REST API reference for `/api/v1`.
- [docs/TESTING_REPORT.md](docs/TESTING_REPORT.md) — Executed backend, frontend, lint, build, security, and live deployment verification results.
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) — Live URLs, required Render/Vercel dashboard settings, and post-deployment checklist.
- [docs/DEMO_AND_SUBMISSION.md](docs/DEMO_AND_SUBMISSION.md) — 5–10 minute demo walkthrough, Code0 usage log, limitations, screenshots checklist, and submission checklist.
- [server/README.md](server/README.md) — Backend architecture, Mongoose schema constraints, and API summary.
- [client/README.md](client/README.md) — Frontend modes, env vars, Vercel SPA rewrite, and commands.
