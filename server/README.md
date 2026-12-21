# NirogSetu Server

Node.js and Express API for the NirogSetu healthcare management platform. The API is versioned under `/api/v1`; the existing React/Vite application and its mock services remain independent of this backend.

## Architecture

`src/server.js` connects to MongoDB, creates the HTTP and Socket.IO servers, and handles graceful shutdown. `src/app.js` configures Helmet, CORS, body parsing, request logging, API mounting, and centralized 404/error handling. Routes delegate to controllers, controllers use services, and Mongoose models define persisted data. `asyncHandler` forwards asynchronous route errors to the centralized error handler.

Current Phase 2 API routes include health and authentication only. Socket.IO remains initialized for later phases; no business events are defined here.

## Models

| Model | Purpose |
| --- | --- |
| `Hospital` | Tenant identity, contact details, and account status. |
| `User` | Shared account identity, normalized unique email, role, status, optional hospital reference, password hash, and session version. |
| `PatientProfile` | Patient-specific details linked one-to-one to a user; hospital association is optional. |
| `DoctorProfile` | Doctor-specific license, specialty, verification status, department, user, and hospital references. |
| `Department` | Hospital-scoped department with a unique case-insensitive name per hospital. |
| `AuditLog` | Append-oriented actor/action/resource and request metadata for privileged access auditing. |

Schemas use Mongoose validation and timestamps. Password hashes and session versions are excluded from normal queries and stripped during JSON/object serialization. User roles are `patient`, `doctor`, `lab`, `hospital_admin`, and `super_admin`; account statuses are `active`, `inactive`, `pending`, and `locked`.

## Authentication

Public registration is restricted to patient accounts. The API only accepts explicitly allowed registration fields, lowercases and trims email addresses, hashes passwords with bcrypt, creates a patient profile, and returns a short-lived access token. Login uses the same email normalization and returns a generic `401 Invalid email or password` for incorrect credentials or unavailable/inactive accounts. Login and registration responses do not include password hashes.

Access tokens are signed using HS256 and include an issuer, audience, expiry, user subject, and session version. Authenticated requests send `Authorization: Bearer <access-token>`. Middleware verifies the signature and claims, checks the current account status and token version from MongoDB, and rejects invalidated or expired tokens. `POST /api/v1/auth/logout` increments the account session version, invalidating all its outstanding access tokens.

## Authorization and tenant isolation

`src/middleware/authorization.js` exports reusable active-account, role, hospital-scope, patient-ownership, and audited Super Admin middleware. Hospital-scoped requests are bound to the authenticated user's assigned hospital; an explicit mismatch is forbidden. Patient ownership is restricted to patient accounts and checked against the authenticated user or their profile. Super Admin access must use the dedicated audited middleware; generic role checks and hospital-scope checks do not grant it. The audit middleware writes an `AuditLog` before allowing access and fails closed if logging fails.

These are middleware building blocks, not a substitute for resource-specific route policies. Phase 2 currently exposes no hospital, patient-record, staff-management, or other domain routes to which those guards could be attached; those routes must apply the appropriate guards and database tenant filters when introduced.

## API endpoints

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/v1/health` | Public | Service and MongoDB connection status. |
| `POST` | `/api/v1/auth/register` | Public | Create a patient account and profile. |
| `POST` | `/api/v1/auth/login` | Public | Authenticate with email and password. |
| `GET` | `/api/v1/auth/me` | Bearer token | Return the authenticated account. |
| `POST` | `/api/v1/auth/logout` | Bearer token | Invalidate the account's existing access tokens. |

Registration accepts `name`, `email`, and `password`, and optionally `dateOfBirth`, `gender`, `phone`, and `address` (with `line1`, `line2`, `city`, `state`, `postalCode`, and `country`). Unknown fields, including `role`, are rejected. Login accepts only `email` and `password`. Errors use the centralized JSON response format.

### Register a patient

```http
POST /api/v1/auth/register
Content-Type: application/json
```

```json
{
  "name": "Asha Patient",
  "email": "asha@example.com",
  "password": "a-long-unique-password",
  "gender": "prefer_not_to_say"
}
```

Successful response (`201`):

```json
{
  "success": true,
  "user": {
    "id": "665000000000000000000001",
    "name": "Asha Patient",
    "email": "asha@example.com",
    "role": "patient",
    "status": "active",
    "hospital": null
  },
  "profile": {
    "user": "665000000000000000000001",
    "gender": "prefer_not_to_say"
  },
  "accessToken": "<signed-access-token>"
}
```

### Login and authenticated requests

```http
POST /api/v1/auth/login
Content-Type: application/json
```

```json
{
  "email": "asha@example.com",
  "password": "a-long-unique-password"
}
```

Successful login returns `{ "success": true, "user": { ... }, "accessToken": "<signed-access-token>" }`.
Send that token as `Authorization: Bearer <signed-access-token>` to `GET /api/v1/auth/me` and `POST /api/v1/auth/logout`. The current-user response is `{ "success": true, "user": { ... } }`; logout responds `{ "success": true, "message": "Logged out successfully" }` and invalidates all access tokens for that account.

Errors have a consistent envelope, for example a duplicate email returns HTTP `409` with `{ "success": false, "status": "fail", "message": "An account with this email already exists" }`; incorrect login credentials return HTTP `401` with a generic message.

## Environment setup

Copy `server/.env.example` to `server/.env` and set values appropriate for the local environment. Keep real environment files private and never commit them.

| Variable | Required | Description |
| --- | --- | --- |
| `NODE_ENV` | No | `development`, `test`, or `production`; defaults to `development`. |
| `PORT` | No | HTTP port; defaults to `5000`. |
| `CLIENT_ORIGIN` | No | Comma-separated allowed browser origins; defaults to `http://localhost:5173`. |
| `MONGO_URI` | Production | MongoDB connection string. Development defaults to local `nirogsetu`; production has no fallback. |
| `MONGO_REQUIRED` | No | Fail startup if MongoDB is unavailable; production and test always require MongoDB. |
| `TEST_MONGO_URI` | Test | Test database URI; defaults to local `nirogsetu_test`. Tests currently require the database name to be exactly `nirogsetu_test` and refuse to run destructive cleanup against any other database. |
| `JWT_SECRET` | Production | Secret used to sign access tokens. Production requires a unique, non-placeholder value of at least 32 bytes. In development, an unset or placeholder value is replaced by a temporary random key; tokens become invalid after a process restart. |
| `JWT_EXPIRES_IN` | No | `jsonwebtoken` expiry duration; defaults to `7d`. |

Production must set both `MONGO_URI` and a strong, unique `JWT_SECRET` through the deployment environment or secret manager. Do not use a development key in production.

## Run locally

From the repository root:

```sh
cd server
npm install
npm start
```

The API listens on port 5000 by default. Check `http://localhost:5000/api/v1/health`. For development with automatic Node restart, use `npm run dev`.

## Tests

From the repository root:

```sh
cd server
npm test
```

Tests use Node's built-in test runner and `TEST_MONGO_URI`, defaulting to `mongodb://127.0.0.1:27017/nirogsetu_test`. They verify the database name before cleanup and only permit the dedicated `nirogsetu_test` database. Never point `TEST_MONGO_URI` at the local development database or production.

## Security decisions and current limitations

- Registration uses a strict allowlist and assigns `patient` on the server; clients cannot choose privileged roles.
- Passwords use bcrypt hashing; password hash and session version fields are private in normal model output.
- JWT verification pins the algorithm, issuer, and audience; database session-version checks support logout invalidation.
- Duplicate normalized emails are protected by a unique database index as well as a pre-check.
- Active account, role, hospital, and patient ownership authorization is enforced in middleware; domain routes are not yet in scope.
- Super Admin auditing is fail-closed when the audit record cannot be stored.
- Registration creates the user and patient profile in sequence and attempts to delete the user if profile creation fails. This compensating cleanup is not a multi-document transaction and can require operational repair if MongoDB is unavailable during cleanup.
- Login/register rate limiting, email verification, password reset, refresh tokens, account provisioning for non-patient roles, and production key rotation are not implemented in this phase.
- The frontend still uses its existing mock authentication and data contexts; API integration is intentionally deferred.

## Phase boundary

Appointments, availability, token queues, consultations, prescriptions, lab orders/reports, notifications, and Socket.IO business events are not implemented here.

## Recommended next phase

Integrate the existing frontend authentication context with these endpoints, replacing mock sign-in/current-user behavior deliberately while preserving the existing portals and layouts.
