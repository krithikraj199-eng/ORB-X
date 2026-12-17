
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

    missing_columns = [
        col for col in required_columns if col not in df.columns
    ]

    if missing_columns:
        raise ValueError(
            f"Missing required columns: {missing_columns}"
        )

    result = df.copy()

    estimated = pd.to_numeric(
        result["estimated_tax"], errors="coerce"
    )

    recorded = pd.to_numeric(
        result["recorded_tax"], errors="coerce"
    )

    result["tax_difference"] = estimated - recorded

    result["discrepancy_percentage"] = (
        result["tax_difference"].abs()
        / recorded.abs().replace(0, np.nan)
    ) * 100

    result["audit_status"] = "Missing data"

    valid = (
        np.isfinite(estimated)
        & (estimated > 0)
        & np.isfinite(recorded)
        & (recorded > 0)
    )

    matched = (
        valid
        & (result["discrepancy_percentage"] <= tolerance_percentage)
    )

    under_assessed = (
        valid
        & (result["tax_difference"] > 0)
        & (result["discrepancy_percentage"] > tolerance_percentage)
    )

    over_assessed = (
        valid
        & (result["tax_difference"] < 0)
        & (result["discrepancy_percentage"] > tolerance_percentage)
    )

    result.loc[matched, "audit_status"] = "Matched"

    result.loc[
        under_assessed, "audit_status"
    ] = "Under-assessed"

    result.loc[
        over_assessed, "audit_status"
    ] = "Over-assessed"

    result["priority"] = "None"

    result.loc[
        under_assessed | over_assessed, "priority"
    ] = "Low"

    result.loc[
        valid & (result["discrepancy_percentage"] > 10),
        "priority"
    ] = "Medium"

    result.loc[
        valid & (result["discrepancy_percentage"] > 25),
        "priority"
    ] = "High"

    return result
