# NirogSetu — REST API Documentation

**Local Base URL:** `http://localhost:5000/api/v1`  
**Deployed Base URL:** `https://nirogsetu.onrender.com/api/v1`  
**Authentication:** `Authorization: Bearer <accessToken>` (HS256 JWT issued by `/auth/login` or `/auth/register`)  
**Content-Type:** `application/json` (or `multipart/form-data` for file uploads)

> **CORS note:** The deployed Render backend currently rejects `https://nirog-setu-fawn.vercel.app` (`403`) until `CLIENT_ORIGIN=https://nirog-setu-fawn.vercel.app` is set in Render. `server/src/controllers/healthController.js` omits `database.host` and `database.name` in `production` (pending Render redeploy).

**Role Identifiers (Backend):** `patient`, `doctor`, `lab`, `hospital_admin`, `super_admin`  
*(Frontend maps `hospital_admin → admin` and `super_admin → superadmin`.)*

---

## Standard Error Envelope

```json
{
  "success": false,
  "status": "fail",
  "message": "Descriptive safe message",
  "details": ["optional validation details"]
}
```

Common codes: `400` validation/invalid ObjectId/malformed JSON/bad magic bytes, `401` missing/invalid/expired/revoked JWT, `403` role/ownership/tenant/CORS denial, `404` not found, `409` duplicate booking/email/invalid state transition, `413` file > 5 MB, `429` rate limit exceeded.

---

## 1. Health & Authentication

| Method | Route | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Service uptime and MongoDB connection state |
| `POST` | `/auth/register` | Public (rate-limited) | **Patient-only** registration; rejects `role` and unknown fields |
| `POST` | `/auth/login` | Public (rate-limited) | Authenticates user, returns `{ user, accessToken }` |
| `GET` | `/auth/me` | Bearer JWT | Returns current authenticated account |
| `POST` | `/auth/logout` | Bearer JWT | Increments `sessionVersion`, revoking existing tokens |

**Example `POST /auth/register`:**
```json
{ "name": "Asha Test", "email": "asha@example.invalid", "password": "Strong-Password-123!", "phone": "+91 90000 00000" }
```
**`201 Created`:** `{ "success": true, "user": { "id": "...", "name": "Asha Test", "email": "asha@example.invalid", "role": "patient", "status": "active", "hospital": null }, "profile": { ... }, "accessToken": "<jwt>" }`

---

## 2. Hospitals & Departments

| Method | Route | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/hospitals` | Public / Optional JWT | List active hospitals (full list for `super_admin`) |
| `GET` | `/hospitals/:hospitalId` | Public / Optional JWT | Hospital details + active counts |
| `POST` | `/hospitals` | Audited `super_admin` | Onboard new hospital tenant |
| `PATCH` | `/hospitals/:hospitalId` | `super_admin` or own `hospital_admin` | Update hospital details/settings |
| `PATCH` | `/hospitals/:hospitalId/status` | Audited `super_admin` | Change status (`active`, `inactive`, `suspended`) |
| `GET` | `/departments` | Public / Optional JWT | List departments with doctor counts |
| `GET` | `/hospitals/:hospitalId/departments` | Public / Optional JWT | List departments for a specific hospital |
| `POST` | `/departments` | `hospital_admin` | Create department (case-insensitive unique per hospital) |
| `PATCH` | `/departments/:id` | `hospital_admin` | Update department in own hospital |
| `PATCH` | `/departments/:id/status` | `hospital_admin` | Toggle `active` / `inactive` |

---

## 3. Doctors & Availability

| Method | Route | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/doctors` | Public / Optional JWT | Paginated, searchable doctor list |
| `GET` | `/doctors/me` | `doctor` | Authenticated doctor's own profile |
| `GET` | `/doctors/:doctorId` | Public / Optional JWT | Doctor profile by profile ID or user ID |
| `GET` | `/doctors/:doctorId/slots?date=YYYY-MM-DD` | Public / Optional JWT | Server-computed available/booked/blocked slots |
| `POST` | `/doctors` | `hospital_admin` | Provision doctor user account + profile |
| `PATCH` | `/doctors/:doctorId` | Self `doctor` (limited) or `hospital_admin` | Update doctor profile |
| `PUT` | `/doctors/:doctorId/availability` | Self `doctor` or `hospital_admin` | Update working days, hours, breaks, capacity, leaves, blocked slots |
| `PATCH` | `/doctors/:doctorId/status` | `hospital_admin` | Activate/deactivate (deactivation revokes JWT sessions) |

---

## 4. Patients, Family & Digital Health Locker

| Method | Route | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/patients` | `doctor`, `lab`, `hospital_admin`, `super_admin` | Hospital-scoped patient list (`403` for patients) |
| `GET` | `/patients/me` | `patient` | Own profile + embedded family members |
| `PATCH` | `/patients/me` | `patient` | Update own profile |
| `GET` | `/patients/:patientId` | Owner `patient`, same-hospital staff, audited `super_admin` | Retrieve patient profile |
| `PATCH` | `/patients/:patientId` | Owner `patient`, `doctor`, `hospital_admin` | Update patient profile |
| `PATCH` | `/patients/:patientId/status` | `hospital_admin` | Update account status (`active`/`inactive`/`locked`) |
| `GET` | `/patients/:patientId/history` | Owner `patient`, same-hospital `doctor`/`admin`, audited `super_admin` | Appointments, consultations, prescriptions, reports |
| `GET` / `POST` | `/patients/me/family` | `patient` | List/add family members (`POST /patients/family` alias supported) |
| `DELETE` | `/patients/me/family/:memberId` | `patient` | Remove family member |
| `GET` / `POST` | `/patients/me/documents` | `patient` | List/upload private locker documents (multipart `file`, PDF/PNG/JPEG ≤ 5 MB) |
| `GET` | `/patients/documents/:docId/download` | Owner `patient` | Authorized attachment download |

---

## 5. Appointments & Token Queue

| Method | Route | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/appointments` | Authenticated (role-scoped) | Paginated appointments filtered by `status`, `date`, `doctorId` |
| `GET` | `/appointments/:id` | Owner `patient`, assigned `doctor`, same-hospital `admin`, `super_admin` | Appointment detail |
| `POST` | `/appointments` | `patient` or `hospital_admin` | Book slot with duplicate prevention (`409`) & atomic daily token (`T-001`) |
| `PATCH` | `/appointments/:id/status` | Role-checked | State transitions (`pending → confirmed/rejected/cancelled`, `confirmed → completed/cancelled`) |
| `PATCH` | `/appointments/:id/cancel` | Owner `patient`, assigned `doctor`, same-hospital `admin` | Cancel booking |
| `PATCH` | `/appointments/:id/reschedule` | Owner `patient` or same-hospital `admin` | Move active booking to another open slot |
| `GET` | `/queue/my?date=YYYY-MM-DD` | `patient` | Active token, wait estimate, PHI-minimized board |
| `GET` | `/queue/doctor/:doctorId?date=YYYY-MM-DD` | Assigned `doctor`, `hospital_admin`, booked `patient` (PHI-minimized) | Live OPD queue |
| `POST` | `/queue/doctor/:doctorId/call-next` | Assigned `doctor` or `hospital_admin` | Completes active token, calls next waiting token |
| `PATCH` | `/queue/:appointmentId/status` | Assigned `doctor` or `hospital_admin` | Safe queue status update (`in_consultation` enforces single active token) |

---

## 6. Consultations, Prescriptions & Follow-Ups

| Method | Route | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/consultations` | Role-scoped (forbidden for `lab`) | Paginated consultations |
| `GET` | `/consultations/:id` | Owner `patient`, author `doctor`, same-hospital `admin`, `super_admin` | Consultation detail |
| `POST` | `/consultations` | `doctor` | Create consultation (auto-creates `FollowUp` if `followUpDate` set) |
| `PATCH` | `/consultations/:id` | Author `doctor` | Update/amend consultation |
| `GET` | `/prescriptions` | Role-scoped (forbidden for `lab`) | Paginated prescriptions |
| `GET` | `/prescriptions/:id` | Owner `patient`, author `doctor`, same-hospital `admin`, `super_admin` | Prescription detail |
| `POST` | `/prescriptions` | `doctor` | Issue prescription (`1..30` medicines) with audit & notification |
| `PATCH` | `/prescriptions/:id/status` | Author `doctor` | Update status (`active`/`completed`/`cancelled`) |
| `GET` | `/follow-ups` | Role-scoped | Paginated follow-up care plans |
| `POST` | `/follow-ups` | `doctor` | Create care plan |
| `PATCH` | `/follow-ups/:id` | Author `doctor` | Update care plan |
| `PATCH` | `/follow-ups/:id/reminders/:reminderId` | Owner `patient` | Toggle medication reminder taken today |

---

## 7. Laboratory & Private Reports

| Method | Route | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/lab/catalog` | Public / Optional JWT | Hospital lab test catalog |
| `POST` | `/lab/catalog` | `hospital_admin` | Add lab catalog item |
| `GET` | `/lab/requests` | Role-scoped | Paginated lab orders |
| `POST` | `/lab/requests` | `doctor` | Order 1–20 diagnostic tests |
| `PATCH` | `/lab/requests/:id` | Same-hospital `lab` / `hospital_admin` | Advance status (`requested → sample_collected → in_processing → verified → report_uploaded`) |
| `GET` / `POST` | `/lab/staff` | `hospital_admin` | List/provision lab staff accounts |
| `PATCH` | `/lab/staff/:id/status` | `hospital_admin` | Activate/deactivate lab staff |
| `GET` | `/reports` | Role-scoped | Paginated report metadata |
| `GET` | `/reports/:id` | Authorized patient/doctor/lab/admin/audited super_admin | Report metadata + metrics |
| `POST` | `/reports` | `lab` / `hospital_admin` | Upload report metadata + optional private file (PDF/PNG/JPEG ≤ 5 MB) |
| `PATCH` | `/reports/:id/verify` | Same-hospital `lab` / `hospital_admin` | Mark pathologist verified |
| `GET` | `/reports/:id/download` | Authorized patient/doctor/lab/admin/audited super_admin | Stream private report file securely |

---

## 8. Notifications, Dashboards, Admin & Super Admin

| Method | Route | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/notifications` | Bearer JWT | Paginated user notifications + `unreadCount` |
| `PATCH` | `/notifications/:id/read` | Owner | Mark notification read |
| `PATCH` | `/notifications/read-all` | Bearer JWT | Mark all read |
| `GET` | `/dashboard/{patient,doctor,lab,admin}` | Matching role | Role-scoped dashboard summary metrics |
| `GET` | `/dashboard/super-admin` | Audited `super_admin` | Platform-wide summary |
| `GET/POST/PATCH` | `/admin/departments`, `/admin/staff`, `/admin/audit-logs`, `/admin/dashboard` | `hospital_admin` | Hospital Admin convenience endpoints |
| `GET/POST/PATCH` | `/super-admin/hospitals`, `/super-admin/admins`, `/super-admin/settings`, `/super-admin/audit-logs`, `/super-admin/analytics`, `/super-admin/dashboard` | Audited `super_admin` | Explicit audited platform administration |
