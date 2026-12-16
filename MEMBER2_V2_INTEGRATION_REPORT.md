# CIVIC ATLAS — Member 2 Final V2 Integration Report (Cutover Complete)

**Date:** 2026-12-16  
**Branch:** `member1-app`  
**Active Engine:** `member2-v2.0` (`2026.2-tn-demo-v2`, active on `backend/civic_atlas.db`, `run_id=run-01e8c82866e7`)  
**Rollback Engine Preserved:** `member2-v1.0` (`CIVIC_ATLAS_ENGINE_VERSION=member2-v1.0`, pre-cutover backup at `data/private/civic_atlas_pre_v2_cutover.db`)

---

## 1. Delivered V2 Package Verification (`CIVIC_ATLAS_MEMBER2_FINAL_V2 (1)`)
All **13 expected files** verified present in `member2_integration/extracted/CIVIC_ATLAS_MEMBER2_FINAL_V2 (1)/`:
`CHANGELOG.md`, `MEMBER2_INTEGRATION_GUIDE.md`, `audit_engine.py`, `data_preprocessing.py`, `final_audit_results.csv`, `generate_dataset.py`, `generated_properties.csv`, `methodology.md`, `processed_properties.csv`, `raw_properties.csv`, `requirements.txt`, `tax_engine.py`, `test_engine.py`.

Core V2 modules were copied byte-identically into [backend/app/assessment_engine/v2/](file:///d:/PROJECTS/member%201%20seeemiii/backend/app/assessment_engine/v2/__init__.py) and activated as default through [adapter.py](file:///d:/PROJECTS/member%201%20seeemiii/backend/app/assessment_engine/adapter.py), while preserving `member2-v1.0` selectable via `CIVIC_ATLAS_ENGINE_VERSION=member2-v1.0` for controlled rollback.

### Pre-Cutover Source SHA-256 Verification
Verified `raw_properties.csv` SHA-256 (`7484A5485BC1E1BE8F469C90606C2B9920E696A7822E94D670A543874729173F`, exact match with tracked `member2_integration/final_reference/raw_properties.csv`), plus checksums of `tax_engine.py`, `audit_engine.py`, `data_preprocessing.py`, and `test_engine.py` before running [migrate_v2.py](file:///d:/PROJECTS/member%201%20seeemiii/backend/app/migrate_v2.py).

---

## 2. Supplied & Supplementary Test Results
1. **All 29 Supplied Member 2 V2 Tests (`python -m unittest test_engine -v`):** **`29 passed, 0 failed`** in `0.153 s`.
2. **Backend Integrated Regression + Security + Cutover + Rollback Suite (`pytest -v`):** **`29 passed, 0 failed`** (`1` Starlette `httpx2` warning) in `24.01 s`, including `test_active_production_database_v2_cutover_verified` and `test_rollback_from_v2_to_v1_via_env_and_backup`.
3. **Resolutions Verified vs Earlier V1 Reference Reconciliation:**
   - **Signed Discrepancy Formula:** Restored to `((Estimated Tax - Recorded Tax) / Estimated Tax) × 100`.
   - **Priority & Status Consistency:** `Matched` (`341`) -> `None`; `Under-assessed` (`90`) + `Over-assessed` (`50`) -> `High` (`140`); `Missing data` (`19`) -> `Needs Verification`. Exact match with `final_audit_results.csv`.
   - **Calculation Breakdown Fields Preserved:** `tax_rate`, `construction_multiplier`, `depreciation_percentage`, `estimated_tax`, `tax_difference`, `discrepancy_percentage`, `audit_status`, `audit_reason`, and `audit_priority` all returned cleanly.
   - **Floating-Point Boundary Protection:** Added `BOUNDARY_EPSILON = 1e-9` guard inside `adapter.py` so IEEE-754 rounding near exact boundaries (e.g. `5.000000000000005%` on `57.0` vs `54.15`) snaps cleanly to `Matched` / `None`, and near `10%` / `25%` assigns consistent priority.
   - **Non-Finite & Invalid Input Protection:** Infinite/NaN/non-positive estimates or invalid areas/ages/categories coerce cleanly to JSON-safe `None` / `Missing data` with strict `allow_nan=False` serialization.

---

## 3. Verified Active V2 Database & Pipeline Metrics (`backend/civic_atlas.db`)

| Metric | Expected Prompt Value | Live Staged Pipeline Result | Match |
| :--- | :--- | :--- | :---: |
| Total Properties | `500` | **`500`** | Exact |
| Matched / Under / Over / Missing | `341 / 90 / 50 / 19` | **`341 / 90 / 50 / 19`** | Exact |
| High Priority / Needs Verification | `140 / 19` | **`140 / 19`** | Exact |
| Valid Comparisons (`assessable_count`) | `481` | **`481`** | Exact |
| Recorded Tax Sum | `₹2,626,278.41` | **`₹2,626,278.41`** | Exact |
| All Valid Estimated Tax (`estimated_tax_sum`) | `₹2,798,365.77` | **`₹2,798,365.77`** | Exact |
| Comparable Estimated Tax (`comparable_estimated_tax_sum`) | `₹2,700,943.53` | **`₹2,700,943.53`** | Exact |
| Missing Recorded Estimate (`missing_recorded_estimated_tax_sum`) | `₹97,422.24` | **`₹97,422.24`** | Exact |
| Net Comparable Tax Difference (`assessable_net_tax_difference`) | `₹74,665.12` | **`₹74,665.12`** | Exact |
| Potential Additional Tax (`potential_additional_tax`) | `₹159,560.45` | **`₹159,560.45`** | Exact |

---

## 4. Transactional Cutover, Rollback & Playwright Verification
- **Pre-Cutover Hot Backup & Archive:** Created `data/private/civic_atlas_pre_v2_cutover.db` (`PRAGMA integrity_check = ok`, `500` V1 rows, `staff_users=1`, `user_sessions=2`, `login_attempts=4`, `activity_logs=4`, `0` non-empty V1 assessor notes) and archived V1 snapshots in `data/private/v1_archive_pre_cutover/`.
- **Controlled Transactional Cutover ([migrate_v2.py](file:///d:/PROJECTS/member%201%20seeemiii/backend/app/migrate_v2.py)):** Executed inside SQLite `BEGIN IMMEDIATE` transaction (`run_id=run-01e8c82866e7`, `Properties=500`, `AssessmentResults=500`, `AuditFindings=500` all `Unreviewed` with `0` notes, `ImportHistory=2`, preserved `staff_users=1`, `user_sessions=2`, `login_attempts=4`, and logged `migration.v2_cutover` -> `activity_logs=5`).
- **Post-Cutover Hot Backup & Restart Persistence:** Verified live `uvicorn` restart reports `engine_version="member2-v2.0"`, `methodology_version="2026.2-tn-demo-v2"`, `property_count=500`; created `data/private/civic_atlas_v0.6.0-final-integrated.db` (`PRAGMA integrity_check = ok`, `rec_sum=2626278.41`, `est_sum=2798365.77`).
- **Rollback Verification (`test_rollback_from_v2_to_v1_via_env_and_backup`):** Verified on an isolated copy of `civic_atlas_pre_v2_cutover.db` with `CIVIC_ATLAS_ENGINE_VERSION=member2-v1.0` that `/api/health` restores `member2-v1.0` (`2026.1-tn-demo`) and `/api/dashboard/summary` returns V1 totals (`assessable_count=317`, `recorded_tax_sum=1509954.45`, `estimated_tax_sum=1550076.13`, `potential_additional_tax=90612.39`).
- **Playwright 9-Screen Active V2 Verification (Isolated Hot Clone):** Verified `/` through `/app/settings` across `1440×900`, `768×1024`, and `390×844` (`0` page errors, `0` console errors, `0` unexpected HTTP errors, `0 px` horizontal overflow), GIS `500` plotted markers, authenticated CSV export (`91` lines), and CSV dry-run validation (`valid=true`, `500` rows).
- **Python 3.14.2 Compatibility:** Verified clean execution in Windows `.venv`.
