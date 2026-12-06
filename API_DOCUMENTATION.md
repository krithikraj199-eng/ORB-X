# CIVIC ATLAS — Backend API Documentation (`/api`)

All endpoints return strict JSON (`NaN`/`Infinity` converted to `null`) except `/api/audit/export` (`text/csv`).

## 1. Health & Readiness
- **`GET /api/health`**
  - Verifies SQLite connectivity, active property count, distinct wards, `gis_valid_count`, `assessment_engine_mode: "member2_live"`, `engine_version`, and `methodology_version`.

## 2. Dashboard Analytics
- **`GET /api/dashboard/summary`**
  - Returns authoritative KPI totals computed directly from Member 2 outputs (`total_properties`, `total_wards`, `assessable_count`, `missing_data_count`, `discrepancy_flag_count`, `recorded_tax_sum`, `estimated_tax_sum`, `net_tax_difference`, `potential_additional_tax`), `status_counts`, `priority_counts`, `property_type_breakdown`, `ward_breakdown`, and `latest_run` metadata.

## 3. GIS Intelligence
- **`GET /api/gis/properties`**
  - Query params: `search`, `ward`, `property_type`, `audit_status`, `audit_priority`.
  - Returns only `gis_valid=true` markers, geographic `bounds`, and `excluded_invalid_gis_count`.

## 4. Property Records Registry
- **`GET /api/properties`**
  - Query params: `search`, `ward`, `property_type`, `audit_status`, `audit_priority`, `verification_status`, `gis_valid`, `sort_by`, `sort_dir`, `page`, `page_size` (1–500).
- **`GET /api/properties/{property_id}`**
  - Returns full 23-column Member 2 attributes + `gis_valid` + human verification metadata, or `404 PROPERTY_NOT_FOUND`.

## 5. Tax Assessment Studio
- **`GET /api/assessment/results`**
  - Returns `latest_run`, active `tax_config` (`TAX_CONFIG`), and paginated property formula outputs.
- **`POST /api/assessment/run`**
  - Body: `{ "tolerance_percentage": 5.0, "config_override": { ... } }`.
  - Executes `preprocess_data -> calculate_tax -> detect_discrepancies` across persisted records while preserving existing human verification notes.

## 6. Audit Intelligence Centre
- **`GET /api/audit/results`**
  - Returns paginated audit queue plus `status_counts`, `priority_counts`, and `verification_counts`.
- **`PATCH /api/audit/{audit_id}/verification`**
  - Body: `{ "verification_status": "Verified" | "Unreviewed" | "Disputed" | "Resolved", "assessor_notes": "...", "verified_by": "..." }`.
  - Updates human assessor verification without altering Member 2 `audit_status`.
- **`GET /api/audit/export`**
  - Streams filtered audit findings as `civic_atlas_audit_export.csv`.

## 7. Dataset Management
- **`POST /api/data/validate`**
  - Multipart CSV upload dry-run returning `DataValidationResponse` (`valid`, deduplication metrics, missing columns, numeric coercion warnings, `invalid_gis_count`, summary preview).
- **`POST /api/data/upload`**
  - Validates and commits a `.csv` dataset cleanly in a DB transaction (`422 DATASET_VALIDATION_FAILED` on invalid schema without modifying existing data).
- **`GET /api/data/history`**
  - Returns import audit history (`DatasetImportHistory`).
