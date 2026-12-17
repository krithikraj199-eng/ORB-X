
import pandas as pd
import numpy as np

def preprocess_data(df):

    processed_df = df.copy()
    processed_df.columns = (
        processed_df.columns.astype(str).str.strip().str.lower()
    )

    required_columns = [
        "property_id", "ward_no", "property_type",
        "latitude", "longitude", "area_sqft",
        "built_up_area_sqft", "land_area_sqft",
        "construction_type", "building_age",
        "assessment_year", "usage_type", "recorded_tax"
    ]

    missing_columns = [
        col for col in required_columns
        if col not in processed_df.columns
    ]

    if missing_columns:
        raise ValueError(
            f"Missing required columns: {missing_columns}"
        )

    text_columns = [
        "property_id", "property_type",
        "construction_type", "usage_type"
    ]

    for col in text_columns:
        processed_df[col] = (
            processed_df[col].astype("string").str.strip()
        )

    for col in ["property_type", "construction_type", "usage_type"]:
        processed_df[col] = processed_df[col].str.title()

    numeric_columns = [
        "ward_no", "latitude", "longitude",
        "area_sqft", "built_up_area_sqft",
        "land_area_sqft", "building_age",
        "assessment_year", "recorded_tax"
    ]

    for col in numeric_columns:
        processed_df[col] = pd.to_numeric(
            processed_df[col], errors="coerce"
        )

    processed_df["missing_id_flag"] = (
        processed_df["property_id"].isna()
        | processed_df["property_id"].eq("")
    )

    processed_df["duplicate_id_flag"] = (
        processed_df["property_id"].notna()
        & processed_df["property_id"].ne("")
        & processed_df["property_id"].duplicated(keep=False)
    )

    area_columns = [
        "area_sqft", "built_up_area_sqft", "land_area_sqft"
    ]

    processed_df["invalid_area_flag"] = False

    for col in area_columns:
        processed_df["invalid_area_flag"] |= (
            ~np.isfinite(processed_df[col])
            | (processed_df[col] <= 0)
        )

    processed_df["invalid_age_flag"] = (
        ~np.isfinite(processed_df["building_age"])
        | (processed_df["building_age"] < 0)
    )

    processed_df["invalid_coordinates_flag"] = (
        ~np.isfinite(processed_df["latitude"])
        | ~np.isfinite(processed_df["longitude"])
        | ~processed_df["latitude"].between(-90, 90)
        | ~processed_df["longitude"].between(-180, 180)
    )

    processed_df["missing_tax_flag"] = (
        processed_df["recorded_tax"].isna()
    )

    processed_df["invalid_tax_flag"] = (
        processed_df["recorded_tax"].notna()
        & (
            ~np.isfinite(processed_df["recorded_tax"])
            | (processed_df["recorded_tax"] < 0)
        )
    )

    valid_property_types = {
        "Residential", "Commercial", "Industrial"
    }
    valid_construction_types = {
        "Rcc", "Tiled", "Temporary"
    }

    processed_df["invalid_category_flag"] = (
        ~processed_df["property_type"].isin(valid_property_types)
        | ~processed_df["construction_type"].isin(
            valid_construction_types
        )
        | ~processed_df["usage_type"].isin(valid_property_types)
    )

    quality_flags = [
        "missing_id_flag", "duplicate_id_flag",
        "invalid_area_flag", "invalid_age_flag",
        "invalid_tax_flag", "invalid_category_flag"
    ]

    processed_df["data_quality_issue"] = (
        processed_df[quality_flags].any(axis=1)
    )

    return processed_df
