# NirogSetu — System Architecture

This document accurately reflects the implemented NirogSetu MERN Healthcare Management System.

## High-Level Component Architecture

```mermaid
flowchart TB
  subgraph Client["React 19 + Vite + Tailwind CSS (client/)"]
    UI["5 Role Portals: Patient / Doctor / Lab / Hospital Admin / Super Admin"]
    PR["ProtectedRoute + Role Redirects"]
    AC["AuthContext (session check via GET /auth/me)"]
    ADC["AppDataContext (REST hydration + mutations)"]
    AX["axiosClient (Bearer token + 401 handler + authorized Blob downloads)"]
    MAP["apiMappers.js + utils/roles.js"]
  end

  subgraph Server["Node.js + Express 4 + Socket.IO (server/)"]
    SEC["Security Layer: requestId, Helmet, strict CORS, JSON 2MB limit, NoSQL operator rejection, Rate Limiter"]
    AUTH["authenticate / optionalAuthenticate (HS256 JWT + sessionVersion DB check)"]
    AUTHZ["authorization.js (requireRoles, requireHospitalScope, requirePatientOwnership, requireAuditedSuperAdmin)"]
    ROUTES["/api/v1 Routes (17 mounted prefixes across 15 route modules)"]
    CTRL["Controllers + Domain Services (slotService, appointmentService, auditService, notificationService)"]
    SIO["Socket.IO Server (JWT handshake, user:<id> & authorized doctor-queue:<id> rooms)"]
    UPLOAD["upload.js (Multer memory, MIME/ext/magic bytes, 5MB limit, UUID keys)"]
    ERR["Centralized errorHandler (safe JSON, no prod stack traces)"]
  end

  subgraph Storage["Data & Private File Persistence"]
    MONGO[("MongoDB via Mongoose 9 (17 models, strict schemas, tenant & unique indexes)")]
    PRIV["Private Disk Storage: server/private_uploads/ (non-static, gitignored)"]
    AUDIT[("Immutable AuditLog Collection")]
  end

  UI --> PR --> AC
  UI --> ADC --> MAP --> AX
  AX -->|"HTTPS JSON / Multipart + Bearer JWT"| SEC
  SEC --> AUTH --> AUTHZ --> ROUTES --> CTRL
  CTRL --> MONGO
  CTRL --> AUDIT
  CTRL --> UPLOAD --> PRIV
  CTRL --> SIO
  CTRL -.-> ERR
  AUTHZ -.->|"Fail-closed Super Admin logging"| AUDIT
```

## Authentication & Session Revocation Flow

```mermaid
sequenceDiagram
  participant U as Browser (React)
  participant C as AuthContext / axiosClient
  participant S as Express (/api/v1/auth)
  participant DB as MongoDB (User)

  U->>C: Submit email + password
  C->>S: POST /api/v1/auth/login (rate-limited)
  S->>DB: Find User by normalized email (+passwordHash +sessionVersion)
  S->>S: bcrypt.compare(password, passwordHash)
  S-->>C: 200 { user, accessToken (HS256, iss, aud, sub, sv) }
  C->>C: Store accessToken in memory + sessionStorage
  U->>C: Authenticated API request
  C->>S: Authorization: Bearer <token>
  S->>S: Verify HS256 signature, issuer, audience, expiry
  S->>DB: Check user.status === 'active' AND user.sessionVersion === claims.sv
  S-->>C: 200 Authorized Response
  U->>C: Logout
  C->>S: POST /api/v1/auth/logout
  S->>DB: $inc sessionVersion (+1)
  S-->>C: 200 Logged out (old JWT immediately invalid)
```

## Lab Report Upload & Private Download Flow

```mermaid
flowchart LR
  LAB["Lab Staff (JWT, role: lab)"] -->|"POST /api/v1/reports (multipart/form-data)"| CHECK["Multer (5MB max) + MIME + Ext + Magic Bytes (%PDF / PNG / JPEG)"]
  CHECK --> SAVE["Write UUID file to server/private_uploads/ (mode 0600)"]
  SAVE --> META["Save LabReport metadata (storageKey & sha256 stripped from JSON)"]
  META --> NOTIF["Notify Patient & Doctor + Record AuditLog"]
  USER["Patient / Doctor / Lab / Admin"] -->|"GET /api/v1/reports/:id/download (Bearer JWT)"| GUARD["Verify Role + Hospital Tenant / Ownership"]
  GUARD --> STREAM["Stream with Content-Disposition: attachment & X-Content-Type-Options: nosniff"]
```

## Note on Socket.IO Integration
The backend Socket.IO server (`server/src/sockets/socketServer.js`) is implemented with JWT handshake authentication and room authorization. The live React frontend currently synchronizes state over REST (`AppDataContext.refreshAll`); direct `socket.io-client` wiring is documented as a future enhancement.
