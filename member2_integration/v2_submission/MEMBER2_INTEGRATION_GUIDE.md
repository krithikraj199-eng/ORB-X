# CIVIC ATLAS – Member 2 Integration Guide

## Python Modules
- data_preprocessing.py
- tax_engine.py
- audit_engine.py

## Public Functions
- preprocess_data(df)
- calculate_tax(df, config=None)
- detect_discrepancies(df, tolerance_percentage=5.0)

## Pipeline
1. Load raw_properties.csv.
2. Run preprocess_data().
3. Run calculate_tax().
4. Run detect_discrepancies().
5. Export processed and audit CSV files.

## Expected Output Dimensions
- Raw dataset: 500 x 13
- Processed dataset: 500 x 22
- Tax dataset: 500 x 27
- Audit dataset: 500 x 33

## Latest Audit Results
- Matched: 341
- Under-assessed: 90
- Over-assessed: 50
- Missing data: 19

## Integration Notes
- Preserve the public function signatures.
- Preserve property_id for API identification.
- Use audit_status, audit_reason and audit_priority in the frontend.
- All tax rates and records are synthetic demonstration values.

## Testing
Run: python -m unittest test_engine -v

Latest result: 29 passed, 0 failed, 0 errors.
