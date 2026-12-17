
import pandas as pd
import numpy as np

def detect_discrepancies(df, tolerance_percentage=5.0):

    audited_df = df.copy()

    audited_df["tax_difference"] = (
        audited_df["estimated_tax"]
        - audited_df["recorded_tax"]
    ).round(2)

    audited_df["discrepancy_percentage"] = (
        audited_df["tax_difference"]
        / audited_df["estimated_tax"].replace(0, np.nan)
        * 100
    ).round(2)

    audited_df["audit_status"] = "Matched"

    missing = (
        audited_df["estimated_tax"].isna()
        | audited_df["recorded_tax"].isna()
    )

    if "missing_data_flag" in audited_df.columns:
        missing = missing | audited_df["missing_data_flag"]

    percentage = audited_df["discrepancy_percentage"]

    audited_df.loc[
        (percentage > tolerance_percentage) & ~missing,
        "audit_status"
    ] = "Under-assessed"

    audited_df.loc[
        (percentage < -tolerance_percentage) & ~missing,
        "audit_status"
    ] = "Over-assessed"

    audited_df.loc[missing, "audit_status"] = "Missing data"

    reason_map = {
        "Matched": "Recorded tax is within tolerance",
        "Under-assessed": "Recorded tax is below estimated tax",
        "Over-assessed": "Recorded tax exceeds estimated tax",
        "Missing data": "Required assessment information is missing or invalid"
    }

    audited_df["audit_reason"] = (
        audited_df["audit_status"].map(reason_map)
    )

    audited_df["audit_priority"] = "None"

    discrepancy = percentage.abs()

    audited_df.loc[
        ~missing & (discrepancy > tolerance_percentage)
        & (discrepancy < 10),
        "audit_priority"
    ] = "Low"

    audited_df.loc[
        ~missing & (discrepancy >= 10)
        & (discrepancy < 25),
        "audit_priority"
    ] = "Medium"

    audited_df.loc[
        ~missing & (discrepancy >= 25),
        "audit_priority"
    ] = "High"

    audited_df.loc[
        missing,
        "audit_priority"
    ] = "Needs Verification"

    return audited_df
