# NirogSetu — Deployment Strategy & Checklist

This guide prepares NirogSetu for cloud deployment. **No live cloud deployment has been executed yet** because hosting accounts/credentials are not configured in this local environment.

## Recommended Stack (Verify Current Pricing/Tiers Before Choosing)

| Component | Recommended Options | Notes |
| --- | --- | --- |
| **Frontend (`client/`)** | Vercel or Netlify | Static Vite SPA (`dist/`); configure SPA rewrite (`/* → /index.html`). |
| **Backend (`server/`)** | Render, Railway, or Fly.io | Node.js >= 20 long-running service for Express + Socket.IO. |
| **Database** | MongoDB Atlas | Upgraded to `mongoose@9.13.6` (`mongodb@7.9.1`, 0 vulnerabilities). |
| **Private File Storage** | S3 / GCS / Cloudflare R2 (private bucket) | Recommended for production because ephemeral container disks lose `server/private_uploads/` on restart. Serve strictly through authenticated backend streaming or short-lived presigned URLs. |

---

## Production Environment Variables

### Backend (`server/`)
```env
NODE_ENV=production
PORT=5000
CLIENT_ORIGIN=https://your-frontend-domain.example
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>/nirogsetu_prod
MONGO_REQUIRED=true
JWT_SECRET=<cryptographically-random-secret-at-least-32-bytes>
JWT_EXPIRES_IN=1d
MAX_UPLOAD_BYTES=5242880
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=300
AUTH_RATE_LIMIT_MAX=30
```
*(Backend **fails closed on startup** if `MONGO_URI` is missing, `JWT_SECRET` is weak/placeholder/short, or `CLIENT_ORIGIN` contains `*`.)*

### Frontend (`client/`)
```env
VITE_API_BASE_URL=https://your-api-domain.example/api/v1
VITE_SOCKET_URL=https://your-api-domain.example
VITE_USE_MOCK=false
```

---

## Build & Start Commands

- **Backend:**
  - Install: `npm ci --prefix server` (or `cd server && npm install`)
  - Start: `npm --prefix server start` (`node src/server.js`)
  - Health probe path: `/api/v1/health`
- **Frontend:**
  - Install: `cd client && npm install`
  - Build: `npm run build` (outputs `dist/`)

---

## Pre-Deployment Checklist

- [ ] Strong unique `JWT_SECRET` generated (`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`).
- [ ] `CLIENT_ORIGIN` set to the exact HTTPS frontend domain (no trailing slash, no `*`).
- [ ] `VITE_USE_MOCK=false` set in frontend build environment.
- [ ] Local `.env` files remain uncommitted (`.gitignore` verified).
- [ ] No synthetic demo seed (`npm run seed`) run against production (`seed.js` refuses `NODE_ENV=production`).
- [ ] Private file storage strategy chosen (do not make lab report bucket public).
- [x] Mongoose upgraded to `9.13.6` (`mongodb@7.9.1`, `0` vulnerabilities in `npm audit`).

## Post-Deployment Verification

1. `GET https://<api>/api/v1/health` returns `200` with `database.state: "connected"`.
2. Open `https://<frontend>/login`, confirm green **"Live MERN Backend Connected"** badge.
3. Register a synthetic patient, verify reload persistence, book/cancel an appointment, and confirm unauthorized role routes redirect safely.
4. Confirm browser console and server logs contain no critical errors or leaked secrets.
