# CIVIC ATLAS — Member 2 Integration Test Report

**Date:** 2026-12-05  
**Branch:** `member1-app`  
**Environment:** Windows, `.venv` Python `3.14.2`, Node `v24.13.0` / `npm 11.6.2`

## 1. Automated Backend Verification (`pytest`)
Command executed after final edits:
```powershell
& "d:\PROJECTS\member 1 seeemiii\.venv\Scripts\python.exe" -m pytest -v
```
**Result:** **12 passed, 0 failed** (1 Starlette `httpx2` deprecation warning in `testclient.py`) in **5.58s**.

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

## 2. Frontend Build & Lint Verification
Commands executed in `frontend/` after final edits:
- `npm run build` (`tsc -b && vite build`): **0 errors** (`3501 modules transformed`, built in `1.37s`; note non-blocking bundle size chunk warning `1,172.87 kB` due to Recharts + Leaflet).
- `npm run lint` (`oxlint`): **0 errors**, `6` non-blocking React compiler / fast-refresh warnings across 32 files.

## 3. Live Browser & Chrome DevTools Verification (`127.0.0.1:5173`)
Verified across `1440px` desktop and `390px` mobile viewports with hard reload (`ignoreCache: true`):
- **Console errors:** `0` across `/app/overview`, `/app/gis`, `/app/properties`, `/app/assessments`, `/app/audit`, `/app/data`.
- **Failed network requests:** `0` across all routes.
- **DevTools issues after final fix:** `0` on `/app/gis`, `/app/properties`, `/app/audit`, `/app/overview`.
- **Visual & Interactive Checks:**
  - `/app/overview`: All KPIs (`500`, `20`, `317`, `94`, `₹90,612.39`), Recharts ward bar chart (`W1`–`W20`), audit donut chart, and category breakdown table render cleanly with zero mobile horizontal overflow (`scrollWidth = 391 <= innerWidth = 391`).
  - `/app/gis`: Fixed initial CARTO watermark tile issue by switching default tiles to OpenStreetMap (`24/24` tiles HTTP `200`, `naturalWidth > 0`, crisp street detail, no `"API KEY REQUIRED"` watermark); all `500` markers plotted; marker `P0001` popup and inspector drawer verified.
  - `/app/properties`: Search (`P0001`), table sorting/filtering, and property detail calculation drawer (`Built-Up Tax Area: 2,336 sqft`, `Age Depreciation: 4.5% (9 yrs)`, `Estimated Tax: ₹3,123.23`) verified.
  - `/app/assessments` & `/app/audit` & `/app/data`: Verified `TAX_CONFIG` display, `Assessor Verification` drawer (`P0005`), and dataset import audit history (`processed_properties.csv`, `500 / 500`).
