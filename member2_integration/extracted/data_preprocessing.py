
import pandas as pd
import numpy as np

def preprocess_data(df):

    processed_df = df.copy()

    processed_df = processed_df.drop_duplicates(
        subset=["property_id"],
        keep="first"
    )

    numeric_columns = [
        "ward_no", "latitude", "longitude",
        "area_sqft", "built_up_area_sqft",
        "land_area_sqft", "building_age",
        "assessment_year", "recorded_tax"
    ]

    for col in numeric_columns:
        if col in processed_df.columns:
            processed_df[col] = pd.to_numeric(
                processed_df[col],
                errors="coerce"
            )

    text_columns = [
        "property_type",
        "usage_type",
        "construction_type"
    ]

    for col in text_columns:
        if col in processed_df.columns:
            processed_df[col] = (
                processed_df[col]
                .astype("string")
                .str.strip()
                .str.title()
            )

    invalid_coordinates = (
        ~processed_df["latitude"].between(-90, 90)
        | ~processed_df["longitude"].between(-180, 180)
    )

    processed_df.loc[
        invalid_coordinates,
        ["latitude", "longitude"]
    ] = np.nan

    required_columns = [
        "property_id",
        "property_type",
        "built_up_area_sqft",
        "construction_type",
        "building_age",
        "recorded_tax"
    ]

    processed_df["missing_data_flag"] = (
        processed_df[required_columns].isnull().any(axis=1)
    )

    invalid_area = (
        processed_df["built_up_area_sqft"].notna()
        & (processed_df["built_up_area_sqft"] <= 0)
    )

    invalid_tax = (
        processed_df["recorded_tax"].notna()
        & (processed_df["recorded_tax"] < 0)
    )

    invalid_age = (
        processed_df["building_age"].notna()
        & (processed_df["building_age"] < 0)
    )

    processed_df.loc[
        invalid_area | invalid_tax | invalid_age,
        "missing_data_flag"
    ] = True

    return processed_df.reset_index(drop=True)
