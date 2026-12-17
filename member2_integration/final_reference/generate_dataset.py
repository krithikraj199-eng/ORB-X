
import pandas as pd
import numpy as np

def generate_dataset():

    np.random.seed(42)
    n = 500

    property_types = np.random.choice(
        ["Residential", "Commercial", "Industrial"],
        n,
        p=[0.65, 0.25, 0.10]
    )

    df = pd.DataFrame({
        "property_id": [
            f"P{i:04d}" for i in range(1, n + 1)
        ],
        "ward_no": np.random.randint(1, 21, n),
        "property_type": property_types,
        "latitude": np.random.uniform(13.00, 13.15, n),
        "longitude": np.random.uniform(80.15, 80.30, n),
        "area_sqft": np.random.randint(500, 6000, n),
        "built_up_area_sqft": np.random.randint(400, 4500, n),
        "land_area_sqft": np.random.randint(600, 6000, n),
        "construction_type": np.random.choice(
            ["RCC", "Tiled", "Temporary"], n
        ),
        "building_age": np.random.randint(0, 51, n),
        "assessment_year": 2026
    })

    df["usage_type"] = df["property_type"]

    config = {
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

    # Preserve first generation block from notebook
    base_rate = df["property_type"].map(
        config["base_rates"]
    )

    construction_type_normalized = (
        df["construction_type"].replace({"RCC": "Rcc"})
    )

    construction_factor = construction_type_normalized.map(
        config["construction_multipliers"]
    )

    depreciation = np.minimum(
        df["building_age"] * config["annual_depreciation"],
        config["maximum_depreciation"]
    )

    reference_tax = (
        df["built_up_area_sqft"]
        * base_rate
        * construction_factor
        * (1 - depreciation)
    )

    scenario = np.random.choice(
        ["Matched", "Under-assessed", "Over-assessed", "Missing"],
        size=len(df),
        p=[0.70, 0.15, 0.10, 0.05]
    )

    recorded_tax = reference_tax.copy()

    matched = scenario == "Matched"
    recorded_tax[matched] *= np.random.uniform(
        0.99, 1.01, matched.sum()
    )

    under = scenario == "Under-assessed"
    recorded_tax[under] *= 0.70

    over = scenario == "Over-assessed"
    recorded_tax[over] *= 1.30

    missing = scenario == "Missing"
    recorded_tax[missing] = np.nan

    df["recorded_tax"] = np.round(recorded_tax, 2)

    # Preserve second generation block from notebook.
    # This overwrites recorded_tax, matching notebook execution order.
    base_rate = df["property_type"].map(
        config["base_rates"]
    )

    construction_type_normalized = (
        df["construction_type"].str.strip().str.title()
    )

    construction_factor = construction_type_normalized.map(
        config["construction_multipliers"]
    )

    depreciation = np.minimum(
        df["building_age"] * config["annual_depreciation"],
        config["maximum_depreciation"]
    )

    reference_tax = (
        df["built_up_area_sqft"]
        * base_rate
        * construction_factor
        * (1 - depreciation)
    )

    scenario = np.random.choice(
        ["Matched", "Under-assessed", "Over-assessed", "Missing"],
        size=len(df),
        p=[0.70, 0.15, 0.10, 0.05]
    )

    recorded_tax = reference_tax.copy()

    matched = scenario == "Matched"
    recorded_tax[matched] *= np.random.uniform(
        0.99, 1.01, matched.sum()
    )

    under = scenario == "Under-assessed"
    recorded_tax[under] *= 0.70

    over = scenario == "Over-assessed"
    recorded_tax[over] *= 1.30

    missing = scenario == "Missing"
    recorded_tax[missing] = np.nan

    df["recorded_tax"] = np.round(recorded_tax, 2)

    return df


if __name__ == "__main__":
    dataset = generate_dataset()
    dataset.to_csv("generated_properties.csv", index=False)

    print("Dataset generated successfully!")
    print("Total properties:", len(dataset))
    print("Missing recorded tax:", dataset["recorded_tax"].isna().sum())
