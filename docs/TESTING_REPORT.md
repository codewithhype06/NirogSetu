# NirogSetu — Testing & Security Verification Report

**Last Verified:** 2026-12-22  
**Environment:** Windows, Node.js `v24.13.0`, npm, MongoDB local (`nirogsetu_test`) + live Render/Vercel/Atlas deployment checks.  
**Data Policy:** Synthetic test fixtures only. Production and `nirogsetu` dev databases were never dropped or wiped.

---

## 1. Automated Local Verification (2026-12-22)

| Category | Command | Result | Details |
| --- | --- | --- | --- |
| **Backend Auth, Domain, E2E & Security** | `npm --prefix server test` | **PASS (`6/6`, `0` failed)** | `node --test --test-concurrency=1`, `14147ms`, isolated `nirogsetu_test` DB. *(Sandbox blocks loopback `127.0.0.1:27017`; run outside sandbox.)* |
| **Idempotent Production Seed** | `node server/src/scripts/seedProduction.js` (twice on `nirogsetu_test`) | **PASS** | Guards rejected missing `ALLOW_PROD_SEED=true` and weak passwords (`exit=1`). Run 1 created `2` hospitals, `4` depts, `8` catalog items, `7` users, `3` profiles; Run 2 created `0/0/0/0/0` (`7` reused). |
| **Frontend Unit & Integration** | `npm --prefix client test` | **PASS (`5/5`, `0` failed)** | Vitest `v5.1.2` + Testing Library (`jsdom`), `4.89s`. |
| **Frontend Lint** | `npm --prefix client run lint` | **PASS (`0` errors, `7` warnings)** | `oxlint` (97 files, 104 rules, `118ms`). Warnings: `react(only-export-components)` (2) and `react(set-state-in-effect)` (5). |
| **Frontend Production Build** | `npm --prefix client run build` | **PASS** | Vite `v8.4.4`, 3,382 modules, `1.13s`. Output: `dist/index.html` (`0.80 kB`), `index-*.css` (`40.55 kB`), `index-*.js` (`1,268.08 kB` / `356.53 kB` gzip; chunk > 500 kB warning). |

### Backend Test Suites Breakdown (`server/test/`)
1. `test/auth.test.js` — **PASS** (`2313ms`): patient-only registration, duplicate email, role escalation rejection (`400`), bcrypt hashing, login, invalid credentials (`401`), missing/malformed/expired JWT, logout `sessionVersion` revocation, RBAC, hospital tenant scope, patient ownership, inactive user denial, fail-closed Super Admin `AuditLog`.
2. `test/domain.test.js` — **PASS** (`3071ms`): hospital & department CRUD, doctor/lab provisioning, availability slots, booking + duplicate slot `409` + atomic tokens, cross-patient denial (`403`), queue PHI minimization, single-active-patient rule, consultation auto-follow-up, prescription ACL, lab order transitions, spoofed PDF magic-byte rejection (`400`), private upload with `storageKey` hidden, authorized download (`nosniff`), notifications, all 5 dashboards.
3. `test/e2e.test.js` — **PASS** (`3769ms`): full 5-role journey (Super Admin → Hospital Admin → Patient → Doctor → Lab → Patient verified download) + cross-role isolation.
4. `test/security.test.js` — **PASS** (`1697ms` + `183ms`): fail-closed prod env checks (missing `MONGO_URI`, weak/short `JWT_SECRET`, wildcard `CLIENT_ORIGIN=*`), CORS rejection (`403`), malformed JSON (`400`), invalid ObjectId (`400`), oversized upload (`413`).

### Frontend Test Suite (`client/src/test/integration.test.jsx`)
- **PASS (`5/5`, `153ms`):** Role normalization (`hospital_admin` ↔ `admin`, `super_admin` ↔ `superadmin`), user object normalization, API mappers, doctor slot generator, and `ProtectedRoute` redirect for unauthenticated users.

*(Earlier dependency audit documented `0` prod vulnerabilities after upgrading `mongoose` to `9.13.6` / `mongodb@7.9.1`. Networked `npm audit` was not re-run in this offline check.)*

---

## 2. Live Deployment Verification (2026-12-22)

| Check | Target | Result |
| --- | --- | --- |
| Backend health & Atlas DB | `GET https://nirogsetu.onrender.com/api/v1/health` | **PASS** — HTTP `200`, `database.state: "connected"` (`readyState: 1`). *Low-severity note:* live build still exposes `database.host` and `database.name` until local fix is redeployed. |
| Security headers | Render responses | **PASS** — Helmet CSP, HSTS, `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `RateLimit: 300/900s`, `X-Request-Id`. |
| Live auth/RBAC/input hardening | Render `/api/v1/*` | **PASS** — Unauthenticated & tampered/malformed/revoked JWTs return `401`; wrong login returns `401`; role escalation (`role: "super_admin"`) returns `400`; NoSQL `$ne` returns `400`; malformed JSON returns `400`; invalid ObjectId returns `400`; unknown route returns `404`; patient JWT receives `403` on doctor/lab/admin/super-admin endpoints. |
| Live MongoDB user persistence | Render `/auth/register` → `/auth/logout` → `/auth/login` | **PASS** — Synthetic QA user `qa-verify-20261222-02d90f@example.invalid` persisted in Atlas; logout revoked old JWT (`401`); re-login succeeded. |
| Live CORS for Vercel origin | `OPTIONS /api/v1/auth/login` | **FAIL** — `Origin: https://nirog-setu-fawn.vercel.app` returns `403` (`CLIENT_ORIGIN` needs update on Render). |
| Production catalog/demo data | `GET /api/v1/{hospitals,doctors,departments,lab/catalog}` | **EMPTY (`[]`)** — Live multi-role booking/consult/lab workflows cannot yet run against Atlas. |
| Frontend live mode | `https://nirog-setu-fawn.vercel.app/` | **FAIL** — Built in **Mock/Demo Mode** (`VITE_USE_MOCK !== 'false'`); `0` requests made to Render. |
| Frontend deep links | Direct `/login` and `/patient` | **FAIL** — HTTP **`404 NOT_FOUND`** on Vercel until `client/vercel.json` is pushed and redeployed. |
| Responsive layout (`5` viewports) | `1920×1080`, `1366×768`, `768×1024`, `390×844`, `360×800` | **PASS** — No horizontal overflow on Login or Patient Dashboard; mobile sidebar drawer opens/closes cleanly at `390×844`. |

---

## 3. Fixes Applied in This Repository

1. **Added [client/vercel.json](../client/vercel.json)** — Catch-all SPA rewrite to `/index.html` to eliminate Vercel `404` responses on React Router deep links and refreshes (needs commit/push + Vercel redeploy).
2. **Updated [server/src/controllers/healthController.js](../server/src/controllers/healthController.js)** — Redacts `database.host` and `database.name` from `/health` and `/api/v1/health` when `NODE_ENV=production` (needs commit/push + Render redeploy).
3. **Updated [server/src/config/env.js](../server/src/config/env.js)** — Strips trailing slashes from `CLIENT_ORIGIN` entries so accidental trailing slashes do not break CORS matching.
4. **Previously fixed (commit `5071abf`):** Private `storageKey`/`sha256` removal on Mongoose `.create()` responses, sequential test runner (`--test-concurrency=1`), named `rateLimit` import, live wiring for secondary admin/lab/locker modals, and `mongoose@9.13.6` upgrade.

---

## 4. Pending After Dashboard Configuration & Redeploy

- Re-verify live `/api/v1/health` hides DB host/name and CORS allows `https://nirog-setu-fawn.vercel.app`.
- Re-verify direct `/login`, `/register`, `/patient` load HTTP `200` and show **"Live MERN Backend Connected"**.
- Provision synthetic demo hospital/departments/doctors/lab/admin/super_admin accounts in Atlas and run the complete 5-role live E2E workflow in the browser.
- Capture final live-mode screenshots into `docs/screenshots/`.
