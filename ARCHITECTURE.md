# CIVIC ATLAS — System Architecture

**Project:** Municipal Property Tax GIS Assessment & Audit Tool  
**Stack:** React 19 + Vite + TypeScript + Tailwind CSS v4 + shadcn/ui + React Leaflet + Recharts + GSAP/Motion + FastAPI + SQLAlchemy + SQLite + Pandas/GeoPandas  
**Active Assessment Engine:** `member2-v2.0` (`2026.2-tn-demo-v2`, with opt-in `member2-v1.0` rollback parity)

---

## 1. High-Level System Topology

```text
+-----------------------------------------------------------------------------+
|                 Browser Client (Single Origin: https://domain)              |
|  - Welcome Page (/) + Staff Login (/login)                                  |
|  - Overview Dashboard (/app/overview) + GIS Workspace (/app/gis)            |
|  - Property Records (/app/properties) + Tax Studio (/app/assessments)       |
|  - Audit Centre (/app/audit) + Data Mgmt (/app/data) + Settings             |
+--------------------------------------+--------------------------------------+
                                       | First-Party HttpOnly Session Cookie
                                       | + Double-Submit X-CSRF-Token Header
                                       v
+-----------------------------------------------------------------------------+
|                 FastAPI ASGI Server (backend/app/main.py)                   |
|  - Security Headers Middleware (CSP, X-Frame-Options, nosniff, HSTS)        |
|  - Static SPA Serving (/assets/* + React Router index.html fallback in prod)|
|  - /api/health             (Liveness, parcel count, active engine metadata) |
|  - /api/auth/*             (Argon2id login, session restore, rate limit)    |
|  - /api/admin/*            (Staff provisioning, role updates, activity log) |
|  - /api/properties/*       (Filtered/sorted table, detail breakdown)        |
|  - /api/gis/properties     (Validated EPSG:4326 GeoJSON/marker coordinates) |
|  - /api/dashboard/summary  (Dynamic totals, comparable vs unbilled metrics) |
|  - /api/assessment/run     (Recalculate persisted roll via Member 2 V2)     |
|  - /api/audit/*            (Flagged findings, human notes, CSV export)      |
|  - /api/data/*             (CSV dry-run validation & transactional ingest)  |
+--------------------+-----------------------------------+--------------------+
                     |                                   |
                     v                                   v
     +-------------------------------+   +----------------------------------+
     | SQLAlchemy ORM + SQLite DB    |   | Member 2 Engine Adapter Layer    |
     | - properties, assessment_runs |   | - backend/app/assessment_engine/ |
     | - assessment_results          |   | - preprocess_data ->             |
     | - audit_findings (decoupled)  |   |   calculate_tax ->               |
     | - staff_users, user_sessions  |   |   detect_discrepancies           |
     | - login_attempts, activity_log|   | - Epsilon guard + JSON coercion  |
     +-------------------------------+   +----------------------------------+
```

---

## 2. Frontend Architecture (`frontend/`)
- **Code Splitting & Bundle Efficiency:** Route-level `React.lazy` splits all 9 routes, keeping Recharts (`BarChart` chunk) and Leaflet (`GISWorkspacePage` chunk) completely outside the initial Welcome Page bundle.
- **Brand & Visual System:** Electric Violet (`#6200EE`), Hyper Indigo (`#5145F5`), Soft Lavender (`#DDD6FE`), Solar Orange (`#FF783E`), Deep Violet Ink (`#140E2B`), and Frost Grey (`#F4F5FA`), paired with `Unbounded`, `Syne`, `Plus Jakarta Sans`, and `Space Mono`.
- **Geospatial Workspace (`React Leaflet`):** Interactive OpenStreetMap basemap layers with attribution, clustered parcel markers (`Matched`, `Under-assessed`, `Over-assessed`, `Missing data`), discrepancy thermal halos (strictly non-boundary), ward centroid inspection, search-to-zoom, property details drawer, and fullscreen toggle.

---

## 3. Backend & Security Architecture (`backend/`)
- **Engine Isolation (`backend/app/assessment_engine/`):**
  - Preserves Member 2's unmodified Python calculation pipeline (`member2-v2.0` in `v2/` and rollback `member2-v1.0` in root `assessment_engine/`).
  - Never duplicates or rewrites `TAX_CONFIG` rates/multipliers in TypeScript.
  - Enforces strict column validation, duplicate-ID detection, GIS coordinate isolation (`gis_valid` separate from tax validity), IEEE-754 threshold epsilon guards (`1e-9`), and finite numeric coercion before SQLite persistence or JSON responses (`allow_nan=False`).
- **Authentication & RBAC:**
  - `argon2-cffi` password hashing (`StaffUser`), opaque server-side tokens hashed with SHA-256 (`UserSession`), `HttpOnly` + `SameSite=Lax` cookies, CSRF header validation, login brute-force lockout (`LoginAttempt`), and strict route dependencies across `Administrator`, `Municipal Assessor`, and `Auditor / Viewer`.
- **Single-Origin Production Serving:**
  - Setting `CIVIC_ATLAS_ENV=production` (or `CIVIC_ATLAS_SERVE_FRONTEND=true`) serves `frontend/dist/` directly from FastAPI with static path-traversal validation and React Router SPA fallback (`/{full_path:path}` excluding `/api/*`).
