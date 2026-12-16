# CIVIC ATLAS — Member 2 Integration Test Report

**Date:** 2026-12-05  
**Branch:** `member1-app`  
**Environment:** Windows, `.venv` Python `3.14.2`, Node `v24.13.0` / `npm 11.6.2`

## 1. Automated Backend Verification (`pytest`)
Command executed after final edits:
```powershell
& "d:\PROJECTS\member 1 seeemiii\.venv\Scripts\python.exe" -m pytest -v
```
**Result:** **18 passed, 0 failed** (1 Starlette `httpx2` deprecation warning in `testclient.py`) in **8.22s**.

### Verified Assertions & Metrics
- **500-Row Column Parity (`test_exact_500_row_column_parity_and_summary_metrics`):**
  - Exact match across all 500 records and 23 output columns between `processed_properties.csv` and live `preprocess_data -> calculate_tax -> detect_discrepancies`.
  - Summary KPIs verified: `total_properties = 500`, `total_wards = 20`, `assessable_count = 317`, `missing_data_count = 183`, `discrepancy_flag_count = 94`, `matched_count = 223`, `under_assessed_count = 59`, `over_assessed_count = 35`, `recorded_tax_sum = 1509954.45`, `estimated_tax_sum = 1550076.13`, `net_tax_difference = 40121.68`, `potential_additional_tax = 90612.39`.
  - Property types: `Residential: 327`, `Commercial: 118`, `Industrial: 55`; Priorities: `High: 94`, `Medium: 0`, `Low: 0`, `Needs Verification: 183`, `None: 223`.
- **Formula & Boundary Coverage (`test_member2_engine.py`):**
  - Verified `built_up_area_sqft` usage (ignoring `area_sqft`), `TAX_CONFIG` rates (`2.00` / `4.00` / `3.00`), multipliers (`1.20` / `1.00` / `0.70`), and `maximum_depreciation = 0.25`.
  - Verified `recorded_tax == 0` (assessable), negative `recorded_tax` (`Missing data`), `built_up_area_sqft <= 0`, `building_age < 0`, unknown `property_type`, out-of-range coordinates (`lat = 145.0` -> `gis_valid = False` while tax still assessed), duplicate IDs (`keep="first"`), missing required columns (`valid = False`), blank ID rejection (`DatasetValidationError`), and custom `tolerance_percentage = 15.0` keeping `Matched` priority `"None"`.
- **API & Persistence Coverage (`test_api_integration.py`, `test_foundation.py`):**
  - Verified `/api/health`, `/api/properties`, `/api/properties/{property_id}` (`P0001` & `404`), `/api/dashboard/summary`, `/api/gis/properties`, `/api/assessment/run`, `/api/audit/results`, `PATCH /api/audit/{audit_id}/verification` (decoupled from `audit_status` and preserved across re-assessment), `/api/audit/export` (`text/csv`, 60 lines for 59 `Under-assessed` rows), and `/api/data/validate` + `/api/data/upload` + `/api/data/history`.
  - Verified strict JSON `allow_nan=False` serialization across full 500-row payloads.
- **Final Package Reconciliation & Guardrail Suite (`test_member2_final_reconciliation.py`):**
  - Verified the `final_reference/` unittest suite, dataset shape/reproducibility variances, discrepancy/priority divergences documented in `MEMBER2_FINAL_COMPARISON.md`, temporary-database CSV upload & verification isolation, and `test_active_production_database_preserved_untouched` confirming `backend/civic_atlas.db` retains `500` properties and `SUM(estimated_tax) == 1550076.13`.

## 2. Frontend Build & Lint Verification (Phase 3 Checkpoint)
Commands executed in `frontend/` after final edits:
- `npm run build` (`tsc -b && vite build`): **0 errors**, **0 chunk warnings** (`3516 modules transformed`, built in `1.33s`; main entry `index-BK1FTrVz.js` = `348.00 kB` / `114.89 kB` gzip).
- `npm run lint` (`oxlint`): **0 errors**, **2** generated shadcn export warnings (`buttonVariants`, `badgeVariants`) across `38` files in `93ms`.

## 3. Live Browser & Playwright E2E Verification (`127.0.0.1:5173`)
Verified across all 9 routes at `1440×900` desktop and `390×844` mobile (`reduced_motion="reduce"`):
- **Console errors / page errors / failed local requests:** `0` across all 9 routes.
- **Responsive Overflow:** `0 px` horizontal overflow on desktop and mobile (`390×844`).
- **Interactive Workflows Verified Live:**
  - `/app/gis`: Cluster bubble click expansion (`36 -> 0` clusters on zoom-in), `Heatmap` discrepancy halo & `Layers` (`Ward Centroids (No Boundaries)`, `Light Canvas`), `Fullscreen Map` trigger, `P0001` search zoom & inspector cross-navigation (`Tax Studio`).
  - `/app/overview`: `Under-assessed` click-through filter to `/app/properties?audit_status=Under-assessed`.
  - `/app/assessments`: `P0001` `Base Rate` & `Construction Multiplier` calculation breakdown.
  - `/app/audit`: Assessor verification save & clean restore roundtrip (`PATCH /api/audit/{audit_id}/verification`) + HTTP 200 `text/csv` report export.
  - `/app/data`: Safe CSV schema dry-run validation (`POST /api/data/validate`) leaving active DB untouched.
  - `/app/settings`: `Compact Table Row Density` persistence across reload in `localStorage`.
  - `/`: Keyboard `Tab` focus and `prefers-reduced-motion` immediate hero `opacity: 1` rendering.
