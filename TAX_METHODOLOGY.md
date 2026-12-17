# CIVIC ATLAS — Tax Calculation & Audit Methodology

**Active Engine Default:** `member2-v2.0` (`2026.2-tn-demo-v2`)  
**Rollback Engine (Opt-In Env):** `member2-v1.0` (`2026.1-tn-demo` via `CIVIC_ATLAS_ENGINE_VERSION=member2-v1.0`)  
**Source of Truth:** Python modules delivered by Member 2 (`tax_engine.py`, `audit_engine.py`, `data_preprocessing.py`) executed strictly on the FastAPI backend.

---

## 1. Tax Formula & Parameter Table (`TAX_CONFIG`)
All tax amounts use **`built_up_area_sqft`** (never `area_sqft` or `land_area_sqft`):

$$\text{Estimated Tax} = \text{Built-up Area} \times \text{Base Rate} \times \text{Construction Multiplier} \times (1 - \text{Depreciation})$$

$$\text{Depreciation} = \min(\text{Building Age} \times 0.005,\ 0.25)$$

- **Base Rates (INR / sqft):** `Residential = 2.00`, `Commercial = 4.00`, `Industrial = 3.00`
- **Construction Multipliers:** `Rcc = 1.20`, `Tiled = 1.00`, `Temporary = 0.70`
- **Missing Recorded Tax Handling (V2 Change):** In `member2-v2.0`, `calculate_tax` still computes finite `estimated_tax` when `recorded_tax` is missing (`NaN`), allowing analytical estimation of unbilled/missing-roll parcels (`Rs. 97,422.24` across `19` parcels) separately from comparable roll audits (`481` parcels).

---

## 2. Discrepancy Detection & Priority Rules
$$\text{Tax Difference} = \text{Estimated Tax} - \text{Recorded Tax}$$

$$\text{Discrepancy \%} = \left(\frac{\text{Tax Difference}}{\text{Estimated Tax}}\right) \times 100$$

Computed strictly on **valid comparison pairs** where $\text{Estimated Tax} > 0$, $\text{Recorded Tax} \ge 0$, and both values are finite:
- **Matched:** $|\text{Discrepancy \%}| \le \text{tolerance}$ (`±5%` default) -> Priority: `None`
- **Under-assessed:** $\text{Discrepancy \%} > \text{tolerance}$ -> Positive revenue opportunity; flagged `Low` (`< 10%`), `Medium` (`10%–< 25%`), or `High` (`≥ 25%`)
- **Over-assessed:** $\text{Discrepancy \%} < -\text{tolerance}$ -> Recorded tax exceeds estimate; prioritized identically by magnitude
- **Missing data:** Missing/negative `recorded_tax` or non-positive/non-finite `estimated_tax` -> Priority: `Needs Verification`

### Adapter Guardrails (`adapter.py`)
- IEEE-754 floating-point boundary epsilon (`1e-9`) prevents rounding drift (e.g., `5.000000000000005%`) from misclassifying exact mathematical threshold boundaries.
- Invalid/non-finite numeric values coerce to JSON/SQL `None` before persistence.
- Human assessor fields (`verification_status`, `assessor_notes`) remain decoupled and are cleared upon full dataset replacement so notes never attach across distinct parcel rolls.

> [!NOTE]
> All `TAX_CONFIG` rates and multipliers are synthetic academic demonstration values, not official Tamil Nadu municipal tax schedules or statutory assessment periods.
