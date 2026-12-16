# CIVIC ATLAS — Development Status

**Active Branch:** `member1-app`  
**Preserved Checkpoints:** `v0.1.0-integrated-mvp` (`fdcfa69`) · `v0.2.0-creative-frontend` (`3f3ad9c`) · `v0.3.0-operational-intelligence` (`e4cdc6f`) · `v0.4.0-secure-platform` (`a25e27a`) · `v0.5.0-qa-verified` (`1f0a9d1`) · `v0.6.0-final-integrated`  
**Current Milestone:** Phase 7 Complete — Release Audit, Single-Origin Production Serving, Containerization, Fresh Install & Release Documentation Verified  
**Updated:** 2026-12-16

---

## 1. Completed Phase 5 Quality Assurance Deliverables
- **Multi-Viewport & Visual Audit ([FINAL_QA_REPORT.md](file:///d:/PROJECTS/member%201%20seeemiii/FINAL_QA_REPORT.md)):** Verified all 9 screens cleanly across `1920×1080`, `1440×900`, `1366×768`, `768×1024`, and `390×844` (`0 px` overflow everywhere) and fixed `Sign Out` cross-user `?next=` carry-over ([AuthProvider.tsx](file:///d:/PROJECTS/member%201%20seeemiii/frontend/src/hooks/AuthProvider.tsx), [App.tsx](file:///d:/PROJECTS/member%201%20seeemiii/frontend/src/App.tsx)).
- **Financial & GIS Accuracy + Resilience ([OverviewDashboardPage.tsx](file:///d:/PROJECTS/member%201%20seeemiii/frontend/src/pages/OverviewDashboardPage.tsx), [GISWorkspacePage.tsx](file:///d:/PROJECTS/member%201%20seeemiii/frontend/src/pages/GISWorkspacePage.tsx)):** Enforced `Comp. delta` comparable-population display (`assessable_net_tax_difference`), `503` retry sync recovery, empty-DB guidance banner, zero-match GIS reset overlay, and Leaflet `tileerror` offline notice.
- **Accessibility, E2E Workflow & Ops ([ACCESSIBILITY_REPORT.md](file:///d:/PROJECTS/member%201%20seeemiii/ACCESSIBILITY_REPORT.md), [APPLICATION_USER_GUIDE.md](file:///d:/PROJECTS/member%201%20seeemiii/APPLICATION_USER_GUIDE.md), [RELEASE_READINESS_CHECKLIST.md](file:///d:/PROJECTS/member%201%20seeemiii/RELEASE_READINESS_CHECKLIST.md), [nginx.civic-atlas.conf.example](file:///d:/PROJECTS/member%201%20seeemiii/deploy/nginx.civic-atlas.conf.example)):** Added high-contrast `2 px` `:focus-visible` outlines, verified keyboard `Tab` focus and `Escape` drawer dismissal, and validated end-to-end 3-role workflow on an isolated temporary database.

---

## 2. Verification Results Summary (2026-12-16 Phase 7 Release Verification)
- **Supplied Member 2 V2 Unit Tests (`unittest`):** **`29 passed, 0 failed`** in `0.259 s` (`CIVIC_ATLAS_MEMBER2_FINAL_V2 (1)/test_engine.py`), plus `7 passed` in `final_reference/test_engine.py`.
- **Backend `pytest -v`:** **`30 passed, 0 failed`** in `26.86 s` (`1` Starlette `httpx2` warning), including `test_production_settings_security_headers_and_spa_fallback` (`CSP`, `HSTS`, `X-Forwarded-Proto` proxy origin check, SPA fallback).
- **Frontend Build (`tsc -b && vite build`):** **`0` errors**, **`0` chunk warnings** (`1.94 s`; main entry `index-D8ZcN91y.js` = **`351.22 kB`** / `115.86 kB` gzip; `BarChart-DzEIZ0Kw.js` = `434.25 kB` lazy; `GISWorkspacePage-CbSvhpKf.js` = `182.86 kB` lazy).
- **Frontend Lint (`oxlint`) & Dependency Security Audits:** `0` lint errors (`2` shadcn warnings across `40` files in `164 ms`); `pip-audit --local` found `0` vulnerabilities; `npm audit` found `0` vulnerabilities (`393` prod, `42` dev, `86` optional).
- **Clean-Directory Fresh Install & Restart Persistence:** Exported `186` clean non-ignored source files into temp dir -> `pip install -r backend/requirements.txt`, `npm ci`, `npm run build`, CLI `create-admin`, single-origin FastAPI production boot (`property_count=500`, `engine_version='member2-v2.0'`), 9-route Playwright verification with `0` CSP/console/page/HTTP errors, and server restart persistence verified (`fresh_admin` + `P0307` `Verified` note survived restart) in `3m 56s`.

---

## 3. Active Engine, Preserved Assets & Backups
- **Active Member 2 Engine & Dataset:** [backend/app/assessment_engine/](file:///d:/PROJECTS/member%201%20seeemiii/backend/app/assessment_engine/adapter.py) runs **`member2-v2.0`** (`2026.2-tn-demo-v2`) by default against active `500`-property [civic_atlas.db](file:///d:/PROJECTS/member%201%20seeemiii/backend/civic_atlas.db) (`481` valid comparisons, `341` Matched, `90` Under-assessed, `50` Over-assessed, `19` Missing data, `Rs. 2,626,278.41` recorded, `Rs. 2,798,365.77` all estimated, `Rs. 2,700,943.53` comparable estimated, `Rs. 159,560.45` potential additional tax).
- **Transactional Migration & Rollback Preserved:** Controlled cutover via [migrate_v2.py](file:///d:/PROJECTS/member%201%20seeemiii/backend/app/migrate_v2.py) (`run-01e8c82866e7`) preserved `staff_users`, `user_sessions`, `login_attempts`, and `activity_logs` while isolating V1 notes from replacement V2 parcels. Original `member2-v1.0` code remains selectable via `CIVIC_ATLAS_ENGINE_VERSION=member2-v1.0`.
- **SQLite Hot Backups (Untracked):** Pre-cutover [civic_atlas_pre_v2_cutover.db](file:///d:/PROJECTS/member%201%20seeemiii/data/private/civic_atlas_pre_v2_cutover.db), V1 archive (`data/private/v1_archive_pre_cutover/`), and final V2 [civic_atlas_v0.6.0-final-integrated.db](file:///d:/PROJECTS/member%201%20seeemiii/data/private/civic_atlas_v0.6.0-final-integrated.db) (`PRAGMA integrity_check = ok`).
- **Git Branch:** `member1-app` (local annotated tag `v0.6.0-final-integrated`; not pushed, merged into `main`, or deployed publicly).
