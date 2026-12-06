# CIVIC ATLAS — Member 2 Data Contract (`processed_properties.csv` / JSON API)

## 1. Input Fields (`RAW_INPUT_COLUMNS`)

| Column | Type | Required | Notes |
| --- | --- | --- | --- |
| `property_id` | `string` | Yes | Unique parcel identifier (e.g., `P0001`). Whitespace trimmed; blank rows rejected; duplicates deduplicated (`keep="first"`). |
| `ward_no` | `int \| null` | Yes | Municipal ward number (`1`–`20` in demonstration dataset). |
| `property_type` | `string \| null` | Yes | Normalized via `.strip().title()` (`Residential`, `Commercial`, `Industrial`). |
| `latitude` | `float \| null` | Yes | Coerced numeric; values outside `[-90, 90]` cleared to `null` (`gis_valid=false`). |
| `longitude` | `float \| null` | Yes | Coerced numeric; values outside `[-180, 180]` cleared to `null` (`gis_valid=false`). |
| `area_sqft` | `float \| null` | Optional | Stored raw; NOT used directly as tax area. |
| `built_up_area_sqft` | `float \| null` | Yes | Tax calculation area. Values `<= 0` set `missing_data_flag=true`. |
| `land_area_sqft` | `float \| null` | Optional | Stored raw; NOT used in tax calculation. |
| `construction_type` | `string \| null` | Yes | Normalized via `.strip().title()` (`Rcc`, `Tiled`, `Temporary`). |
| `building_age` | `int \| null` | Yes | Age in years. Values `< 0` set `missing_data_flag=true`. |
| `assessment_year` | `int \| null` | Optional | `2026` in delivered dataset. Tax amounts are NOT labeled as annual. |
| `usage_type` | `string \| null` | Optional | Normalized via `.strip().title()`. |
| `recorded_tax` | `float \| null` | Yes | Recorded tax roll amount in INR (`₹`). `0` is assessable; `< 0` or missing sets `missing_data_flag=true`. |

## 2. Derived Engine Output Fields

| Column / Field | Type | Description |
| --- | --- | --- |
| `missing_data_flag` | `bool` | Set by `preprocess_data` when required tax inputs are null or invalid. |
| `gis_valid` | `bool` | Computed by `adapter.py`: true when post-preprocessing `latitude` & `longitude` are valid. |
| `tax_rate` | `float \| null` | Base rate (`Residential: 2.00`, `Commercial: 4.00`, `Industrial: 3.00`). |
| `construction_multiplier` | `float \| null` | Structural multiplier (`Rcc: 1.20`, `Tiled: 1.00`, `Temporary: 0.70`). |
| `depreciation_percentage` | `float \| null` | Stored as decimal fraction (`0.045` = `4.5%`), capped at `0.25` (`25%`). |
| `estimated_tax` | `float \| null` | `round(built_up_area_sqft * tax_rate * construction_multiplier * (1 - depreciation_percentage), 2)`. |
| `tax_difference` | `float \| null` | `round(estimated_tax - recorded_tax, 2)`. |
| `discrepancy_percentage` | `float \| null` | `round((tax_difference / estimated_tax) * 100, 2)`. |
| `audit_status` | `enum` | `Matched`, `Under-assessed`, `Over-assessed`, or `Missing data`. |
| `audit_reason` | `string` | Standardized audit explanation from `detect_discrepancies`. |
| `audit_priority` | `enum` | `High`, `Medium`, `Low`, `Needs Verification`, or `None`. |
| `verification_status` | `enum` | Human assessor review state: `Unreviewed`, `Verified`, `Disputed`, `Resolved`. |

## 3. Demonstration Data Notice
Coordinates in `processed_properties.csv` (~`13.00–13.15°N`, `80.15–80.30°E`) are demonstration values. No ward boundary polygons or official tax collection periods are fabricated.
