# CIVIC ATLAS — Member 2 Integration Test Report

**Date:** 2026-12-16  
**Branch:** `member1-app`  
**Active Checkpoint:** `v0.6.0-final-integrated` (`member2-v2.0` / `2026.2-tn-demo-v2`)  
**Environment:** Windows, `.venv` Python `3.14.2`

## 1. Automated Backend Verification (`pytest`)
Command executed after V2 cutover:
```powershell
& "d:\PROJECTS\member 1 seeemiii\.venv\Scripts\python.exe" -m pytest -v
```
**Result:** **`29 passed, 0 failed`** (`1` Starlette `httpx2` deprecation warning in `testclient.py`) in **`24.01 s`**.

## 2. Supplied Member 2 V2 Unit Tests (`unittest`)
```powershell
& "d:\PROJECTS\member 1 seeemiii\.venv\Scripts\python.exe" -m unittest test_engine -v
```
**Result:** **`29 passed, 0 failed`** in **`0.153 s`**.

### Verified Assertions & Metrics (V2 Default + V1 Rollback Parity)
- **Active V2 Roll & API Assertions (`test_api_integration.py`, `test_member2_v2_staged_integration.py`, `test_active_production_database_v2_cutover_verified`):**
  - Confirmed `500` properties across `20` wards (`500` GIS-valid), `481` valid comparisons, `341` `Matched`, `90` `Under-assessed`, `50` `Over-assessed`, `19` `Missing data`, `140` `High` priority, `19` `Needs Verification`, `341` `None`.
  - Financial aggregates verified: `recorded_tax_sum = 2626278.41`, `estimated_tax_sum = 2798365.77`, `comparable_estimated_tax_sum = 2700943.53`, `missing_recorded_estimated_tax_sum = 97422.24`, `assessable_net_tax_difference = 74665.12`, `potential_additional_tax = 159560.45`.
  - Verified `/api/audit/export?audit_status=Under-assessed` returns `91` CSV lines (header + `90` rows).
- **V1 Parity & Rollback Guardrails (`test_member2_engine.py`, `test_rollback_from_v2_to_v1_via_env_and_backup`):**
  - Pinned V1 formula/column parity tests (`1509954.45` / `1550076.13`) to `engine_version="member2-v1.0"` and verified clean rollback using an isolated copy of `civic_atlas_pre_v2_cutover.db`.
- **RBAC, Security & Isolation (`test_security_auth_rbac.py`):** Verified Argon2id hashing, login rate limiting, CSRF enforcement, RBAC matrix (`403` for Viewer mutations), cross-site origin rejection, and live session revocation.

## 2. Frontend Build & Lint Verification
Commands executed in `frontend/` after final edits:
- `npm run build` (`tsc -b && vite build`): **0 errors**, **0 chunk warnings** (`3518` modules transformed, built in `1.53 s`; main entry `index-D8ZcN91y.js` = `351.22 kB` / `115.86 kB` gzip; `BarChart-DzEIZ0Kw.js` = `434.25 kB` lazy; `GISWorkspacePage-CbSvhpKf.js` = `182.86 kB` lazy).
- `npm run lint` (`oxlint`): **0 errors**, **2** generated shadcn export warnings (`buttonVariants`, `badgeVariants`) across `40` files in `87 ms`.

## 3. Live Browser & Playwright E2E Verification (`127.0.0.1:5173`)
Verified across all 9 routes on an isolated hot clone of the active V2 database at `1440×900`, `768×1024`, and `390×844`:
- **Page errors / console errors / unexpected HTTP errors:** `0` across all 9 routes.
- **Responsive Overflow:** `0 px` horizontal overflow across desktop (`1440×900`), tablet (`768×1024`), and mobile (`390×844`).
- **Interactive & Financial Checks:** Overview KPIs dynamically match backend V2 totals (`500` properties, `₹26,26,278` recorded, `₹27,98,366` estimated, `+₹1,59,560.45` potential additional tax), `/app/gis` renders `500` plotted markers, authenticated `/api/audit/export?audit_status=Under-assessed` returns `91` CSV lines (`90` rows + header), and `/api/data/validate` validates `raw_properties.csv` (`valid: true`, `500` unique rows).
