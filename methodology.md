# CIVIC ATLAS – Methodology

## Project Overview
Academic demonstration of municipal property tax assessment and auditing
using 500 synthetic property records across 20 fictional wards.

## Data Preprocessing
Validates missing IDs, duplicate IDs, invalid areas, building ages,
GIS coordinates, recorded tax values and unknown categories.

## Tax Calculation
Estimated Tax =
Built-up Area × Base Rate × Construction Multiplier × (1 - Depreciation)

Base rates:
- Residential: 2.00
- Commercial: 4.00
- Industrial: 3.00

Construction multipliers:
- RCC: 1.20
- Tiled: 1.00
- Temporary: 0.70

Annual depreciation: 0.005
Maximum depreciation: 0.25

Missing recorded tax does not prevent estimated tax calculation.

## Audit Calculation
Tax Difference = Estimated Tax - Recorded Tax

Discrepancy Percentage =
((Estimated Tax - Recorded Tax) / Estimated Tax) × 100

- Positive: Under-assessed
- Negative: Over-assessed
- Within ±5%: Matched
- Missing or invalid comparison: Missing data

Priority:
- Above 5% and below 10%: Low
- 10% to below 25%: Medium
- 25% or above: High
- Missing data: Needs Verification

## Testing
29 automated tests passed.
0 failures and 0 errors.

## Limitation
All data, locations and tax rates are synthetic academic demonstration values.
They are not official municipal records or tax rates.
