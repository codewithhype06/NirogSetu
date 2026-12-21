# NirogSetu Server

Node.js, Express, MongoDB (Mongoose), and Socket.IO backend API for the NirogSetu healthcare management platform. All endpoints are versioned under `/api/v1`.

## Architecture

- `src/server.js` — connects to MongoDB, boots HTTP + authenticated Socket.IO servers, handles graceful shutdown (`SIGINT` / `SIGTERM`).
- `src/app.js` — attaches `x-request-id`, Helmet headers, strict CORS allowlist, JSON body parsing (2 MB limit), NoSQL operator rejection (`$` / `.` / `__proto__`), Morgan request logging (outside test mode), global rate limiter, `/health`, `/api/v1`, 404, and centralized error handler.
- `src/config/env.js` — validates environment variables; **fails closed in production** if `MONGO_URI` is missing, `JWT_SECRET` is weak/placeholder/short (< 32 bytes), or `CLIENT_ORIGIN` contains `*`.
- `src/middleware/` — `authenticate.js` (HS256 JWT + `sessionVersion` check + `optionalAuthenticate`), `authorization.js` (`requireRoles`, `requireHospitalScope`, `requirePatientOwnership`, `requireAuditedSuperAdmin`), `security.js` (rate limits, NoSQL rejection, request ID), `errorHandler.js` (safe operational error responses including Multer `413` and Cast/Validation/Duplicate `400`/`409`).
- `src/utils/` — `asyncHandler.js`, `validation.js` (ObjectId checks, strict allowlists, bounded pagination, safe sort, regex escaping), `upload.js` (private disk storage outside static dirs, MIME + extension + magic-byte checks, UUID keys, path traversal guards, safe streaming).
- `src/services/` — `authService.js`, `slotService.js`, `appointmentService.js`, `notificationService.js`, `auditService.js`.
- `src/sockets/socketServer.js` — JWT-authenticated Socket.IO connections with user notification rooms (`user:<id>`) and authorized doctor queue rooms (`doctor-queue:<doctorId>`).
- `src/scripts/seed.js` — idempotent synthetic demo seed script (refuses to run in production; never drops databases).

## Mongoose Models & Relationships

| Model | Purpose | Key Indexes / Constraints |
| --- | --- | --- |
| `Hospital` | Tenant entity, code, beds, contact details, settings, status | Unique `slug`, sparse unique `code` |
| `Department` | Hospital-scoped department | Case-insensitive unique `{ hospital, name }` |
| `User` | Identity, normalized unique email, bcrypt hash, role, status, hospital, `sessionVersion` | Unique `email`; `passwordHash`/`sessionVersion` private |
| `PatientProfile` | 1:1 patient metadata, allergies, conditions, embedded `familyMembers` | Unique `user` |
| `DoctorProfile` | 1:1 doctor license, specialty, fee, `availability` schedule, status | Unique `user`; unique `{ hospital, licenseNumber }` |
| `Appointment` | Booking linking hospital, dept, doctor, patient, slotKey, atomic token, status & queueStatus | Partial unique `{ doctor, date, slotKey }` for active bookings; unique `{ doctor, date, tokenSequence }` |
| `TokenCounter` | Atomic daily counter per doctor (`$inc` + upsert) | Unique `{ doctor, date }` |
| `Consultation` | Clinical notes linked to appointment, doctor, patient | Sparse unique `appointment` |
| `Prescription` | Medication list (`1..30` items) with unique `prescriptionCode` | Unique `prescriptionCode` |
| `FollowUp` | Care plans & patient medication reminders | Indexed by `patient`, `doctor`, `hospital` |
| `LabTestCatalog` | Hospital-scoped diagnostic test catalog | Unique `{ hospital, code }` |
| `LabOrder` | Lab test request with status transition history & sampleId | Unique `orderCode` |
| `LabReport` | Diagnostic report metadata, metrics, and private `fileStorage` | Unique `reportCode`; `storageKey`/`sha256` stripped from JSON |
| `HealthDocument` | Patient Digital Health Locker metadata & private `fileStorage` | Indexed by `{ patient, date }` |
| `Notification` | In-app notifications per recipient | Indexed by `{ recipient, read, createdAt }` |
| `AuditLog` | Immutable append-oriented log of sensitive/admin actions | Indexed by `actor`, `hospital`, `resourceType` |
| `PlatformSetting` | Global platform settings singleton | Unique `key` |

## API Endpoints (`/api/v1`)

### Health & Auth
- `GET /health` — Public health & MongoDB state.
- `POST /auth/register` — Public **patient-only** registration (rate-limited).
- `POST /auth/login` — Email/password login returning HS256 JWT (rate-limited).
- `GET /auth/me` — Authenticated current user.
- `POST /auth/logout` — Increments `sessionVersion`, revoking existing tokens.

### Hospitals & Departments
- `GET /hospitals`, `GET /hospitals/:hospitalId` — Active hospital directory (full for Super Admin).
- `POST /hospitals`, `PATCH /hospitals/:hospitalId/status` — Audited Super Admin.
- `PATCH /hospitals/:hospitalId` — Audited Super Admin or own Hospital Admin (limited fields).
- `GET /departments`, `GET /hospitals/:hospitalId/departments` — List departments with active doctor counts.
- `POST /departments`, `PATCH /departments/:id`, `PATCH /departments/:id/status` — Hospital Admin (tenant-scoped).

### Doctors & Availability
- `GET /doctors`, `GET /doctors/:doctorId` — Paginated, searchable doctor directory.
- `GET /doctors/:doctorId/slots?date=YYYY-MM-DD` — Server-computed available slots excluding breaks, blocked slots, unavailable dates, booked slots, and capacity limit.
- `GET /doctors/me` — Authenticated doctor profile.
- `POST /doctors` — Hospital Admin provisions doctor account + profile.
- `PATCH /doctors/:doctorId` — Self (limited) or Hospital Admin.
- `PUT /doctors/:doctorId/availability` — Self doctor or Hospital Admin.
- `PATCH /doctors/:doctorId/status` — Hospital Admin (deactivating revokes sessions).

### Patients, Family & Locker
- `GET /patients` — Hospital-scoped list for doctor/lab/admin (forbidden for patients).
- `GET /patients/me`, `PATCH /patients/me` — Patient's own profile.
- `GET /patients/:patientId`, `PATCH /patients/:patientId`, `GET /patients/:patientId/history` — Owner patient or same-hospital staff.
- `PATCH /patients/:patientId/status` — Hospital Admin.
- `GET/POST /patients/me/family`, `DELETE /patients/me/family/:memberId` — Patient family members.
- `GET/POST /patients/me/documents`, `GET /patients/documents/:docId/download` — Private Digital Health Locker upload & authorized download.

### Appointments & Queue
- `GET /appointments`, `GET /appointments/:id` — Role-scoped listing/detail with pagination & filters.
- `POST /appointments` — Patient or Hospital Admin books with duplicate prevention & atomic token.
- `PATCH /appointments/:id/status`, `PATCH /appointments/:id/cancel`, `PATCH /appointments/:id/reschedule` — Validated state transitions.
- `GET /queue/my` — Patient's active token board (PHI of other patients minimized).
- `GET /queue/doctor/:doctorId?date=YYYY-MM-DD` — Authorized queue view.
- `POST /queue/doctor/:doctorId/call-next` — Doctor/Hospital Admin advances token atomically.
- `PATCH /queue/:appointmentId/status` — Safe queue transitions (`waiting`, `in_consultation`, `completed`, `skipped`, `no_show`, `cancelled`).

### Clinical & Laboratory
- `GET/POST /consultations`, `GET/PATCH /consultations/:id` — Doctor creates/amends consultations (`followUpDate` auto-creates `FollowUp`).
- `GET/POST /prescriptions`, `GET /prescriptions/:id`, `PATCH /prescriptions/:id/status` — Digital prescriptions with audit trail.
- `GET/POST /follow-ups`, `PATCH /follow-ups/:id`, `PATCH /follow-ups/:id/reminders/:reminderId` — Care plans & patient medication reminder toggles.
- `GET/POST /lab/catalog` — Hospital lab test catalog.
- `GET/POST /lab/requests`, `PATCH /lab/requests/:id` — Lab orders & validated workflow transitions (`requested → sample_collected → in_processing → verified → report_uploaded`).
- `GET/POST /lab/staff`, `PATCH /lab/staff/:id/status` — Hospital Admin lab staff provisioning.
- `GET/POST /reports`, `GET /reports/:id`, `PATCH /reports/:id/verify`, `GET /reports/:id/download` — Private multipart upload (PDF/PNG/JPEG, 5 MB max, magic bytes checked) & authorized attachment streaming.

### Notifications, Dashboards & Admin
- `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all`.
- `GET /dashboard/{patient,doctor,lab,admin,super-admin}`.
- `/admin/*` — Convenience aliases for Hospital Admin (`departments`, `staff`, `audit-logs`, `dashboard`).
- `/super-admin/*` — Audited Super Admin routes (`hospitals`, `admins`, `settings`, `analytics`, `audit-logs`, `dashboard`).

## Example Request / Response

```http
POST /api/v1/appointments
Authorization: Bearer <token>
Content-Type: application/json

{
  "doctorId": "<doctorProfileId>",
  "date": "2026-12-25",
  "slotKey": "2026-12-25|10:00",
  "reason": "Routine cardiac checkup"
}
```

Response (`201 Created`):

```json
{
  "success": true,
  "appointment": {
    "_id": "...",
    "tokenNumber": "T-001",
    "date": "2026-12-25",
    "time": "10:00 AM",
    "status": "confirmed",
    "queueStatus": "waiting"
  }
}
```

## Environment Variables (`server/.env.example`)

| Variable | Default | Notes |
| --- | --- | --- |
| `NODE_ENV` | `development` | `development`, `test`, or `production` |
| `PORT` | `5000` | Valid TCP port |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Comma-separated origins (no `*` in prod) |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/nirogsetu` | Required in production |
| `MONGO_REQUIRED` | `false` (`true` in prod/test) | Fail startup if DB unreachable |
| `TEST_MONGO_URI` | `mongodb://127.0.0.1:27017/nirogsetu_test` | Tests strictly require DB name `nirogsetu_test` |
| `JWT_SECRET` | random dev key | Required `>= 32` non-placeholder bytes in prod |
| `JWT_EXPIRES_IN` | `7d` | Token expiry |
| `UPLOAD_DIR` | `server/private_uploads` | Private non-static upload root |
| `MAX_UPLOAD_BYTES` | `5242880` (5 MB) | Max upload file size |
| `RATE_LIMIT_WINDOW_MS` | `900000` (15 min) | Rate limit window |
| `RATE_LIMIT_MAX` | `300` | Global API requests per window |
| `AUTH_RATE_LIMIT_MAX` | `30` | Auth requests per window |
| `DEMO_SEED_PASSWORD` | seed default | Optional override for `npm run seed` |

## Commands

```bash
npm run dev     # Watch mode
npm start       # Standard server start
npm run seed    # Idempotent synthetic demo seed (dev only)
npm test        # node --test --test-concurrency=1 (isolated nirogsetu_test DB)
```
