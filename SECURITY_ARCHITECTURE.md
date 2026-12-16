# CIVIC ATLAS — Security Architecture

**Date:** 2026-12-16  
**Branch:** `member1-app`  
**Base Reference Checkpoint:** `v0.3.0-operational-intelligence` (`e4cdc6f39550f5a82873d128468ed273af1b93bf`)

---

## 1. Threat Model & Security Controls Implemented

| Control Area | Implementation | Module / Location |
| :--- | :--- | :--- |
| **Password Hashing** | Argon2id (`argon2-cffi`, `time_cost=3`, `memory_cost=65536` KiB, `parallelism=4`, per-user 16-byte random salt) + dummy constant-time verify on missing usernames | [security.py](file:///d:/PROJECTS/member%201%20seeemiii/backend/app/core/security.py) |
| **Server-Side Sessions** | Cryptographic 256-bit opaque cookie tokens (`secrets.token_urlsafe(32)`) stored only as SHA-256 digests (`session_id_hash`) in SQLite `user_sessions` | [auth.py](file:///d:/PROJECTS/member%201%20seeemiii/backend/app/models/auth.py), [auth_service.py](file:///d:/PROJECTS/member%201%20seeemiii/backend/app/services/auth_service.py) |
| **Cookie Transport Flags** | `HttpOnly=True`, `SameSite=lax` (configurable via `CIVIC_ATLAS_COOKIE_SAMESITE`), `Secure` toggled via `CIVIC_ATLAS_COOKIE_SECURE` (defaults `true` when `CIVIC_ATLAS_ENV=production`) | [config.py](file:///d:/PROJECTS/member%201%20seeemiii/backend/app/core/config.py), [auth.py](file:///d:/PROJECTS/member%201%20seeemiii/backend/app/api/auth.py) |
| **CSRF Defense** | Double-submit & session-bound `X-CSRF-Token` verification (`hmac.compare_digest`) enforced on all authenticated `POST`, `PATCH`, `PUT`, `DELETE` routes; pre-auth `POST /api/auth/login` rejects `Sec-Fetch-Site: cross-site` and untrusted `Origin` headers with `403 CROSS_SITE_LOGIN_BLOCKED` | [deps.py](file:///d:/PROJECTS/member%201%20seeemiii/backend/app/api/deps.py), [auth.py](file:///d:/PROJECTS/member%201%20seeemiii/backend/app/api/auth.py), [api.ts](file:///d:/PROJECTS/member%201%20seeemiii/frontend/src/services/api.ts) |
| **Safe Login Redirects** | Client `?next=` targets restricted strictly to internal `/app/*` routes (rejects `//`, `\`, and `://` schemes) | [StaffLoginPage.tsx](file:///d:/PROJECTS/member%201%20seeemiii/frontend/src/pages/StaffLoginPage.tsx) |
| **RBAC Enforcement** | Backend `require_roles(...)` dependencies across all operational, dataset, audit, and admin endpoints; zero reliance on hidden frontend controls | [deps.py](file:///d:/PROJECTS/member%201%20seeemiii/backend/app/api/deps.py), [App.tsx](file:///d:/PROJECTS/member%201%20seeemiii/frontend/src/App.tsx) |
| **Brute-Force Rate Limiting** | Rolling-window SQLite attempt counters (`CIVIC_ATLAS_LOGIN_MAX_ATTEMPTS=5`, `CIVIC_ATLAS_LOGIN_WINDOW_SECONDS=300`) returning HTTP `429` | [auth_service.py](file:///d:/PROJECTS/member%201%20seeemiii/backend/app/services/auth_service.py) |
| **CORS & HTTP Headers** | Explicit allowlist from `CIVIC_ATLAS_CORS_ORIGINS` (wildcards stripped), explicit allowed headers, plus `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` | [main.py](file:///d:/PROJECTS/member%201%20seeemiii/backend/app/main.py) |
| **Upload & Input Validation** | Max CSV size enforcement (`CIVIC_ATLAS_MAX_UPLOAD_BYTES=10 MB` -> HTTP `413`), sanitized filenames, Pydantic query length/range checks, parameterized ORM queries (no raw string SQL interpolation) | [data.py](file:///d:/PROJECTS/member%201%20seeemiii/backend/app/api/data.py), [properties.py](file:///d:/PROJECTS/member%201%20seeemiii/backend/app/api/properties.py) |
| **CSV Formula Injection Mitigation** | Exported text cells (`assessor_notes`, `audit_reason`, strings) neutralized with leading apostrophe when starting with `=`, `+`, `-`, `@`, or `\t`, with CR/LF stripped | [property_service.py](file:///d:/PROJECTS/member%201%20seeemiii/backend/app/services/property_service.py) |
| **Activity Logging** | Separate SQLite `activity_logs` ledger capturing login, failed login, logout, dataset dry-run/upload, assessment execution, human verification updates, RBAC/CSRF rejections, and staff account updates | [auth.py](file:///d:/PROJECTS/member%201%20seeemiii/backend/app/models/auth.py), [admin.py](file:///d:/PROJECTS/member%201%20seeemiii/backend/app/api/admin.py) |

---

## 2. Explicit Scope Boundaries & Honest Limitations
1. **Local SQLite Activity Log (Not WORM / Tamper-Proof):** Activity logs reside in the same local SQLite database without cryptographic hash chaining or append-only external forwarding.
2. **In-App Login Throttling Only:** Rate limiting runs inside FastAPI + SQLite (`login_attempts` table); reverse-proxy edge throttling (`nginx` / WAF) is still required for DDoS mitigation in production.
3. **Public Self-Registration Disabled:** Staff accounts must be provisioned locally via `python -m app.cli` or by a signed-in Administrator inside `Settings & Profile`.
4. **Session Cookie Storage:** No passwords, bearer JWTs, or session identifiers are written to `localStorage` or `sessionStorage`. Only UI display/accessibility preferences (`civic_atlas_preferences_v1`) remain in `localStorage`.
5. **Single-Process SQLite MVP:** While SQLite supports local concurrency and atomic transactions cleanly for the academic MVP, multi-worker cloud deployments should migrate to PostgreSQL or keep Uvicorn at 1 worker with WAL backups.
6. **Dependency Audit Scope:** `npm audit` reported `0` vulnerabilities across frontend dependencies (`info: 0, low: 0, moderate: 0, high: 0, critical: 0`); Python dependencies were verified by exact installed versions (`fastapi 0.165.2`, `starlette 1.10.0`, `argon2-cffi 25.1.0`, `pydantic 2.14.4`, `SQLAlchemy 2.1.10`), while `pip-audit` was not installed in `.venv` for offline CVE database scanning.
