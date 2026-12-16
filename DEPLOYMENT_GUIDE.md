# CIVIC ATLAS — Production Deployment & Operations Guide

> **Policy Note:** Do **not** deploy publicly, commit `.env` secrets or SQLite `.db` files, or provision paid cloud services without explicit project approval.

---

## 1. Deployment Architecture Comparison (Academic / College Project)

| Architecture Option | How It Runs | Auth Cookie & CORS Fit | Persistent DB Storage | Recommended? |
| :--- | :--- | :--- | :--- | :---: |
| **1. Single-Service Single-Origin Hosting** *(FastAPI serves `frontend/dist` + `/api/*`)* | One Python ASGI process (`uvicorn --workers 1`) behind HTTPS proxy (Render Web Service w/ persistent disk, Fly.io w/ volume, Railway w/ volume, or VPS + Caddy/Nginx) | **Best** — First-party `HttpOnly` + `SameSite=Lax` cookies on one origin; zero third-party cookie rejections; zero CORS split | Persistent volume mounted at `/data` (`sqlite:////data/civic_atlas.db`) | **Yes (Recommended)** |
| **2. Docker Container (`Dockerfile` + `compose.yaml`)** | Multi-stage image (`node:24-slim` build -> `python:3.14-slim` runtime) running as non-root `civicatlas` user | **Best** — Single-origin container with reproducible OS/Python deps | Named Docker volume (`civic_atlas_data:/data`) | **Yes (Portable VPS / PaaS)** |
| **3. Split Hosting** *(Vercel/Netlify static UI + separate FastAPI backend)* | Two separate domains (`app.example.com` + `api.example.com`) | **Fragile** — Requires `SameSite=None; Secure`, custom CORS origins, and modern browsers may block third-party session cookies unless subdomained cleanly | Separate backend volume still required | **Not recommended** unless custom apex subdomain is configured |

---

## 2. Production Environment Variables

Configure via platform secret manager or untracked `backend/.env` (never commit):

| Variable | Recommended Production Value | Purpose |
| :--- | :--- | :--- |
| `CIVIC_ATLAS_ENV` | `production` | Enables strict production defaults |
| `CIVIC_ATLAS_SERVE_FRONTEND` | `true` | Serves `frontend/dist` & React Router SPA fallback |
| `CIVIC_ATLAS_FRONTEND_DIST_DIR` | `/app/frontend/dist` *(or `../frontend/dist`)* | Built Vite bundle directory |
| `CIVIC_ATLAS_DATABASE_URL` | `sqlite:////data/civic_atlas.db` | Persistent disk path outside ephemeral `/tmp` or code dir |
| `CIVIC_ATLAS_ENGINE_VERSION` | `member2-v2.0` | Active engine (`member2-v1.0` available for rollback) |
| `CIVIC_ATLAS_COOKIE_SECURE` | `true` | Requires HTTPS (`false` only for plain-HTTP localhost tests) |
| `CIVIC_ATLAS_COOKIE_SAMESITE` | `lax` | Protects cookies on single-origin navigation |
| `CIVIC_ATLAS_CORS_ORIGINS` | `https://civic-atlas.example.gov` | Explicit trusted origin(s); `*` is ignored |
| `CIVIC_ATLAS_SESSION_TTL_MINUTES` | `480` | Server-side session lifetime (8 hours) |
| `CIVIC_ATLAS_LOGIN_MAX_ATTEMPTS` | `5` | Brute-force lockout threshold |
| `CIVIC_ATLAS_LOGIN_WINDOW_SECONDS` | `300` | Lockout window (5 minutes) |
| `CIVIC_ATLAS_MAX_UPLOAD_BYTES` | `10485760` | 10 MB CSV upload ceiling |

---

## 3. Single-Origin Production Commands (Non-Docker)

```bash
# 1. Build frontend production bundle
cd frontend && npm ci && npm run build

# 2. Provision initial Administrator into persistent disk (first boot)
cd ../backend
CIVIC_ATLAS_DATABASE_URL=sqlite:////var/lib/civic_atlas/civic_atlas.db \
  python -m app.cli create-admin \
  --username civic_admin \
  --email admin@municipality.example \
  --full-name "Municipal Administrator"

# 3. Start FastAPI serving both /api/* and frontend/dist/*
CIVIC_ATLAS_ENV=production \
CIVIC_ATLAS_SERVE_FRONTEND=true \
CIVIC_ATLAS_COOKIE_SECURE=true \
CIVIC_ATLAS_CORS_ORIGINS=https://civic-atlas.example.gov \
CIVIC_ATLAS_DATABASE_URL=sqlite:////var/lib/civic_atlas/civic_atlas.db \
  uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 1 --proxy-headers --forwarded-allow-ips="127.0.0.1"
```

*(Note: Keep `--workers 1` for SQLite to avoid multi-process write lock contention across concurrent processes; migrate `CIVIC_ATLAS_DATABASE_URL` to PostgreSQL before scaling workers horizontally. Also configure Nginx/Caddy TLS per [nginx.civic-atlas.conf.example](deploy/nginx.civic-atlas.conf.example) if self-hosting on a VM.)*

---

## 4. Container Deployment (`Dockerfile` & `compose.yaml`)

```bash
# Build & run locally or on a Docker host with persistent SQLite volume
docker compose up --build -d

# Create initial administrator inside persistent /data volume
docker compose exec civic-atlas python -m app.cli create-admin \
  --username civic_admin \
  --email admin@municipality.example \
  --full-name "Municipal Administrator"
```
*(In production HTTPS behind Caddy/Nginx/Traefik/Cloudflare, set `CIVIC_ATLAS_COOKIE_SECURE=true` and `CIVIC_ATLAS_CORS_ORIGINS=https://your-domain`.)*

---

## 5. Security Headers, Health Check & Hot Backups
- **Security Headers (`app/main.py`):** Emits `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Content-Security-Policy` (permitting Vite assets, Google Fonts, and OpenStreetMap tiles), plus `Strict-Transport-Security` when `CIVIC_ATLAS_ENV=production` and `CIVIC_ATLAS_COOKIE_SECURE=true`.
- **Health Endpoint:** `GET /api/health` returns database connectivity, loaded parcel count (`500`), active engine (`member2-v2.0`), and methodology version (`2026.2-tn-demo-v2`).
- **Online SQLite Hot Backups (Never raw `cp` under traffic):**
  ```python
  import sqlite3
  src = sqlite3.connect("/data/civic_atlas.db")
  dst = sqlite3.connect("/backups/civic_atlas_backup.db")
  with dst:
      src.backup(dst)
  assert dst.execute("PRAGMA integrity_check").fetchone()[0] == "ok"
  ```

---

## 6. Storage & Indicative Hosting Cost Assumptions (Estimates)
- **Storage Sizing (Observed Footprint):** Built frontend `dist/` ~`1.3 MB`; `500`-row V2 SQLite database ~`300–500 KB`; Docker runtime image ~`600–900 MB` (Python 3.14 + Pandas/GeoPandas/PyProj binary wheels). A **`1 GB` persistent disk** comfortably holds years of CSV imports, sessions, and `activity_logs` for an academic/small-municipal dataset (`< 50,000` parcels).
- **Zero-Cost vs Low-Cost Hosting Options (Provider pricing fluctuates; verify before provisioning):**
  - **Local / Lab Presentation (`$0/mo`):** Run natively or via Docker Compose on localhost/college LAN server.
  - **Low-Cost Persistent-Volume PaaS (`~$5–$10/mo` estimated):** Fly.io / Railway / Render Web Service with a `1 GB` persistent volume (note: free tiers without persistent disks wipe container filesystems on redeploy/sleep and are unsuitable for live SQLite edits unless backed up externally or backed by managed Postgres).
