# NirogSetu — Assessment Demo Guide, Limitations & CodeZero Log

## 1. 5–10 Minute Assessment Demo Script

1. **Introduction (1 min):** Present NirogSetu as a unified paperless MERN healthcare coordination platform spanning 5 role-isolated portals (Patient, Doctor, Lab, Hospital Admin, Super Admin). Note clearly that all records are synthetic demo data.
2. **Architecture & Security (1 min):** Show [ARCHITECTURE.md](ARCHITECTURE.md) — explain `/api/v1` layered backend, HS256 JWT + `sessionVersion` revocation, hospital tenant isolation, patient ownership checks, fail-closed audited Super Admin guards, and private magic-byte-checked file storage.
3. **Patient Journey (2 min):** Log in as `patient@nirogsetu.demo` → show profile/locker → book an appointment (7-step flow) → confirm atomic token (`T-001`+) → view Live Queue Tracking (explain PHI minimization for other tokens).
4. **Doctor Journey (2 min):** Log in as `doctor@nirogsetu.demo` → open Queue → Call Next Patient → record Digital Consultation (with follow-up date) → issue Digital Prescription → order a Lab Test.
5. **Laboratory Journey (1.5 min):** Log in as `lab@nirogsetu.demo` → advance order status (`Sample Collected → Processing`) → upload a synthetic PDF report → confirm it becomes available privately for the patient & doctor.
6. **Admin & Super Admin (1.5 min):** Log in as `admin@nirogsetu.demo` (manage departments/doctors/staff scoped to hospital) → log in as `superadmin@nirogsetu.demo` (manage hospitals, provision admins, inspect immutable **Audit Logs** under System Settings).
7. **Testing Summary & Close (1 min):** Highlight backend integration/E2E/security tests (`5/5 pass`), frontend Vitest tests (`5/5 pass`), clean build (`0` lint errors), and honest known limitations.

---

## 2. Known Limitations (Verified Against Codebase)

### Implemented
- Full REST API (`/api/v1`) with MongoDB persistence across all 17 models.
- Patient-only public registration, bcrypt hashing, JWT auth, `sessionVersion` logout revocation, RBAC, hospital tenant isolation, patient ownership checks, fail-closed Super Admin auditing.
- Live frontend integration (`VITE_USE_MOCK=false`) across all 5 portals with optional standalone demo mock mode (`VITE_USE_MOCK=true`).
- Private disk upload/download with MIME, extension, magic-byte validation, 5 MB limit, and `storageKey` redaction.
- Automated backend tests (auth, domain, E2E, security), frontend Vitest tests, lint, production build, and live `/health` check (`mongoose@9.13.6`, `0` prod vulnerabilities across server & client).

### Partially Implemented
- **Socket.IO real-time updates:** Server is fully implemented with JWT handshake and authorized rooms; live frontend currently refreshes via REST calls (`refreshAll`).
- **Lab staff profile editing:** Provisioning and status toggling work in live mode; full staff profile editing modal is currently mock-mode oriented.

### Planned / Out of Scope
- Email delivery / password reset via SMTP, MFA, cloud object storage (S3/GCS), production observability/APM, CI/CD pipelines, multi-document MongoDB replica-set transactions, and automated browser E2E (Playwright/Cypress).
- Clinical/regulatory certification (HIPAA/DISHA/GDPR) — explicitly **not** claimed.

---

## 3. Screenshot Capture Guide (`docs/screenshots/`)

Automated browser capture was not run in this terminal session. To add genuine screenshots for submission, run both servers locally with `VITE_USE_MOCK=false` and `npm run seed`, then capture PNGs using synthetic accounts only into `docs/screenshots/`:

- `01-login.png` — Login screen (showing Live Backend badge)
- `02-register.png` — Patient registration screen
- `03-patient-dashboard.png` — Patient portal dashboard
- `04-book-appointment.png` — 7-step appointment booking confirmation
- `05-patient-queue.png` — Live queue tracking view
- `06-doctor-dashboard.png` — Doctor dashboard & queue
- `07-doctor-consultation.png` — Digital consultation form
- `08-doctor-prescription.png` — Prescription builder & print preview
- `09-lab-dashboard.png` — Lab dashboard & sample lifecycle
- `10-patient-lab-report.png` — Lab report modal view
- `11-hospital-admin.png` — Hospital Admin dashboard / departments
- `12-super-admin-audit.png` — Super Admin settings & immutable audit log
- `13-mobile-responsive.png` — Mobile viewport (`390×844`) check

*(Never capture real patient data, `.env` values, or raw JWT tokens.)*

---

## 4. Honest AI / CodeZero Usage Documentation

> **Fill-in reminder:** Only genuine activities verified from this repository/session are listed below. Confirm or supplement with any earlier CodeZero session entries from your `.code0/tasks/` history before submission.

| # | Phase | Task Performed | Modules / Files Involved | Verification Performed | Outcome |
| --- | --- | --- | --- | --- | --- |
| 1 | Phase 2 *(confirm exact tool from `.code0/` history)* | Authentication, authorization middleware, core Mongoose models, and auth test suite | `server/src/models/{User,Hospital,Department,DoctorProfile,PatientProfile,AuditLog}.js`, `server/src/middleware/{authenticate,authorization}.js`, `server/test/auth.test.js` | `npm --prefix server test` passed against `nirogsetu_test` | Baseline restored and verified on current branch |
| 2 | Phases 3–5 (Antigravity) | Domain models/APIs, security hardening, private uploads, synthetic seed script, and live frontend integration | `server/src/{models,services,controllers,routes,utils,scripts}/`, `client/src/{api,context,services,utils,pages}/` | `npm --prefix server test`, `npm --prefix client test`, `lint`, `build`, `/api/v1/health` | Full-stack live persistence implemented while keeping mock mode |
| 3 | Phases 8–10 (Antigravity) | Audit & completion of remaining live UI integrations, E2E test suite, dependency audit, and assessment docs | `DoctorManagement.jsx`, `StaffManagement.jsx`, `HospitalAdmins.jsx`, `DigitalHealthLocker.jsx`, `ReportHistory.jsx`, `SystemSettings.jsx`, `server/test/e2e.test.js`, `docs/*.md` | `server` 5/5 tests pass, `client` 5/5 tests pass, 0 lint errors, build success | Submission-ready documentation & verified codebase |
