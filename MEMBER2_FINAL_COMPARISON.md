# CIVIC ATLAS — Final Member 2 Package Technical Reconciliation (`CIVIC_ATLAS_MEMBER2_FINAL`)

**Date:** 2026-12-16  
**Branch:** `member1-app` (`3f3ad9c`, `v0.2.0-creative-frontend`)  
**Status:** **RECONCILED — PENDING METHODOLOGY APPROVAL** (Active database, production engine `backend/app/assessment_engine/`, and Member 2 files remain untouched)  
**Reference Locations:**
- **Original Approved Package (Active):** [member2_integration/extracted/](file:///d:/PROJECTS/member%201%20seeemiii/member2_integration/extracted/)
- **Final Package (Inspected Untouched):** [member2_integration/final_reference/](file:///d:/PROJECTS/member%201%20seeemiii/member2_integration/final_reference/)

---

## 1. Executive Summary

All 12 files in `CIVIC_ATLAS_MEMBER2_FINAL` were extracted cleanly to `member2_integration/final_reference/` and independently verified against Python `3.14.2`. While `final_reference/test_engine.py` passes (`7/7` in `0.035s`) and `data_preprocessing.py` adds valuable non-destructive data-quality flags (`missing_id_flag`, `duplicate_id_flag`, `invalid_area_flag`, `invalid_age_flag`, `invalid_coordinates_flag`, `missing_tax_flag`, `invalid_tax_flag`, `invalid_category_flag`), executing `final_reference/*.py` introduces **5 breaking divergences** relative to `methodology.md`, `final_reference/final_audit_results.csv`, `final_reference/MEMBER2_INTEGRATION_GUIDE.md`, and the approved CIVIC ATLAS API contract.

> **Recommendation:** **Do NOT drop `final_reference/*.py` directly into `backend/app/assessment_engine/` without reconciling Findings B, C, D, and E.** Instead, retain the approved formula `(Estimated Tax - Recorded Tax) / Estimated Tax * 100`, adopt `final_reference/data_preprocessing.py` quality diagnostics as non-destructive enrichment flags (keeping duplicate/blank ID guards in `adapter.py`), and keep financial aggregates cleanly separated by population coverage.

---

## 2. Engine & Package Comparison Matrix

| Dimension | Original Engine (`extracted/`) | Final Delivered Scripts (`final_reference/*.py`) | Final Exported CSV (`final_audit_results.csv`) |
| :--- | :--- | :--- | :--- |
| **Output Shape** | `500 × 23` | `500 × 28` | `500 × 23` (matches `extracted/` schema, not new scripts!) |
| **Duplicate Policy** | Drops duplicates (`keep="first"`) | Flags `duplicate_id_flag` without dropping rows | No duplicates in `raw_properties.csv` (`500` unique IDs) |
| **Missing Data Count** | `183` (in old roll) | `19` (in `raw_properties.csv`) | `19` |
| **Tax Formula** | `built_up * rate * mult * (1 - dep)` (`.round(2)`) | Same formula (unrounded float64) | Same formula (`.round(2)`) |
| **Missing `recorded_tax` Tax Estimate** | Nulled (`estimated_tax = NaN`) | **Computed** (`estimated_tax` finite on all `500` rows) | Nulled (`19` rows have `NaN` `estimated_tax`) |
| **Discrepancy % Formula** | `(est - rec) / est * 100` (signed) | `abs(est - rec) / abs(rec) * 100` (unsigned!) | `(est - rec) / est * 100` (signed!) |
| **`recorded_tax == 0` Handling** | Assessable (`100% Under-assessed / High`) | **Treated as `Missing data`** (`recorded > 0` guard) | Not present in 500 rows, methodology allows `>= 0` |
| **Priority Column & Labels** | `audit_priority` (`High`, `Medium`, `Low`, `Needs Verification`, `None`) + `audit_reason` | `priority` (`High`, `Medium`, `Low`, `None` — **omits `Needs Verification` & `audit_reason`**) | `audit_priority` (`None: 341`, `High: 140`, `Needs Verification: 19`) + `audit_reason` |
| **Breakdown Output Columns** | `tax_rate`, `construction_multiplier`, `depreciation_percentage`, `missing_data_flag` | **Omitted** from `calculate_tax` return DataFrame | Present (`23`-column schema) |

---

## 3. Root Causes of All Findings (A–G)

### A. Dataset Structure (`13` vs `21` vs `23` vs `28` Columns)
- `raw_properties.csv` and `generated_properties.csv`: **`500 × 13`** input schema.
- `final_reference/processed_properties.csv`: **`500 × 21`** — exported before `invalid_category_flag` was added to `data_preprocessing.py` (live `preprocess_data(raw_df)` emits **`22`** columns).
- `final_reference/final_audit_results.csv`: **`500 × 23`** — exported from the **earlier engine pipeline** (matching `extracted/`'s 23 columns and `methodology.md`), **not** from `final_reference/{data_preprocessing,tax_engine,audit_engine}.py`.
- Live execution of `final_reference/*.py`: emits **`500 × 28`** (`9` preprocessing/quality flags + `estimated_tax` + `invalid_estimated_tax_flag` + `tax_difference` + `discrepancy_percentage` + `audit_status` + `priority`).

### B. Audit Percentage Formula Divergence
- **Approved `methodology.md` (§7):** `Discrepancy % = (Estimated Tax - Recorded Tax) / Estimated Tax * 100`
  - Signed (`+` under-assessed, `-` over-assessed), bounded (`+100%` when `recorded_tax == 0`), and aligned with `generate_dataset.py` where Under-assessed (`recorded = 0.70 * est` → `+30.0%`) and Over-assessed (`recorded = 1.30 * est` → `-30.0%`) are both `|30%| > 25%` (`High`).
- **New `final_reference/audit_engine.py` (lines 39–42):** `discrepancy_percentage = (abs(est - rec) / abs(recorded)) * 100`
  - **Consequence 1 (Sign Loss):** Destroys sign distinction between Under-assessed and Over-assessed percentages (`+` always).
  - **Consequence 2 (Asymmetric Distortion):** Turns `-30.0%` Over-assessed (`1.30 * est`) into `0.30 / 1.30 * 100 = 23.08%`, silently downgrading all 50 Over-assessed rows from `High` to `Medium`, while inflating `+30.0%` Under-assessed (`0.70 * est`) to `42.86%`.
  - **Consequence 3 (`recorded_tax == 0` Bug):** Because `recorded.abs().replace(0, np.nan)` and `valid = ... & (recorded > 0)` reject `0`, parcels paying `₹0` are misclassified as `Missing data` instead of `Under-assessed (High)`.

### C. Priority Inconsistency (`341 / 140 / 19` vs `360 / 90 / 50`)
Cross-tabulation of live `final_reference` outputs explains 100% of the shift (`69` rows differ from `final_audit_results.csv`):
1. **`Needs Verification` Omitted (`19` rows shifted to `"None"`):** `audit_engine.py` initializes `priority = "None"` and never assigns `"Needs Verification"` when `audit_status == "Missing data"` (`341 Matched + 19 Missing data = 360 None`).
2. **Denominator Shift (`50` Over-assessed rows shifted from `"High"` to `"Medium"`):** Using `|recorded|` turned `1.30×` over-assessments into `23.08%` (`10 < 23.08 <= 25`), leaving `High = 90` and `Medium = 50` instead of `High = 140`.
3. **Custom Tolerance Contradiction (`audit_engine.py` lines 86–94):** Priority rules check `valid & (discrepancy_percentage > 10)` and `> 25` *without* checking `under_assessed | over_assessed`. Running with `tolerance_percentage = 15.0` on a `12%` record classifies `audit_status = "Matched"` while assigning `priority = "Medium"`.
4. **Strict `>` vs `>=` Boundaries:** `audit_engine.py` uses `> 10` and `> 25` instead of `methodology.md`'s `>= 10` and `>= 25`.

### D. Output Column Compatibility
Running `final_reference/*.py` directly drops 6 existing API/UI fields required by Tax Assessment Studio, Property Records, and Audit Centre:
- Missing from `calculate_tax`: `tax_rate`, `construction_multiplier`, `depreciation_percentage` (decimal fraction), `missing_data_flag`.
- Renamed/missing from `detect_discrepancies`: `priority` instead of `audit_priority`, and `audit_reason` omitted.

### E. Financial Aggregate Population Differences (`₹2,626,278.41` / `₹2,700,943.51` / `₹2,798,365.77`)
Verified exact root cause on `raw_properties.csv` (`500` rows: `481` with valid `recorded_tax`, `19` missing `recorded_tax`):
- **Recorded Tax Sum (`481` comparable rows):** **`₹2,626,278.41`** (identical in both CSV and live scripts).
- **Comparable Estimated Tax Sum (`481` comparable rows):** **`₹2,700,943.51`** (2dp-rounded per row in `final_audit_results.csv`; `₹2,700,943.53` unrounded in live scripts — `$0.02` rounding variance).
- **All Valid Estimated Tax Sum (`500` rows):** **`₹2,798,365.77`** in live `final_reference/tax_engine.py`, because `tax_engine.py` now computes `estimated_tax` even when `recorded_tax` is `NaN` (`19` unrecorded rows = **`₹97,422.24`**).
- **Exact Identity:** `₹2,700,943.53 + ₹97,422.24 = ₹2,798,365.77`. Subtracting `₹2,798,365.77 - ₹2,626,278.41 = ₹172,087.36` mixes `500` rows with `481` rows; the true **net comparable tax difference** across matched pairs is **`₹74,665.12`** (`₹74,665.10` in CSV), and **potential additional tax** (`Under-assessed`, `90` rows) is **`₹159,560.45`** (`₹159,560.48` rounded per row).

### F. Dataset Reproducibility (`generate_dataset.py` vs `raw_properties.csv`)
- `raw_properties.csv.equals(generated_properties.csv)` is **`True`**.
- Executing `generate_dataset()` on Windows Python `3.14.2` / NumPy `2.5.5` yields exact **0.0 numerical difference** across all 500 rows and 13 columns (`max_diff = 0.0` on floats; bit-for-bit identical values), yet `raw_df.equals(repro_df)` returns **`False`** strictly because Windows NumPy `np.random.randint()` produces **`int32`** (Win64 LLP64 C `long`) on `ward_no`, `area_sqft`, `built_up_area_sqft`, `land_area_sqft`, and `building_age`, whereas `pd.read_csv()` (and Colab Linux) yields **`int64`**. Casting those 5 integer columns to `int64` produces `raw_df.equals(...) == True`.
- *Note on `generate_dataset.py` structure:* The file intentionally preserves a duplicate scenario-generation block from Colab (lines 51–149) so the final RNG stream matches `raw_properties.csv`.

### G. Validation Improvements & Gaps (`data_preprocessing.py`)
Verified across 15 edge cases (`test_member2_final_reconciliation.py`):
- **Strengths:** Cleanly isolates `invalid_coordinates_flag` (`data_quality_issue` stays `False` when only coords are invalid!), flags `missing_id_flag`, `duplicate_id_flag`, `invalid_area_flag`, `invalid_age_flag`, `missing_tax_flag`, `invalid_tax_flag`, and `invalid_category_flag`, and checks `np.isfinite` cleanly against `±inf`.
- **Gaps Requiring Adapter Guards:**
  1. `duplicate_id_flag` & `missing_id_flag` rows are kept in the DataFrame and still assigned `audit_status = "Matched"` if numeric tax fields match — SQLite ingestion requires deduplication/rejection before `UNIQUE NOT NULL` `property_id` insert.
  2. `invalid_area_flag` checks `area_sqft` & `land_area_sqft` too, so `land_area_sqft <= 0` flags `data_quality_issue = True` even when `built_up_area_sqft` (the tax area) is valid.
  3. `invalid_category_flag` requires `usage_type` to belong strictly to `{"Residential", "Commercial", "Industrial"}` (rejecting `"Self-Occupied"` / `"Rented"` in custom CSV uploads).
  4. `audit_engine.py` computes `discrepancy_percentage` before masking `invalid_tax_flag`, leaving huge bogus numbers (e.g. `2380.0%`) on negative `recorded_tax` rows despite `audit_status = "Missing data"`.

---

## 4. Proposed Final Methodology & Compatibility Plan (Pending Approval)

1. **Retain Approved Audit Formula:** Keep `Discrepancy % = (Estimated Tax - Recorded Tax) / Estimated Tax * 100` (signed, `>= 0` recorded tax allowed, `>= 10%` Medium / `>= 25%` High, `Needs Verification` for `Missing data`, `"None"` strictly for `Matched`) unless Member 2 explicitly confirms switching to `|recorded|` with unsigned percentages.
2. **Expose Separate Financial Coverage Fields:** Add explicit `estimated_tax_all_valid_sum` and `unrecorded_roll_estimated_tax_sum` alongside comparable `recorded_tax_sum`, `estimated_tax_sum` (comparable), `net_tax_difference` (`comparable`), and `potential_additional_tax` (`Under-assessed`) so no mixed-population subtraction ever occurs.
3. **Compatibility Adapter (`backend/app/assessment_engine/adapter.py`):**
   - Continue exposing `tax_rate`, `construction_multiplier`, `depreciation_percentage`, `missing_data_flag`, `audit_priority`, `audit_reason`, and `gis_valid`.
   - Adopt `final_reference/data_preprocessing.py`'s fine-grained boolean flags (`duplicate_id_flag`, `invalid_area_flag`, `invalid_age_flag`, `invalid_category_flag`, `invalid_tax_flag`, `invalid_coordinates_flag`, `data_quality_issue`) cleanly into `/api/data/validate` & property metadata.
4. **Safe Migration & Verification Preservation Strategy:**
   - Replace active dataset ONLY after explicit user sign-off using a pre-migration hot SQLite backup (`data/private/civic_atlas_v0.2.0-creative-frontend.db` already created).
   - Never link existing `audit_findings.verification_status` / `assessor_notes` by integer row ID; only carry forward notes when matching `property_id` AND dataset lineage matches, otherwise reset `verification_status = "Unreviewed"` (verified in `test_temporary_database_final_dataset_dry_run_and_verification_isolation`).
   - **Rollback:** Restore `backend/civic_atlas.db` from `data/private/civic_atlas_v0.2.0-creative-frontend.db` and keep `git checkout v0.2.0-creative-frontend` clean.

---

## 5. Questions Requiring Confirmation from Member 2 / Team
1. Was changing `discrepancy_percentage` to unsigned `|est - rec| / |rec| * 100` intentional, or was `methodology.md`'s `(est - rec) / est * 100` (which matches `final_audit_results.csv`'s `High: 140` classification) the intended final formula?
2. Should `Needs Verification` remain the official priority for `Missing data` rows (as in `MEMBER2_INTEGRATION_GUIDE.md` & `final_audit_results.csv`) instead of `"None"` in `audit_engine.py`?
3. Should `recorded_tax == 0` remain assessable (`100% Under-assessed`, tax evasion flag) rather than `"Missing data"`?
4. Should custom CSV uploads allow `usage_type` values like `"Self-Occupied"` / `"Rented"` without setting `invalid_category_flag = True`?
5. Should the dashboard track `estimated_tax` on the `19` missing-`recorded_tax` properties separately (`Unbilled / Unrecorded Estimated Roll: ₹97,422.24`) while preserving `Comparable Estimated Tax: ₹2,700,943.51`?
