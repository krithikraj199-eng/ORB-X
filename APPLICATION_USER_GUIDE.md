# CIVIC ATLAS — Application User & Assessor Guide

---

## 1. Roles & Signing In
Public visitors can explore `/` (**Welcome Page**) and verify live public readiness telemetry (`GET /api/health`). All municipal property data and GIS tools require authenticated access at `/login`.

1. **Provisioning Initial Admin Account (Local Setup):**
   ```powershell
   & "d:\PROJECTS\member 1 seeemiii\.venv\Scripts\python.exe" -m app.cli create-admin `
     --username admin `
     --email admin@municipality.gov `
     --full-name "Municipal System Administrator"
   ```
2. **Staff Roles:**
   - **Administrator:** Full read/write governance, CSV ingestion (`Data Management`), Member 2 assessment runs, audit verification, staff account creation/deactivation, and activity log inspection.
   - **Municipal Assessor:** Operational read access, Member 2 tax assessment execution, and human field audit verification + inspector notes.
   - **Auditor / Viewer:** Read-only inspection across Overview Dashboard, GIS Intelligence Workspace, Property Records, Tax Assessment Studio, Audit Intelligence Centre, and CSV report export.

---

## 2. Core Municipal Workflow
1. **Overview Dashboard (`/app/overview`):** Inspect total parcels, recorded roll totals (`assessable_count`), estimated totals (`member2-v1.0`), comparable net difference (`Comp. delta`), Potential Additional Tax (summed strictly across `Under-assessed` rows), Ward charts, and spatial preview points. Click any ward bar or status link to drill into filtered parcel views.
2. **GIS Intelligence Workspace (`/app/gis`):**
   - Search by Property ID (`P0001`) or Ward, filter by audit status/type, and click circular status clusters (`#0D9488` Matched, `#E11D48` Under-assessed, `#D97706` Over-assessed, `#475569` Missing data) to zoom into individual pins.
   - Toggle `Heatmap` (`Discrepancy Halos (Visual)`) or `Ward Centroids (No Boundaries)` inside `Layers`. Note: Halos and centroids are analytical summaries derived from parcel coordinates, not official municipal parcel or ward boundary polygons.
   - Select any pin to open the floating parcel inspector with direct cross-links to `Tax Studio` and `Audit Queue`.
3. **Property Records (`/app/properties`):** Search, sort columns, filter by ward/category/status, export filtered records, or click any row for full parcel geometry and Member 2 breakdown drawer.
4. **Tax Assessment Studio (`/app/assessments`):** Inspect the step-by-step calculation parameters (`built_up_area_sqft`, base rate, construction multiplier, age depreciation capped at 25.0%) returned directly from the Python engine. Administrators and Assessors can run assessments with configured tolerance (`Tol %`).
5. **Audit Intelligence Centre (`/app/audit`):** Review automated Member 2 audit classifications (`audit_status`, `audit_priority`, `audit_reason`) alongside separate human verification statuses (`Unreviewed`, `Verified`, `Disputed`, `Resolved`). Export filtered findings cleanly via `Export Audit Report` (with spreadsheet formula neutralization).
6. **Data Management (`/app/data`, Administrator only):** Select or drop a `.csv` file, run non-destructive `Validate Schema (Dry Run)` to inspect duplicates/missing fields/invalid GPS coordinates, then click `Commit Validated Dataset` to persist transactionally through Member 2's Python pipeline.
7. **Settings & Profile (`/app/settings`):** Rotate your Argon2id password, customize UI accessibility preferences (`Reduce Motion`, `High-Contrast Map Markers`, `Compact Table Row Density`, `Collapsed Sidebar by Default`), and (as Administrator) provision/manage staff accounts and review recent operational activity logs.
