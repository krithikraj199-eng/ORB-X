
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

    if config is None:
        config = TAX_CONFIG

    result = df.copy()

    required_columns = [
        "property_type",
        "construction_type",
        "built_up_area_sqft",
        "building_age"
    ]

    missing_columns = [
        col for col in required_columns if col not in result.columns
    ]

    if missing_columns:
        raise ValueError(
            f"Missing required columns: {missing_columns}"
        )

    required_keys = [
        "base_rates",
        "construction_multipliers",
        "annual_depreciation",
        "maximum_depreciation"
    ]

    for key in required_keys:
        if key not in config:
            raise ValueError(f"Missing tax configuration: {key}")

    if not isinstance(config["base_rates"], dict):
        raise ValueError("base_rates must be a dictionary")

    if not isinstance(config["construction_multipliers"], dict):
        raise ValueError(
            "construction_multipliers must be a dictionary"
        )

    annual = config["annual_depreciation"]
    maximum = config["maximum_depreciation"]

    if (
        isinstance(annual, bool)
        or not isinstance(annual, (int, float))
        or not np.isfinite(annual)
        or annual < 0
    ):
        raise ValueError("Invalid annual depreciation")

    if (
        isinstance(maximum, bool)
        or not isinstance(maximum, (int, float))
        or not np.isfinite(maximum)
        or not 0 <= maximum < 1
    ):
        raise ValueError("Invalid maximum depreciation")

    for value in config["base_rates"].values():
        if (
            isinstance(value, bool)
            or not isinstance(value, (int, float))
            or not np.isfinite(value)
            or value <= 0
        ):
            raise ValueError("Base rates must be positive finite numbers")

    for value in config["construction_multipliers"].values():
        if (
            isinstance(value, bool)
            or not isinstance(value, (int, float))
            or not np.isfinite(value)
            or value <= 0
        ):
            raise ValueError(
                "Construction multipliers must be positive finite numbers"
            )

    property_type = (
        result["property_type"].astype("string").str.strip().str.title()
    )

    construction_type = (
        result["construction_type"].astype("string").str.strip().str.title()
    )

    area = pd.to_numeric(
        result["built_up_area_sqft"], errors="coerce"
    )

    age = pd.to_numeric(
        result["building_age"], errors="coerce"
    )

    base_rate = property_type.map(config["base_rates"])

    construction_factor = construction_type.map(
        config["construction_multipliers"]
    )

    depreciation = np.minimum(
        age * annual,
        maximum
    )

    estimated_tax = (
        area * base_rate * construction_factor * (1 - depreciation)
    )

    invalid_inputs = (
        ~np.isfinite(area)
        | (area <= 0)
        | ~np.isfinite(age)
        | (age < 0)
        | base_rate.isna()
        | construction_factor.isna()
        | ~np.isfinite(depreciation)
    )

    # Preserve tax calculation breakdown
    result["tax_rate"] = base_rate
    result["construction_multiplier"] = construction_factor
    result["depreciation_percentage"] = depreciation

    result["estimated_tax"] = estimated_tax

    result.loc[invalid_inputs, "estimated_tax"] = np.nan

    result["invalid_estimated_tax_flag"] = (
        result["estimated_tax"].isna()
        | ~np.isfinite(result["estimated_tax"])
        | (result["estimated_tax"] <= 0)
    )

    return result
