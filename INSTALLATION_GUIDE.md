# CIVIC ATLAS — Installation Guide

Step-by-step instructions to install, initialize, and verify **CIVIC ATLAS** from a clean repository clone without copying local `.db`, `.env`, `.venv`, or `node_modules` directories.

---

## 1. Prerequisites

| Software | Minimum / Verified Version | Purpose |
| :--- | :--- | :--- |
| **Python** | `3.11+` (verified `3.14.2`) | FastAPI backend, SQLAlchemy, Member 2 engine |
| **Node.js + npm** | Node `20+` LTS (`v24.13.0` / `npm 11.6.2` verified) | React + Vite + TypeScript frontend build |
| **Git** | `2.40+` | Source checkout |
| **Modern Browser** | Chrome / Firefox / Edge | Leaflet GIS rendering & verification |

---

## 2. Clone & Backend Environment Setup

```bash
git clone <YOUR_GITHUB_REPO_URL> civic-atlas
cd civic-atlas

# Create and activate virtual environment
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# Linux / macOS:
# source .venv/bin/activate

pip install -r backend/requirements.txt
```

### Environment Variables (`backend/.env` or process env)
Copy [backend/.env.example](backend/.env.example) to an untracked `backend/.env` (or export variables directly):

```env
CIVIC_ATLAS_ENV=development
CIVIC_ATLAS_DATABASE_URL=sqlite:///./civic_atlas.db
CIVIC_ATLAS_CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
CIVIC_ATLAS_ENGINE_VERSION=member2-v2.0
CIVIC_ATLAS_COOKIE_SECURE=false
CIVIC_ATLAS_COOKIE_SAMESITE=lax
```

---

## 3. Reproducible Synthetic Dataset & Administrator Setup

CIVIC ATLAS excludes private databases (`*.db`) from Git. On initial startup (`app.main:app` lifespan) or right after `init_db()`, an empty database is populated deterministically from the tracked Member 2 V2 synthetic roll ([raw_properties.csv](member2_integration/final_reference/raw_properties.csv), `500` parcels, `assessment_year=2026`, `member2-v2.0`).

Provision the initial Administrator account cleanly via CLI (never via hardcoded source credentials):

```bash
cd backend
python -m app.cli create-admin \
  --username civic_admin \
  --email admin@municipality.example \
  --full-name "Municipal Administrator"
```
Optional non-interactive CI/container automation supports `--password-env <ENV_VAR_NAME>` instead of interactive terminal prompts.

---

## 4. Frontend Dependency Installation & Build

```bash
cd frontend
npm ci
```

- **Development Mode (Two Servers):**
  - Terminal 1 (`backend/`): `uvicorn app.main:app --host 127.0.0.1 --port 8000`
  - Terminal 2 (`frontend/`): `npm run dev -- --host 127.0.0.1 --port 5173` (proxies `/api/*` -> `http://127.0.0.1:8000`)
- **Single-Origin Production Mode (One Server):**
  ```bash
  cd frontend && npm run build
  cd ../backend
  CIVIC_ATLAS_ENV=production CIVIC_ATLAS_SERVE_FRONTEND=true \
    CIVIC_ATLAS_COOKIE_SECURE=false \
    uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 1
  ```
  *(Set `CIVIC_ATLAS_COOKIE_SECURE=true` once TLS/HTTPS is terminated at Nginx/Caddy or your hosting provider.)*

---

## 5. Verification Tests

```bash
# Backend integration, RBAC, rollback & production header suite
cd backend && pytest -v

# Member 2 V2 algorithm unit suite (29 tests)
cd member2_integration/final_reference && python -m unittest test_engine -v

# Frontend TypeScript + Vite build + oxlint
cd frontend && npm run build && npm run lint
```
