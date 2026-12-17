
import pandas as pd
import numpy as np

TAX_CONFIG = {
    "base_rates": {
        "Residential": 2.00,
        "Commercial": 4.00,
        "Industrial": 3.00
    },
    "construction_multipliers": {
        "Rcc": 1.20,
        "Tiled": 1.00,
        "Temporary": 0.70
    },
    "annual_depreciation": 0.005,
    "maximum_depreciation": 0.25
}

def calculate_tax(df, config=None):

    config = config or TAX_CONFIG
    assessed_df = df.copy()

    assessed_df["tax_rate"] = (
        assessed_df["property_type"]
        .map(config["base_rates"])
    )

    assessed_df["construction_multiplier"] = (
        assessed_df["construction_type"]
        .map(config["construction_multipliers"])
    )

    assessed_df["depreciation_percentage"] = (
        assessed_df["building_age"]
        * config["annual_depreciation"]
    ).clip(upper=config["maximum_depreciation"])

    assessed_df["estimated_tax"] = (
        assessed_df["built_up_area_sqft"]
        * assessed_df["tax_rate"]
        * assessed_df["construction_multiplier"]
        * (1 - assessed_df["depreciation_percentage"])
    ).round(2)

    if "missing_data_flag" in assessed_df.columns:
        invalid = assessed_df["missing_data_flag"]
    else:
        invalid = pd.Series(
            False, index=assessed_df.index
        )

    invalid = (
        invalid
        | assessed_df["tax_rate"].isna()
        | assessed_df["construction_multiplier"].isna()
        | assessed_df["built_up_area_sqft"].isna()
        | assessed_df["building_age"].isna()
    )

    assessed_df.loc[invalid, "estimated_tax"] = np.nan

    return assessed_df
