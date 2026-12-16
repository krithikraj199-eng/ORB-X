import pandas as pd
import numpy as np


def detect_discrepancies(df, tolerance_percentage=5.0):

    if (
        isinstance(tolerance_percentage, bool)
        or not isinstance(tolerance_percentage, (int, float))
        or not np.isfinite(tolerance_percentage)
        or not 0 <= tolerance_percentage <= 100
    ):
        raise ValueError("Tolerance must be between 0 and 100")

    required_columns = ["estimated_tax", "recorded_tax"]
    missing_columns = [c for c in required_columns if c not in df.columns]

    if missing_columns:
        raise ValueError(f"Missing required columns: {missing_columns}")

    result = df.copy()

    estimated = pd.to_numeric(result["estimated_tax"], errors="coerce")
    recorded = pd.to_numeric(result["recorded_tax"], errors="coerce")

    valid = (
        np.isfinite(estimated)
        & (estimated > 0)
        & np.isfinite(recorded)
        & (recorded >= 0)
    )

    missing_recorded = recorded.isna()
    invalid_estimated = ~np.isfinite(estimated) | (estimated <= 0)
    invalid_recorded = recorded.notna() & (
        ~np.isfinite(recorded) | (recorded < 0)
    )

    result["tax_difference"] = np.nan
    result.loc[valid, "tax_difference"] = (
        estimated[valid] - recorded[valid]
    )

    result["discrepancy_percentage"] = np.nan
    result.loc[valid, "discrepancy_percentage"] = (
        result.loc[valid, "tax_difference"] / estimated[valid]
    ) * 100

    discrepancy = result["discrepancy_percentage"]

    result["missing_data_flag"] = ~valid
    result["audit_status"] = "Missing data"

    matched = valid & (discrepancy.abs() <= tolerance_percentage)
    under = valid & (discrepancy > tolerance_percentage)
    over = valid & (discrepancy < -tolerance_percentage)

    result.loc[matched, "audit_status"] = "Matched"
    result.loc[under, "audit_status"] = "Under-assessed"
    result.loc[over, "audit_status"] = "Over-assessed"

    flagged = under | over
    result["audit_priority"] = "Needs Verification"
    result.loc[matched, "audit_priority"] = "None"
    result.loc[flagged, "audit_priority"] = "Low"
    result.loc[
        flagged & (discrepancy.abs() >= 10), "audit_priority"
    ] = "Medium"
    result.loc[
        flagged & (discrepancy.abs() >= 25), "audit_priority"
    ] = "High"

    result["audit_reason"] = "Required tax data missing or invalid"
    result.loc[matched, "audit_reason"] = "Within accepted tolerance"
    result.loc[under, "audit_reason"] = "Potential under-assessment detected"
    result.loc[over, "audit_reason"] = "Potential over-assessment detected"
    result.loc[missing_recorded, "audit_reason"] = "Recorded tax is missing"
    result.loc[invalid_estimated, "audit_reason"] = "Estimated tax is invalid"
    result.loc[invalid_recorded, "audit_reason"] = "Recorded tax is invalid"

    return result
