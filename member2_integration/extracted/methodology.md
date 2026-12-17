
# CIVIC ATLAS
## Municipal Property Tax GIS Assessment & Audit Tool

### 1. Project Overview
CIVIC ATLAS is a GIS-based municipal property tax
assessment and audit tool.

The system identifies potential differences between
recorded property tax and estimated property tax.

### 2. Dataset
The dataset contains:
- Property ID
- Ward Number
- Property Type
- Latitude and Longitude
- Built-up Area
- Land Area
- Construction Type
- Building Age
- Assessment Year
- Recorded Tax

### 3. Tax Calculation Methodology

Estimated Tax =

Built-up Area × Base Rate × Construction Multiplier
× Depreciation Factor

### 4. Demonstration Base Rates

- Residential: Rs. 2.00 per sq.ft
- Commercial: Rs. 4.00 per sq.ft
- Industrial: Rs. 3.00 per sq.ft

### 5. Construction Multipliers

- RCC: 1.20
- Tiled: 1.00
- Temporary: 0.70

### 6. Depreciation

Annual depreciation: 0.5%

Maximum depreciation: 25%

### 7. Discrepancy Calculation

Tax Difference =
Estimated Tax - Recorded Tax

Discrepancy Percentage =
(Tax Difference / Estimated Tax) × 100

### 8. Audit Classification

- Matched
- Under-assessed
- Over-assessed
- Missing data

Configured tolerance: 5%

### 9. Audit Priority

- High: 25% or above
- Medium: 10% to below 25%
- Low: Above 5% to below 10%

### 10. Important Note

All tax rates and multipliers are hypothetical
demonstration parameters.

They do not represent official Tamil Nadu
municipal property tax regulations.

Audit findings require human verification.
