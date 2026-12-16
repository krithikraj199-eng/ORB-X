# CIVIC ATLAS — Development Status

**Active Branch:** `member1-app`  
**Preserved Checkpoints:** `v0.1.0-integrated-mvp` (`fdcfa69`) · `v0.2.0-creative-frontend` (`3f3ad9c`)  
**Current Milestone:** Phase 3 — `v0.3.0-operational-intelligence` (Verified & Checkpointed)  
**Updated:** 2026-12-16

---

## 1. Completed Milestones Summary
- **Phase 1 & Integration (`v0.1.0-integrated-mvp`):** FastAPI + SQLAlchemy + SQLite (`500` parcels, `20` wards), 13 `/api` endpoints, Member 2 live engine integration, React + Vite + shadcn/ui + Tailwind v4 foundation.
- **Final Member 2 Package Reconciliation:** Extracted `CIVIC_ATLAS_MEMBER2_FINAL` into `member2_integration/final_reference/` and documented all formula, priority, schema, aggregate, and reproducibility findings in [MEMBER2_FINAL_COMPARISON.md](file:///d:/PROJECTS/member%201%20seeemiii/MEMBER2_FINAL_COMPARISON.md) without disturbing the working engine or active database.
- **Phase 2 (`v0.2.0-creative-frontend`):** Route-level `React.lazy` bundle optimization (`1,172.87 kB` → `345.96 kB`), WebP 3D sculpture (`civic-sculpture-hero.webp`) + layered SVG artwork, GSAP editorial Welcome Page (`/`), and accessible Demo Workspace Access (`/login`).
- **Phase 3 (`v0.3.0-operational-intelligence`):**
  - **GIS Intelligence Workspace ([GIS_ENHANCEMENT_REPORT.md](file:///d:/PROJECTS/member%201%20seeemiii/GIS_ENHANCEMENT_REPORT.md)):** Zoom-aware spatial marker clustering (`36` initial clusters expanding on click), weighted Discrepancy Halos (`Heatmap`) & computed Ward Centroids explicitly labelled as non-boundary visual layers, `Layers` popover (`OSM Street` / `Light Canvas`), Ward Spatial Analysis drawer, instant search zoom-to-parcel with Soft Lavender selection ring, HTML5 fullscreen & Pill Tool Dock, and floating right inspector HUD.
  - **Overview Dashboard & Operational Suite ([OPERATIONAL_UI_REPORT.md](file:///d:/PROJECTS/member%201%20seeemiii/OPERATIONAL_UI_REPORT.md)):** 5-card dynamic KPI strip, Ward-wise Tax/Audit Recharts toggle, genuine spatial coordinate preview, category & quality breakdown cards, top audit findings feed, stacked `Recorded / Est.` Property Records table, 3-card Tax Assessment Studio breakdown, Audit Centre ward discrepancy chart, 4-stage Data Management validation UI, and live persisted Settings (`Reduce Motion`, `High-Contrast Map Markers`, `Compact Density`, `Assessor Label`).

---

## 2. Verification Results Summary (2026-12-16 Phase 3)
- **Backend `pytest -v`:** **`18 passed, 0 failed`** in `8.22s` (`1` Starlette `httpx2` warning).
- **Frontend Production Build (`tsc -b && vite build`):** **`0` errors**, **`0` chunk warnings** (`1.33s`; main entry `index-BK1FTrVz.js` = `348.00 kB` / `114.89 kB` gzip).
- **Frontend Lint (`oxlint`):** **`0` errors**, **`2`** generated shadcn component export warnings (`buttonVariants`, `badgeVariants`) across `38` files in `93ms`.
- **Playwright Automated Audit:** Verified all 9 routes (`/`, `/login`, `/app/overview`, `/app/gis`, `/app/properties`, `/app/assessments`, `/app/audit`, `/app/data`, `/app/settings`) and 12 live user interactions across `1440×900` desktop and `390×844` mobile (`reduced_motion="reduce"`) with `0` console errors, `0` failed local requests, and `0 px` horizontal overflow.

---

## 3. Running Services & Checkpointed Backup Artifacts
- **FastAPI Backend (`uvicorn`):** `http://127.0.0.1:8000` (`500` active properties, `SUM(estimated_tax) = 1550076.13`)
- **Vite Frontend Dev Server:** `http://127.0.0.1:5173/`
- **Recoverable SQLite Backups (Untracked):** `data/private/civic_atlas_v0.1.0-integrated-mvp.db`, `data/private/civic_atlas_v0.2.0-creative-frontend.db`, and `data/private/civic_atlas_v0.3.0-operational-intelligence.db` (`PRAGMA integrity_check = ok`, `500` records).
- **Git Branch:** `member1-app` (local checkpoint only — not pushed to GitHub, merged into `main`, or deployed publicly).

---

## 4. Known Limitations & Remaining Work Before Release
1. **Outstanding Member 2 V2 Integration:** `member2_integration/final_reference/` (`CIVIC_ATLAS_MEMBER2_FINAL.zip`) remains intentionally un-integrated because of the discrepancies documented in [MEMBER2_FINAL_COMPARISON.md](file:///d:/PROJECTS/member%201%20seeemiii/MEMBER2_FINAL_COMPARISON.md) (signed vs unsigned discrepancy formula, `final_audit_results.csv` vs Python priority rules, missing breakdown columns `tax_rate`/`construction_multiplier`/`depreciation_percentage`/`audit_reason`, and separate comparable vs overall tax aggregate definitions). Awaiting Member 2's corrected `CIVIC_ATLAS_MEMBER2_FINAL_V2.zip`.
2. **Demo Workspace Access Limitation (`/login`):** Staff Login currently provides a client-side `Demo Workspace Access` session switcher for demonstration only. No server-side credential authentication, password hashing, JWT/cookie session guard, or RBAC middleware is enforced on `/api/*` endpoints yet.
3. **Production Deployment Requirements:** Before any public deployment, restrict CORS origins via environment configuration, serve the production `frontend/dist` build behind HTTPS/reverse proxy with FastAPI/Uvicorn workers, add server-side authentication on mutating routes (`/api/data/upload`, `/api/assessment/run`, `/api/audit/*/verification`), and store production SQLite/Postgres databases and `.env` secrets outside repository tracking.
