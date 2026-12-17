
# CIVIC ATLAS – MEMBER 2 INTEGRATION GUIDE

## 1. Project Overview

CIVIC ATLAS is a Municipal Property Tax GIS Assessment and Audit Tool.

Member 2 is responsible for:
- Synthetic property dataset generation.
- Data preprocessing and validation.
- Property tax estimation.
- Tax discrepancy detection.
- Automated testing.
- Dataset export and documentation.

Member 1 is responsible for integrating these modules with the application backend and frontend.

## 2. Technology Stack

| Technology | Purpose |
|---|---|
| Python | Core programming |
| Pandas | Dataset processing |
| NumPy | Numerical calculations |
| GeoPandas | Geospatial data processing |
| Shapely | Geometric operations |
| PyProj | Coordinate reference systems |

## 3. Project Files

| File | Description |
|---|---|
| generate_dataset.py | Generates the synthetic property dataset |
| raw_properties.csv | Original synthetic dataset |
| generated_properties.csv | Reproducibility verification dataset |
| data_preprocessing.py | Data cleaning and validation |
| tax_engine.py | Property tax estimation |
| audit_engine.py | Tax discrepancy detection |
| processed_properties.csv | Preprocessed property dataset |
| final_audit_results.csv | Final audit results |
| test_engine.py | Automated unit tests |
| requirements.txt | Python dependencies |
| methodology.md | Project methodology |
| MEMBER2_INTEGRATION_GUIDE.md | Integration instructions |

## 4. Dataset Information

- Total properties: 500
- Property IDs: P0001 to P0500
- Number of wards: 20
- Assessment year: 2026
- Property categories: Residential, Commercial, Industrial
- Construction categories: RCC, Tiled, Temporary
- Coordinates: Synthetic Chennai-like coordinates.

IMPORTANT:
The dataset is synthetically generated for academic demonstration.
It does not contain verified official municipal property records or official ward boundaries.

The tax rates and construction multipliers are demonstration values.
They must not be represented as official Tamil Nadu municipal tax rates.

## 5. Dataset Generation

Run:

    python generate_dataset.py

This generates:

    generated_properties.csv

The generated dataset was compared with raw_properties.csv.

Verification:
- Original rows: 500
- Generated rows: 500
- Original columns: 13
- Generated columns: 13
- Exact dataset match: True
- Missing recorded tax values: 19

The original raw_properties.csv should be preserved.

## 6. Data Preprocessing

Module:

    data_preprocessing.py

Function:

    preprocess_data(df)

Purpose:
- Validates required columns.
- Normalizes text and category values.
- Converts numeric columns.
- Detects missing and duplicate property IDs.
- Detects invalid property areas.
- Detects invalid building age.
- Detects invalid geographic coordinates.
- Identifies missing and invalid recorded tax values.
- Generates data quality flags.

Usage:

    import pandas as pd
    from data_preprocessing import preprocess_data

    raw_df = pd.read_csv("raw_properties.csv")

    processed_df = preprocess_data(raw_df)

The function returns a processed DataFrame.
It does not automatically remove duplicate property records.

## 7. Property Tax Calculation

Module:

    tax_engine.py

Function:

    calculate_tax(df, config=None)

Default tax configuration:

    Residential: 2.00
    Commercial: 4.00
    Industrial: 3.00

Construction multipliers:

    RCC: 1.20
    Tiled: 1.00
    Temporary: 0.70

Depreciation:
- Annual depreciation: 0.005
- Maximum depreciation: 0.25

Tax estimation formula:

    Estimated Tax =
    Built-up Area × Base Rate × Construction Multiplier
    × (1 - Depreciation)

Usage:

    from tax_engine import calculate_tax

    tax_df = calculate_tax(processed_df)

The function returns a DataFrame containing estimated_tax and invalid_estimated_tax_flag.

These rates are academic demonstration settings, not official tax rates.

## 8. Tax Discrepancy Detection

Module:

    audit_engine.py

Function:

    detect_discrepancies(df, tolerance_percentage=5.0)

Default tolerance: 5%

Audit statuses:

| Status | Meaning |
|---|---|
| Matched | Difference is within tolerance |
| Under-assessed | Estimated tax exceeds recorded tax |
| Over-assessed | Estimated tax is below recorded tax |
| Missing data | Required tax data is missing or invalid |

Priority classification:

| Priority | Meaning |
|---|---|
| None | No discrepancy requiring attention |
| High | Property requires audit attention |
| Needs Verification | Missing or invalid tax data requires verification |

Usage:

    from audit_engine import detect_discrepancies

    audit_df = detect_discrepancies(
        tax_df,
        tolerance_percentage=5.0
    )

Important output fields:
- estimated_tax
- tax_difference
- discrepancy_percentage
- audit_status
- audit_reason
- audit_priority
## 9. Complete Processing Pipeline

Example:

    import pandas as pd

    from data_preprocessing import preprocess_data
    from tax_engine import calculate_tax
    from audit_engine import detect_discrepancies

    raw_df = pd.read_csv("raw_properties.csv")

    processed_df = preprocess_data(raw_df)

    tax_df = calculate_tax(processed_df)

    audit_df = detect_discrepancies(
        tax_df,
        tolerance_percentage=5.0
    )

    audit_df.to_csv(
        "final_audit_results.csv",
        index=False
    )

## 10. Current Audit Results

Verified current dataset results:

| Audit Status | Properties |
|---|---:|
| Matched | 341 |
| Under-assessed | 90 |
| Over-assessed | 50 |
| Missing data | 19 |
| Total | 500 |

Properties requiring attention:
140

Current priority summary:

| Priority | Properties |
|---|---:|
| None | 341 |
| High | 140 |
| Needs Verification | 19 |

These figures describe the current synthetic dataset and its current audit configuration.

## 11. Automated Testing

Test file:

    test_engine.py

Run:

    python -m unittest test_engine -v

Previously verified test cases:

1. Invalid tolerance
2. Missing data
3. Over-assessment
4. Under-assessment
5. Duplicate property ID
6. Missing required column
7. Tax calculation

Last recorded test result:

    Ran 7 tests
    OK

The seven tests cover basic functionality and selected edge cases.
Additional validation is recommended before production deployment.

## 12. Backend Integration Instructions

Member 1 can import the Member 2 modules directly.

Example:

    from data_preprocessing import preprocess_data
    from tax_engine import calculate_tax
    from audit_engine import detect_discrepancies

Recommended backend workflow:

1. Receive property dataset.
2. Validate and preprocess the dataset.
3. Estimate property tax.
4. Detect discrepancies.
5. Store audit results in the database.
6. Expose audit information through backend API endpoints.
7. Display audit status and property information in the frontend.

Recommended API operations:
- Upload property dataset.
- View property records.
- Calculate estimated tax.
- Run property tax audit.
- Filter under-assessed properties.
- Filter over-assessed properties.
- View missing-data properties.
- Export audit results.

Member 1 should handle API validation, database persistence, authentication and frontend integration separately.

## 13. GIS Integration Notes

The generated latitude and longitude values are synthetic.

Coordinate reference system:
- WGS84
- EPSG:4326

The current dataset contains point coordinates, not verified official property boundaries or ward polygons.

Official municipal GIS boundaries have not been supplied as part of this dataset.

## 14. Environment Setup

Install dependencies:

    pip install -r requirements.txt

Run tests:

    python -m unittest test_engine -v

Run dataset generation:

    python generate_dataset.py

Python and library version compatibility should be independently verified in the target deployment environment.

## 15. Important Integration Notes

- Preserve the original raw dataset.
- Do not silently replace missing recorded tax values with zero.
- Keep data quality flags available to the backend.
- Do not automatically remove duplicate property records.
- Use the default audit tolerance of 5% unless the application explicitly supplies another valid value.
- Preserve the public function signatures.
- Treat all generated records and tax rates as synthetic demonstration data.
- Verify module output columns before database mapping.

## 16. Member Responsibilities

Member 2:
- Dataset generation
- Data preprocessing
- Tax estimation
- Audit engine
- Testing
- Data export
- Methodology and integration documentation

Member 1:
- FastAPI backend
- SQLite database integration
- React and TypeScript frontend
- GIS visualization
- API integration
- Application deployment

---

END OF MEMBER 2 INTEGRATION GUIDE
