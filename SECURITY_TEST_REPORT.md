# CIVIC ATLAS — Security & Functional Test Report (Phase 4)

**Date:** 2026-12-16  
**Branch:** `member1-app`  
**Base Checkpoint:** `v0.3.0-operational-intelligence` (`e4cdc6f`)

---

## 1. Automated Backend Security & Regression Tests (`pytest`)
Executed via:
```powershell
& "d:\PROJECTS\member 1 seeemiii\.venv\Scripts\python.exe" -m pytest -v
```
**Result:** **24 passed, 0 failed** (`1` Starlette `httpx2` deprecation warning in `testclient.py`) in **21.32 s** (18 preserved foundation/engine/reconciliation tests + 6 comprehensive Phase 4 security/RBAC test functions in [test_security_auth_rbac.py](file:///d:/PROJECTS/member%201%20seeemiii/backend/tests/test_security_auth_rbac.py)).

### Verified Phase 4 Security Cases
- **`test_argon2id_hashing_and_short_password_rejection`:** Verifies `$argon2id$` digests, random per-user salting, valid/invalid password checks, and `< 8` char rejection.
- **`test_unauthenticated_api_access_blocked_and_health_public`:** Confirms `GET /api/health` stays `200`, while all operational, dashboard, GIS, assessment, audit, dataset, and admin endpoints return `401 AUTHENTICATION_REQUIRED`.
- **`test_login_logout_expiration_and_rate_limiting`:**
  - Email/username login issues `civic_atlas_session` cookie + `X-CSRF-Token`, returns user profile without `password`/`password_hash`, and enforces `X-Content-Type-Options: nosniff` + `X-Frame-Options: DENY`.
  - `/api/auth/me` restores active session; `POST /api/auth/logout` invalidates server session in SQLite (`401` on replayed cookie); expired `expires_at` returns `401`; repeated invalid logins trigger `429 RATE_LIMIT_EXCEEDED`.
- **`test_rbac_permission_matrix_and_csrf_protection`:**
  - Missing `X-CSRF-Token` on authenticated write returns `403 CSRF_VALIDATION_FAILED`.
  - `Auditor / Viewer`: allowed GET/export (`200`), blocked (`403 FORBIDDEN_ROLE`) on assessment runs, verification edits, dataset validate/upload, and admin routes.
  - `Municipal Assessor`: allowed assessments/verifications (`200`), server ignores spoofed `verified_by` and attributes authenticated user (`Civic Assessor (sec_assessor)`), CSV export neutralizes leading `=` formulas, blocked (`403`) on dataset upload and admin routes.
  - `Administrator`: allowed uploads, user creation, account deactivation, activity logs, with self-deactivation/self-demotion rejected (`400`).
- **`test_upload_size_limit_invalid_requests_and_cli_provisioning`:**
  - Oversized CSV exceeds `CIVIC_ATLAS_MAX_UPLOAD_BYTES` -> `413 FILE_TOO_LARGE`.
  - Over-length `search` query -> `422`.
  - `python -m app.cli create-admin --password-env ...` cleanly provisions initial administrator in isolated SQLite DB.
- **`test_cross_site_login_live_revocation_role_downgrade_and_pw_change`:**
  - Cross-site `Origin: https://attacker.example` and `Sec-Fetch-Site: cross-site` rejected on `POST /api/auth/login` with `403 CROSS_SITE_LOGIN_BLOCKED`.
  - `POST /api/auth/change-password` validates current Argon2id password (`400` on wrong, `200` on match).
  - Admin role downgrade (`Municipal Assessor` -> `Auditor / Viewer`) and account deactivation (`is_active: False`) take effect immediately on active staff sessions (`403` / `401`).

---

## 2. Frontend Build, Dependency Audit & Lint Verification
- **`npm run build` (`tsc -b && vite build`):** **0 errors**, **0 chunk warnings** in **`1.57 s`** (`3518` modules; optimized main entry `index-DRxTO0i1.js` = **`351.10 kB`** / `115.83 kB` gzip; `axios-CeBWbrF9.js` = `58.53 kB` lazy; `api-MgPfcWuj.js` = `3.40 kB` lazy; Recharts `BarChart-R9ZSjHy5.js` = `434.25 kB` lazy; GIS `GISWorkspacePage-Cack4c4h.js` = `181.62 kB` lazy).
- **`npm audit --json`:** **`0` vulnerabilities** (`info: 0, low: 0, moderate: 0, high: 0, critical: 0`).
- **`pip-audit`:** Not installed in `.venv`; verified pinned security versions (`fastapi==0.165.2`, `starlette==1.10.0`, `uvicorn==0.55.0`, `pydantic==2.14.4`, `SQLAlchemy==2.1.10`, `argon2-cffi==25.1.0`, `python-multipart==0.0.34`).
- **`npm run lint` (`oxlint`):** **0 errors**, **2** generated shadcn component export warnings (`buttonVariants`, `badgeVariants`) across `40` files in `176 ms`.

---

## 3. End-to-End Playwright Browser Verification (`127.0.0.1:5173`)
Executed in headless Google Chrome against an isolated temporary copy of SQLite (`pw_phase4.db`, leaving active `backend/civic_atlas.db` untouched):
- **Public & Protected Routing:** `/` displays public engine telemetry with zero unauthorized calls; unauthenticated visit to `/app/overview` redirects cleanly to `/login?next=%2Fapp%2Foverview`.
- **Staff Login Interaction & Validation (`/login`):** Password show/hide toggle switches `password`/`text`; wrong credentials surface `role="alert"` (`401`) — the only `401` console log across the entire browser run; `page_errors = []`.
- **RBAC Enforcement Across Roles:** Signed in as `Auditor / Viewer` -> `Data Management` hidden from sidebar, `/app/assessments` disables `Run Assessment` (`Read-Only Role`), direct `/app/data` URL displays `Insufficient Role Permissions (HTTP 403)`; signing out invalidates protected routes back to `/login`.
- **Session Restoration & All 9 Routes (`Administrator`):** Full reload (`page.reload()`) preserves active session via `HttpOnly` cookie; all routes (`/`, `/app/overview`, `/app/gis`, `/app/properties`, `/app/assessments`, `/app/audit`, `/app/data`, `/app/settings`) render cleanly with `0 px` horizontal overflow at `1440×900`; `Settings & Profile` displays live `Staff Account Directory` and `Recent Security & Operational Activity Log`.
- **Mobile (`390×844`) & Reduced Motion:** `0 px` horizontal overflow verified across `/`, `/login`, `/app/overview`, `/app/assessments`, `/app/data`, and `/app/settings`; `prefers-reduced-motion: reduce` verified (`h1` `opacity === 1`).
- **Captured Artifacts:** `phase4_login_desktop_1440.png`, `phase4_login_error_1440.png`, `phase4_settings_admin_1440.png`, `phase4_login_mobile_390.png`.
