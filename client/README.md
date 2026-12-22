# NirogSetu Client

React 19 + Vite + Tailwind CSS v4 frontend for **NirogSetu — Unified Paperless Healthcare Management Platform**. It provides five role-isolated portals: **Patient**, **Doctor**, **Laboratory**, **Hospital Admin**, and **Super Admin**.

## Operating Modes

Configured at build time via `client/.env` (or hosting environment variables):

- **Live Backend Mode (`VITE_USE_MOCK=false`):** Persists all workflows to the Node.js + Express + MongoDB API (`/api/v1`) via `src/api/axiosClient.js`.
- **Frontend Demo Mode (`VITE_USE_MOCK=true`, default when unset):** Standalone in-memory walkthrough using synthetic mock data (`src/mocks/mockDb.js`).

> **Important:** Vite embeds `VITE_*` variables at build time. Always set `VITE_USE_MOCK=false` and `VITE_API_BASE_URL` before running a production build intended to use the live backend, and redeploy after changing them.

## Environment Variables (`client/.env.example`)

| Variable | Local Default | Production Value |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `http://localhost:5000/api/v1` | `https://nirogsetu.onrender.com/api/v1` |
| `VITE_SOCKET_URL` | `http://localhost:5000` | `https://nirogsetu.onrender.com` |
| `VITE_USE_MOCK` | `true` | `false` |

## Vercel SPA Routing

[vercel.json](vercel.json) configures a catch-all rewrite to `/index.html` so direct navigation and browser refreshes on React Router paths (`/login`, `/register`, `/patient`, `/doctor`, `/lab`, `/admin`, `/super-admin`) work without returning HTTP `404`.

## Commands

```bash
npm install     # Install dependencies
npm run dev     # Start Vite dev server (http://localhost:5173)
npm test        # Vitest + React Testing Library
npm run lint    # oxlint
npm run build   # Production build into dist/
npm run preview # Preview production build locally
```

## Notes

- Uses synthetic demo data only; not clinically certified or regulatory-compliant.
- See root [README.md](../README.md) and [docs/DEPLOYMENT.md](../docs/DEPLOYMENT.md) for full setup and deployment status.
