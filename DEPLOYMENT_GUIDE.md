# CIVIC ATLAS — Production Deployment & Operations Guide

---

## 1. Environment Configuration
1. Copy `backend/.env.example` to a non-tracked `backend/.env` or inject environment variables directly via your process manager / systemd / container runtime:
   - `CIVIC_ATLAS_ENV=production`
   - `CIVIC_ATLAS_COOKIE_SECURE=true` (requires HTTPS termination)
   - `CIVIC_ATLAS_COOKIE_SAMESITE=lax` (use `strict` if strictly single-domain; never `none` without TLS)
   - `CIVIC_ATLAS_CORS_ORIGINS=https://civic-atlas.example.gov` (explicit origin list; wildcards `*` are automatically rejected)
   - `CIVIC_ATLAS_DATABASE_URL=sqlite:////var/lib/civic_atlas/civic_atlas.db` (outside codebase / git working tree)
   - `CIVIC_ATLAS_MAX_UPLOAD_BYTES=10485760`
2. Provision the initial Administrator account before exposing the service:
   ```bash
   python -m app.cli create-admin --username admin --email admin@example.gov --full-name "Municipal Administrator"
   ```

---

## 2. Production Build & Startup Commands
**Frontend (`frontend/dist/`):**
```bash
cd frontend
npm ci
npm run build
```
Serve the static `frontend/dist/` assets via Nginx / Caddy and proxy `/api/*` to the FastAPI backend on the same origin so `HttpOnly` + `SameSite=Lax` cookies stay strictly first-party.

**Backend (FastAPI + Uvicorn):**
```bash
cd backend
uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 1 --proxy-headers --forwarded-allow-ips="127.0.0.1"
```
*(Keep `--workers 1` when using SQLite to avoid write lock contention across concurrent processes; migrate to PostgreSQL before scaling workers horizontally.)*

---

## 3. Recommended Reverse Proxy (HTTPS Nginx Pattern)
- Terminate TLS 1.2+ at Nginx (`Strict-Transport-Security`, HTTP -> HTTPS 301 redirect).
- Set `client_max_body_size 12m;` aligned with `CIVIC_ATLAS_MAX_UPLOAD_BYTES`.
- Add edge rate limiting (`limit_req_zone`) on `/api/auth/login` complementing FastAPI's SQLite lockout window.
- Serve `/assets/*` with long cache headers (`immutable`) and `try_files $uri /index.html` for React Router routes (`/`, `/login`, `/app/*`).

---

## 4. SQLite Persistence & Hot Backup Procedure
Always create backups using Python's online SQLite backup API (`sqlite3.Connection.backup`) or `.backup` shell command rather than raw file copying during active requests:
```python
import sqlite3
src = sqlite3.connect("/var/lib/civic_atlas/civic_atlas.db")
dst = sqlite3.connect("/var/backups/civic_atlas_YYYYMMDD.db")
src.backup(dst)
```
Verify integrity (`PRAGMA integrity_check`) on every backup artifact and keep backups excluded from VCS.

---

## 5. Dependency & Security Review Notes
- Core Python security dependency: `argon2-cffi==25.1.0` (verified in `.venv` on Python `3.14.2`).
- Remaining dependencies pinned in [requirements.txt](file:///d:/PROJECTS/member%201%20seeemiii/backend/requirements.txt).
- **Mandatory Pending Item:** Do **not** replace the active Member 2 engine in `backend/app/assessment_engine/` until Member 2 supplies `CIVIC_ATLAS_MEMBER2_FINAL_V2.zip` resolving the discrepancies in [MEMBER2_FINAL_COMPARISON.md](file:///d:/PROJECTS/member%201%20seeemiii/MEMBER2_FINAL_COMPARISON.md).
