# ORB-X — Development Status

**Production Branch & Deployed Commit:** `main` @ `0bedc37` (<https://orb-x.onrender.com>)  
**Active QA Branch (Unpushed):** `hotfix/production-qa` (`HEAD /` & `HEAD /api/health` `405` → `200` fix + QA docs + permanent launch config)  
**Preserved Checkpoints:** `v0.1.0-integrated-mvp` (`fdcfa69`) · `v0.2.0-creative-frontend` (`3f3ad9c`) · `v0.3.0-operational-intelligence` (`e4cdc6f`) · `v0.4.0-secure-platform` (`a25e27a`) · `v0.5.0-qa-verified` (`1f0a9d1`) · `v0.6.0-final-integrated` (`e30f978`) · `v1.0.0-rc.1` (`0b49f92`)  
**Current Milestone:** Deployed Live on Render Free + Neon PostgreSQL 18 (`Singapore`) · Production QA Completed ([PRODUCTION_QA_REPORT.md](PRODUCTION_QA_REPORT.md))  
**Updated:** 2026-12-18

---

## 1. Completed Phase 5 Quality Assurance Deliverables
- **Multi-Viewport & Visual Audit ([FINAL_QA_REPORT.md](FINAL_QA_REPORT.md)):** Verified all 9 screens cleanly across `1920×1080`, `1440×900`, `1366×768`, `768×1024`, and `390×844` (`0 px` overflow everywhere) and fixed `Sign Out` cross-user `?next=` carry-over ([AuthProvider.tsx](frontend/src/hooks/AuthProvider.tsx), [App.tsx](frontend/src/App.tsx)).
- **Financial & GIS Accuracy + Resilience ([OverviewDashboardPage.tsx](frontend/src/pages/OverviewDashboardPage.tsx), [GISWorkspacePage.tsx](frontend/src/pages/GISWorkspacePage.tsx)):** Enforced `Comp. delta` comparable-population display (`assessable_net_tax_difference`), `503` retry sync recovery, empty-DB guidance banner, zero-match GIS reset overlay, and Leaflet `tileerror` offline notice.
- **Accessibility, E2E Workflow & Ops ([ACCESSIBILITY_REPORT.md](ACCESSIBILITY_REPORT.md), [APPLICATION_USER_GUIDE.md](APPLICATION_USER_GUIDE.md), [RELEASE_READINESS_CHECKLIST.md](RELEASE_READINESS_CHECKLIST.md), [nginx.civic-atlas.conf.example](deploy/nginx.civic-atlas.conf.example)):** Added high-contrast `2 px` `:focus-visible` outlines, verified keyboard `Tab` focus and `Escape` drawer dismissal, and validated end-to-end 3-role workflow on an isolated temporary database.

---

## 2. Verification Results Summary (2026-12-16 Obsidian & Copper Polish)
- **Supplied Member 2 V2 Unit Tests (`unittest`):** **`29 passed, 0 failed`** in `0.219 s` (`CIVIC_ATLAS_MEMBER2_FINAL_V2%20%281%29/test_engine.py`).
- **Backend `pytest -v`:** **`30 passed, 0 failed`** in `23.12 s` (`1` Starlette `httpx2` warning), confirming active V2 `500`-property DB, rollback parity, RBAC, and production CSP/HSTS/SPA config.
- **Frontend Build (`tsc -b && vite build`):** **`0` errors**, **`0` chunk warnings** (`1.37 s`; main entry `index-BP2lnazP.js` = **`362.23 kB`** / `119.64 kB` gzip; `SettingsPage` + `ThemeStudio` = `31.91 kB` lazy; `BarChart` = `434.25 kB` lazy; `GISWorkspacePage` = `182.32 kB` lazy).
- **Frontend Lint (`oxlint`):** **`0` errors**, `2` pre-existing shadcn export warnings across `42` files in `120 ms` (`0` new lint warnings).
- **Obsidian & Copper Single-Origin Playwright Suite:** Verified all 9 routes across `1920×1080`, `1440×900`, `1366×768`, `768×1024`, and `390×844` (`0 px` overflow), Light & Dark mode, all 6 theme presets, WCAG auto-recommendation, CSP-safe JSON import/export, browser-restart persistence, logout preservation, reduced-motion, and `0` CSP/console/page/HTTP errors (`1m 02s`). Also refreshed all 3 inline Welcome WebP previews and all 11 `docs/screenshots/*.png` assets plus 2 high-resolution visual contact sheets.

---

## 3. Active Engine, Preserved Assets & Backups
- **Active Member 2 Engine & Dataset:** [backend/app/assessment_engine/](backend/app/assessment_engine/adapter.py) runs **`member2-v2.0`** (`2026.2-tn-demo-v2`) by default against active `500`-property [civic_atlas.db](backend/civic_atlas.db) (`481` valid comparisons, `341` Matched, `90` Under-assessed, `50` Over-assessed, `19` Missing data, `Rs. 2,626,278.41` recorded, `Rs. 2,798,365.77` all estimated, `Rs. 2,700,943.53` comparable estimated, `Rs. 159,560.45` potential additional tax).
- **Transactional Migration & Rollback Preserved:** Controlled cutover via [migrate_v2.py](backend/app/migrate_v2.py) (`run-01e8c82866e7`) preserved `staff_users`, `user_sessions`, `login_attempts`, and `activity_logs` while isolating V1 notes from replacement V2 parcels. Original `member2-v1.0` code remains selectable via `CIVIC_ATLAS_ENGINE_VERSION=member2-v1.0`.
- **SQLite Hot Backups (Untracked):** Pre-cutover [civic_atlas_pre_v2_cutover.db](data/private/civic_atlas_pre_v2_cutover.db), V1 archive (`data/private/v1_archive_pre_cutover/`), and final V2 [civic_atlas_v0.6.0-final-integrated.db](data/private/civic_atlas_v0.6.0-final-integrated.db) (`PRAGMA integrity_check = ok`).
- **Live Render Free Telemetry (Owner-Observed Service Metrics):** Allocated `512 MB` RAM / `0.1` CPU; observed `~138 MB` peak RAM (`~27%` utilization, `~374 MB` headroom), `~0.078` peak CPU (`~0.002–0.02` typical), and `~1.75 MB` peak plotted outbound bandwidth under normal QA traffic.
- **Git Branches & Production Deployment:** Published on <https://orb-x.onrender.com> from `main` (`0bedc37`) using Neon Free PostgreSQL 18 (`br-late-wildflower-biapq5db`); Neon password rotation completed and post-restart `/` + `/api/health`, `orbx_admin` / `orbx_viewer` auth + RBAC, `500`-parcel / `20`-ward parity, and V2 financial totals verified cleanly (`cross-restart active cookie survival` recorded honestly as unverified because no session was active prior to restart). Preserved `deployment/oracle-free`, `deployment/render-free`, `integrated-m1m2`, `mem1`, `mem2`, and all `7` milestone/RC tags; `hotfix/production-qa` (`HEAD` `405` → `200` fix + launch rules + QA docs) is ready for merge/redeploy approval before `v1.0.0`.
