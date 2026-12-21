# NirogSetu — Testing & Security Verification Report

**Date:** 2026-12-22  
**Environment:** Windows, Node.js `v24.13.0`, npm `11.6.2`, MongoDB `8.2` (isolated test database `nirogsetu_test`).  
**Data Policy:** Synthetic test fixtures only. Production and `nirogsetu` dev database were never dropped or wiped.

---

## Summary of Executed Checks

| Category | Command | Result | Details |
| --- | --- | --- | --- |
| Backend Auth, Domain, E2E & Security | `npm --prefix server test` | **PASS (5/5, 0 failed)** | `node --test --test-concurrency=1`, `12508ms` |
| Frontend Unit & Integration | `npm --prefix client test` | **PASS (5/5, 0 failed)** | Vitest `v5.1.2` + Testing Library (`jsdom`), `4.61s` |
| Frontend Lint | `npm --prefix client run lint` | **PASS (0 errors, 7 warnings)** | `oxlint` (97 files, 104 rules, 69ms) |
| Frontend Production Build | `npm --prefix client run build` | **PASS** | Vite `v8.4.4`, `dist/` generated in `1.11s` |
| Backend Live Startup & Health | Spawn `server/src/server.js` on `PORT=5055` → `GET /api/v1/health` | **PASS (HTTP 200)** | MongoDB `nirogsetu` connected (`readyState: 1`) |
| Client Dependency Audit | `npm --prefix client audit --omit=dev` | **PASS (0 vulnerabilities)** | Clean production frontend tree |
| Server Dependency Audit (Full + Prod) | `npm --prefix server audit` / `npm --prefix server audit --omit=dev` | **PASS (0 vulnerabilities)** | Resolved by upgrading `mongoose@8.24.15` → `mongoose@9.13.6` (`mongodb@7.9.1`) |

---

## Automated Backend Test Coverage

1. `server/test/auth.test.js` — Patient-only registration, normalized unique email, role escalation rejection (`400`), bcrypt hashing, login, generic `401` on invalid credentials, missing/malformed/expired JWT rejection, logout `sessionVersion` revocation, RBAC, hospital tenant scope, patient ownership, inactive user denial, fail-closed Super Admin `AuditLog` enforcement, and `/health`.
2. `server/test/domain.test.js` — Hospital & department creation (case-insensitive duplicate `409`), doctor & lab provisioning, availability slots, booking + duplicate slot `409` + atomic token numbering (`T-001`, `T-002`), cross-patient appointment denial (`403`), queue PHI minimization, single-active-patient rule (`409`), consultation auto-creating follow-up, prescription access control, lab order cross-tenant denial (`403`) & invalid transition rejection (`409`), spoofed PDF magic-byte rejection (`400`), private PDF upload with `storageKey` hidden from JSON, authorized PDF download (`X-Content-Type-Options: nosniff`), unauthorized download denial (`403`), notifications, and all 5 role dashboards.
3. `server/test/e2e.test.js` — Complete 5-role end-to-end journey: Super Admin → Hospital Admin (cross-hospital `PATCH` denied `403`) → Patient register/profile/book/logout/re-login persistence → Doctor consult/Rx/lab order/complete → Lab status/upload → Patient verified download → cross-role endpoint isolation.
4. `server/test/security.test.js` — Production `env.js` fails closed on missing `MONGO_URI`, short `JWT_SECRET`, and wildcard `CLIENT_ORIGIN=*`; CORS denies unknown origin (`403`); malformed JSON (`400`, no stack trace); invalid ObjectId (`400`); unknown route (`404`); oversized file upload (`413`).

## Automated Frontend Test Coverage

- `client/src/test/integration.test.jsx` — Backend-to-frontend role normalization (`hospital_admin` ↔ `admin`, `super_admin` ↔ `superadmin`), user object normalization, API mapper conversions (appointments, lab orders, reports, patients), doctor slot generator (break window exclusion, booked/blocked detection), and `ProtectedRoute` redirect for unauthenticated users.

---

## Bugs Found & Fixed During QA

1. **Private storage key leak on Mongoose `.create()` response:** `select: false` does not strip fields from newly created in-memory documents. Updated `server/src/models/schemaOptions.js` `removePrivateFields` to delete `fileStorage.storageKey` and `fileStorage.sha256` during JSON/object serialization.
2. **Parallel backend test race on `nirogsetu_test`:** Node's default parallel test runner allowed two files to drop the shared test DB concurrently. Updated `server/package.json` to `node --test --test-concurrency=1`.
3. **Deprecation warning in `express-rate-limit`:** Switched default import to named import `{ rateLimit }`.
4. **Incomplete live wiring on secondary admin/lab/locker screens:** Wired `DoctorManagement` (`POST /doctors`), `StaffManagement` (`POST /admin/staff`), `HospitalAdmins` (`GET/POST /super-admin/admins`), `SystemSettings` (`GET /super-admin/audit-logs`), `DigitalHealthLocker` (real multipart upload + authorized downloads), `ReportHistory` (authorized downloads), `SampleManagement` (error handling + aligned statuses), and `PortalShell` global error/retry banner.

---

## Tests Not Executed / Manual Checks Pending

- **Browser visual & responsive E2E clicks** (desktop/laptop/tablet/mobile viewports) were not executed via an automated browser tool in this environment (no Playwright/Cypress installed in the repo). Use the checklist in [DEMO_AND_SUBMISSION.md](DEMO_AND_SUBMISSION.md) for manual viewport verification and screenshot capture.
- **Socket.IO client live push tests** were not executed from the browser (frontend live mode currently uses REST refresh).
- **Cloud deployment smoke tests** are pending external hosting credentials/setup.

---

## Security Advisory Resolution (Phase 11A)

Previous `npm --prefix server audit` reported 2 critical advisories in `mongodb@6.20.0` via `mongoose@8.24.15` (`GHSA-qmhq-mh7j-xr7c`, `GHSA-77w5-j825-v4qm`, `GHSA-c5cf-gf4q-92vj`).

After confirming zero callback APIs, zero deprecated connection flags, zero schema hooks, and zero multi-document transactions, `mongoose` was upgraded to **`9.13.6`** (`mongodb@7.9.1`) and deprecated `new: true` options were replaced with `returnDocument: 'after'`.

**Post-upgrade verification:**
- `npm --prefix server audit` → **`found 0 vulnerabilities`**
- `npm --prefix server audit --omit=dev` → **`found 0 vulnerabilities`**
- `npm --prefix client audit --omit=dev` → **`found 0 vulnerabilities`**
- `npm --prefix server test` → **`5/5 passed`, 0 Mongoose deprecation warnings**
- `GET /api/v1/health` → **HTTP 200**, MongoDB connected (`readyState: 1`)
