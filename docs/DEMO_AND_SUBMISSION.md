# NirogSetu — Assessment Demo Guide, Code0 Log & Submission Checklist

## 1. 5–10 Minute Demo Walkthrough

1. **Introduction (1 min):** Present NirogSetu as a unified paperless MERN healthcare coordination platform spanning 5 role-isolated portals (Patient, Doctor, Lab, Hospital Admin, Super Admin). State clearly that all records are synthetic demo data and the app is not clinically certified.
2. **Architecture & Security (1 min):** Walk through [ARCHITECTURE.md](ARCHITECTURE.md) — `/api/v1` layered backend (`routes → controllers → services → models`), HS256 JWT + `sessionVersion` revocation, RBAC, hospital tenant isolation, patient ownership checks, fail-closed audited Super Admin guards, NoSQL operator rejection, and magic-byte-checked private file storage.
3. **Patient Journey (2 min):** Log in as `patient@nirogsetu.demo` → show profile & Digital Health Locker → complete the 7-step appointment booking flow → confirm atomic token (`T-001`+) → show Live Queue Tracking (explain PHI minimization for other patients' tokens).
4. **Doctor Journey (2 min):** Log in as `doctor@nirogsetu.demo` → open Queue → Call Next Patient → record Digital Consultation (with `followUpDate` auto-creating a follow-up) → issue Digital Prescription → order a Lab Test.
5. **Laboratory Journey (1.5 min):** Log in as `lab@nirogsetu.demo` → advance order status (`Sample Collected → In Processing`) → upload a synthetic PDF report → switch back to Patient and download the verified report privately (`GET /api/v1/reports/:id/download`).
6. **Hospital Admin & Super Admin (1.5 min):** Log in as `admin@nirogsetu.demo` (tenant-scoped departments, doctors, staff, analytics) → log in as `superadmin@nirogsetu.demo` (hospital onboarding, hospital admin provisioning, platform settings, immutable **Audit Logs**).
7. **Verification & Honest Limitations (1 min):** Summarize automated backend (`5/5` pass), frontend (`5/5` pass), lint (`0` errors, `7` warnings), production build (`PASS`), and known limitations below.

> **Demo readiness note:** If presenting against the live URLs (`https://nirog-setu-fawn.vercel.app`), ensure Vercel (`VITE_USE_MOCK=false`, `VITE_API_BASE_URL`, `VITE_SOCKET_URL`, `client/vercel.json`) and Render (`CLIENT_ORIGIN`) are updated and redeployed first, or clearly label a local live demo vs hosted demo mode.

---

## 2. Code0 / AI-Assisted Development Log (Verified From Repository History)

Only genuine activities evidenced by `.code0/tasks/`, `git log`, and executed QA in this workspace are listed below. Confirm or supplement with any external local logs in `~/.code0/plans/` if needed.

| # | Reference / Activity | What Code0 / AI Assisted With | What Was Independently Inspected or Tested | Final Result |
| --- | --- | --- | --- | --- |
| 1 | **Phase 2 — Auth & Core Models** (Code0 Plan `6b28e0cf9fdaa47ee653c43e`, commits `b0af17f`, `aa9d3fa`) | Implemented core Mongoose models (`User`, `Hospital`, `Department`, `DoctorProfile`, `PatientProfile`, `AuditLog`), hardened `env.js`, JWT + `sessionVersion` auth services/routes, RBAC/tenant authorization middleware, isolated auth tests, and backend docs. | Verified against `server/test/auth.test.js` (`node --test --test-concurrency=1` on `nirogsetu_test`) covering registration, role-escalation denial, logout revocation, RBAC, tenant isolation, and fail-closed Super Admin auditing. | **PASS** — Auth baseline implemented and verified (`2313ms`). |
| 2 | **Phases 3–7 — Domain APIs, Live Frontend & Security** (Code0 Plan `6b296af818b0984e771541b6`, commit `5071abf`) | Built healthcare workflow models (17 total), tenant-scoped hospital/department/doctor/appointment/queue/consultation/prescription/follow-up/lab/report/notification APIs, private upload/download helpers, authenticated Socket.IO server, and live frontend mode (`VITE_USE_MOCK=false`). | Inspected `server/src/models/`, `routes/index.js`, `sockets/socketServer.js`, `axiosClient.js`, and executed `server/test/domain.test.js`, `server/test/security.test.js`, and `client/src/test/integration.test.jsx`. | **PASS** — Domain, security, and frontend integration tests pass (`5/5` server, `5/5` client). |
| 3 | **Phases 8–11 — Audit, E2E Suite & Dependency Upgrade** (commit `5071abf`, prior `docs/TESTING_REPORT.md`) | Completed live wiring on secondary screens (`DoctorManagement`, `StaffManagement`, `HospitalAdmins`, `SystemSettings`, `DigitalHealthLocker`, `ReportHistory`, `SampleManagement`), added `server/test/e2e.test.js`, upgraded `mongoose` to `9.13.6`, and drafted docs. | Executed `npm --prefix server test` (`e2e.test.js` `3769ms`), `npm --prefix client run lint` (`0` errors, `7` warnings), and `npm --prefix client run build` (`8.21s`). | **PASS** — Full automated test suite, lint, and production build green. |
| 4 | **Final Live Deployment & Submission Readiness Audit** (2026-12-22) | Audited deployed Vercel/Render/Atlas URLs, added [client/vercel.json](../client/vercel.json) SPA rewrite, redacted `database.host`/`name` in production in [healthController.js](../server/src/controllers/healthController.js), normalized trailing slashes in `CLIENT_ORIGIN`, and updated `README.md`, `client/README.md`, `client/.env.example`, and `docs/*.md`. | Verified live `GET /api/v1/health`, CORS preflight (`403`), auth/RBAC/NoSQL guards, synthetic patient persistence across logout/login, browser checks across 5 viewports, `git ls-files`/`git grep` secret scan (`0` hits), and local re-run of `server test` (`5/5`), `client test` (`5/5`), `lint`, and `build`. | **PARTIAL (Config Pending)** — Repo docs & fixes ready; Vercel/Render dashboard env vars & production demo data still required before live full-stack demo. |

---

## 3. Honest Project Limitations

### Implemented & Verified
- Layered REST API (`/api/v1`) across 17 mounted prefixes / 17 Mongoose models with MongoDB persistence.
- Patient-only public registration, bcrypt hashing, HS256 JWT + `sessionVersion` revocation, RBAC, hospital tenant isolation, patient ownership checks, fail-closed audited Super Admin actions, NoSQL operator rejection, Helmet headers, and rate limiting.
- Live backend mode (`VITE_USE_MOCK=false`) and standalone mock mode (`VITE_USE_MOCK=true`) across all 5 portals.
- Private non-static upload/download with MIME, extension, magic-byte validation, 5 MB cap, and `storageKey`/`sha256` redaction.
- Responsive layouts verified across `1920×1080`, `1366×768`, `768×1024`, `390×844`, and `360×800`.

### Partially Implemented / Deployment Gaps
- **Live cloud wiring pending manual dashboard updates:** Hosted Vercel frontend currently runs Mock Mode and returns `404` on deep links; Render `CLIENT_ORIGIN` rejects the Vercel origin (`403`); production Atlas has 0 hospitals/doctors/departments/lab catalog items.
- **Socket.IO live push:** Server-side Socket.IO auth and room checks are implemented; frontend live mode currently refreshes via REST calls (`refreshAll`).
- **Secondary modals & lint/bundle notices:** Full lab staff profile editing modal is mock-mode oriented; `oxlint` shows 7 warnings (0 errors); Vite notes main JS chunk > 500 kB (`356.51 kB` gzip).

### Planned / Out of Scope
- SMTP password reset email delivery, MFA, encrypted cloud object storage (S3/GCS/R2), APM/observability, CI/CD pipeline, multi-document MongoDB replica-set transactions, and automated Playwright/Cypress browser E2E suite.
- Clinical or regulatory certification (HIPAA / DISHA / GDPR) — explicitly **not** claimed.

---

## 4. Screenshots Checklist (`docs/screenshots/`)

Capture genuine PNG screenshots using **synthetic data only** after enabling live mode (`VITE_USE_MOCK=false`) on localhost or the redeployed live URLs:

- [ ] `01-login.png` — Login screen (showing **"Live MERN Backend Connected"** badge)
- [ ] `02-register.png` — Patient registration screen
- [ ] `03-patient-dashboard.png` — Patient portal dashboard
- [ ] `04-book-appointment.png` — 7-step appointment booking confirmation with atomic token
- [ ] `05-patient-queue.png` — Live queue tracking view (PHI-minimized)
- [ ] `06-doctor-dashboard.png` — Doctor dashboard & queue
- [ ] `07-doctor-consultation.png` — Digital consultation form
- [ ] `08-doctor-prescription.png` — Prescription builder & print preview
- [ ] `09-lab-dashboard.png` — Lab dashboard & sample lifecycle
- [ ] `10-patient-lab-report.png` — Lab report view & authorized download
- [ ] `11-hospital-admin.png` — Hospital Admin dashboard / departments
- [ ] `12-super-admin-audit.png` — Super Admin settings & immutable audit log
- [ ] `13-mobile-responsive.png` — Mobile viewport (`390×844`) with drawer/layout

*(Never capture real patient data, `.env` values, passwords, or raw JWT tokens.)*

---

## 5. Assessment Submission Checklist

- [x] Root `README.md`, `client/README.md`, `server/README.md`, and `docs/*.md` audited & updated truthfully.
- [x] Synthetic data & non-clinical disclaimer clearly stated.
- [x] No `.env` files, JWT secrets, MongoDB URIs, or private uploads tracked in Git.
- [x] `server` tests (`5/5`), `client` tests (`5/5`), `lint` (`0` errors), and `build` (`PASS`) verified locally.
- [x] `client/vercel.json`, `healthController.js` prod redaction, and `CLIENT_ORIGIN` trailing-slash normalization ready locally.
- [ ] Commit & push latest changes to GitHub (ensure deployment branch has Phases 3–11 + these fixes).
- [ ] Configure Render `CLIENT_ORIGIN=https://nirog-setu-fawn.vercel.app` & redeploy.
- [ ] Configure Vercel `VITE_API_BASE_URL`, `VITE_SOCKET_URL`, `VITE_USE_MOCK=false` & redeploy.
- [ ] Populate synthetic production demo records in Atlas (strong unique passwords).
- [ ] Re-test live 5-role workflow, capture live screenshots into `docs/screenshots/`, and remove optional QA test user `qa-verify-20261222-02d90f@example.invalid`.
