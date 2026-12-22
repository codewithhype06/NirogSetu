# NirogSetu — Deployment Guide & Live Status

## Current Live Deployment URLs

| Component | Host | URL | Verified Status (2026-12-22) |
| --- | --- | --- | --- |
| **Frontend (`client/`)** | Vercel | `https://nirog-setu-fawn.vercel.app` | Deployed, **pending reconfiguration** — currently built in Demo/Mock Mode (`VITE_USE_MOCK !== 'false'`), and direct deep links (`/login`, `/patient`) return `404` until `client/vercel.json` is pushed & redeployed. |
| **Backend (`server/`)** | Render | `https://nirogsetu.onrender.com` | Live (`NODE_ENV=production`), **pending CORS & health redaction redeploy** — `CLIENT_ORIGIN` currently rejects `https://nirog-setu-fawn.vercel.app` (`403`). |
| **Health Probe** | Render | `https://nirogsetu.onrender.com/api/v1/health` | HTTP `200`, MongoDB Atlas connected (`readyState: 1`). |
| **Database** | MongoDB Atlas | `nirogsetu` *(credentials kept private)* | Connected; currently contains 0 hospitals, 0 departments, 0 doctors, and 0 lab catalog items. |

> **Honest status note:** Full live frontend-to-backend integration has **not** yet been verified end-to-end because the Vercel and Render dashboard environment variables listed below still need to be applied and redeployed.

---

## Required Manual Dashboard Settings

### 1. Render Dashboard (`nirogsetu.onrender.com` — Backend)

Set or update these environment variables in Render (never commit real secrets):

```env
NODE_ENV=production
PORT=5000
CLIENT_ORIGIN=https://nirog-setu-fawn.vercel.app
MONGO_URI=<your-mongodb-atlas-connection-string>
MONGO_REQUIRED=true
JWT_SECRET=<cryptographically-random-secret-at-least-32-bytes>
JWT_EXPIRES_IN=1d
MAX_UPLOAD_BYTES=5242880
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=300
AUTH_RATE_LIMIT_MAX=30
```

- **Build command:** `npm ci` (or `npm install`) with Root Directory `server` (or `npm ci --prefix server` from repo root).
- **Start command:** `npm start` (`node src/server.js`).
- **Health check path:** `/api/v1/health`.
- The backend **fails closed on startup** in production if `MONGO_URI` is missing, `JWT_SECRET` is weak/placeholder/short (< 32 bytes), or `CLIENT_ORIGIN` contains `*`.
- `server/src/config/env.js` trims whitespace and strips trailing slashes from `CLIENT_ORIGIN` entries.
- `server/src/controllers/healthController.js` omits `database.host` and `database.name` in `production` once redeployed.

### 2. Vercel Dashboard (`nirog-setu-fawn.vercel.app` — Frontend)

Set these environment variables in **Project Settings → Environment Variables** (Production):

```env
VITE_API_BASE_URL=https://nirogsetu.onrender.com/api/v1
VITE_SOCKET_URL=https://nirogsetu.onrender.com
VITE_USE_MOCK=false
```

- **Root Directory:** `client`
- **Build command:** `npm run build`
- **Output directory:** `dist`
- **SPA Rewrite:** [client/vercel.json](../client/vercel.json) rewrites `/(.*)` → `/index.html` so direct loads/refreshes on `/login`, `/register`, `/patient`, `/doctor`, `/lab`, `/admin`, and `/super-admin` return HTTP `200`.
- **Important:** Vite reads `VITE_*` variables only at **build time**. Trigger a **fresh production redeploy** after saving them.

---

## Pre-Deployment Checklist

- [x] `client/vercel.json` added for React Router SPA fallback (needs commit/push + Vercel redeploy).
- [x] `server/src/controllers/healthController.js` hides `database.host` and `database.name` when `NODE_ENV=production` (needs commit/push + Render redeploy).
- [x] `server/src/config/env.js` normalizes trailing slashes on `CLIENT_ORIGIN` (needs commit/push + Render redeploy).
- [x] Local `.env` files excluded by `.gitignore` (verified zero tracked secrets).
- [x] Mongoose `9.13.6` installed (`0` production vulnerabilities reported previously; re-audit as needed).
- [ ] Strong unique `JWT_SECRET` confirmed in Render.
- [ ] `CLIENT_ORIGIN=https://nirog-setu-fawn.vercel.app` saved in Render & redeployed.
- [ ] `VITE_API_BASE_URL`, `VITE_SOCKET_URL`, and `VITE_USE_MOCK=false` saved in Vercel & redeployed.
- [ ] Synthetic hospital/department/doctor/lab/admin/super_admin accounts provisioned securely in Atlas (do **not** bypass `seed.js`'s production guard with weak defaults).
- [ ] Ephemeral file storage limitation acknowledged (`server/private_uploads/` resets on container restart; migrate to private S3/GCS/R2 bucket for durable storage).

## Post-Deployment Verification Steps

1. `GET https://nirogsetu.onrender.com/api/v1/health` returns `200` with `database: { state: "connected", readyState: 1 }` (no `host` or `name`).
2. `OPTIONS https://nirogsetu.onrender.com/api/v1/auth/login` with `Origin: https://nirog-setu-fawn.vercel.app` returns `204`/`200` with `Access-Control-Allow-Origin: https://nirog-setu-fawn.vercel.app`.
3. Direct load of `https://nirog-setu-fawn.vercel.app/login` returns HTTP `200` and displays the **"Live MERN Backend Connected"** badge.
4. Register a synthetic patient, refresh `/patient` (no 404), update profile, book/cancel an appointment, and confirm persistence across logout/login.
5. Verify all 5 role portals, unauthorized redirects, and zero console/CORS errors.
