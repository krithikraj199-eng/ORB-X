# CIVIC ATLAS — Member 2 Engine Integration Guide

## 1. Overview
Member 2's Python tax assessment and discrepancy detection package is integrated directly into the FastAPI backend (`backend/app/assessment_engine/`) without modifying or duplicating Member 2's core business logic.

## 2. Package & Adapter Architecture
- **Unmodified Reference Package:** `member2_integration/extracted/`
  - `data_preprocessing.py`
  - `tax_engine.py`
  - `audit_engine.py`
  - `processed_properties.csv` (500 demonstration records across 20 wards)
  - `requirements.txt`
  - `methodology.md`
- **Live Backend Engine Modules:** `backend/app/assessment_engine/`
  - `data_preprocessing.py`, `tax_engine.py`, `audit_engine.py` (verbatim copies)
  - `adapter.py` (`ENGINE_VERSION = "member2-v1.0"`, `METHODOLOGY_VERSION = "2026.1-tn-demo"`)

## 3. Pipeline Execution Order
`adapter.py` runs `run_member2_pipeline(...)`:
1. `preprocess_data(work_df)` — drops duplicate `property_id` (`keep="first"`), coerces numeric fields, title-cases category/type text, clears out-of-range latitude/longitude to `NaN`, and sets `missing_data_flag`.
2. `calculate_tax(processed_df, config=active_config)` — applies `TAX_CONFIG` (`base_rates`: Residential `2.00`, Commercial `4.00`, Industrial `3.00`; `construction_multipliers`: Rcc `1.20`, Tiled `1.00`, Temporary `0.70`; `annual_depreciation`: `0.005`, `maximum_depreciation`: `0.25`) using `built_up_area_sqft`.
3. `detect_discrepancies(assessed_df, tolerance_percentage=5.0)` — calculates `tax_difference`, `discrepancy_percentage`, `audit_status`, `audit_reason`, and `audit_priority`.

## 4. Boundary & Safety Guards in `adapter.py`
- **Strict CSV `None` Token Handling:** `read_member2_csv` uses `keep_default_na=False` with explicit `CSV_NA_VALUES` so `"None"` in `audit_priority` is not coerced to `NaN`.
- **Separate GIS Validity (`gis_valid`):** Out-of-range or missing coordinates are tracked via `gis_valid` and excluded from `/api/gis/properties` markers while retaining valid tax assessments in tabular views.
- **Zero / Non-Positive `estimated_tax` Guard:** Prevents division-by-zero leaving rows marked `Matched`; classifies as `Missing data` / `Needs Verification`.
- **Custom Tolerance Priority Alignment:** Ensures `Matched` records always carry `audit_priority = "None"` and flagged discrepancies never carry `"None"`.
- **JSON Safety (`to_json_safe`):** Converts all `NaN`, `pd.NA`, `Infinity`, `-Infinity`, and NumPy scalars into JSON-safe native Python types (`None`, `int`, `float`, `bool`, `str`).
- **Decoupled Human Verification:** Assessor reviews (`verification_status`: `Unreviewed`, `Verified`, `Disputed`, `Resolved`, plus `assessor_notes`) live separately from `audit_status` and persist across engine recalculation runs.
