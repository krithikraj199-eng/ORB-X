"""Comprehensive regression & edge-case tests for Member 2 engine + adapter."""

from pathlib import Path

import numpy as np
import pandas as pd
import pytest

from app.assessment_engine.adapter import (
    ENGINE_VERSION,
    RAW_INPUT_COLUMNS,
    TAX_CONFIG,
    DatasetValidationError,
    read_member2_csv,
    run_member2_pipeline,
    validate_raw_dataframe,
)

EXTRACTED_CSV = (
    Path(__file__).resolve().parents[2]
    / "member2_integration"
    / "extracted"
    / "processed_properties.csv"
)


def _sample_row(**overrides) -> dict:
    base = {
        "property_id": "PROP_TEST_01",
        "ward_no": 1,
        "property_type": "Residential",
        "latitude": 13.0827,
        "longitude": 80.2707,
        "area_sqft": 1500.0,
        "built_up_area_sqft": 1000.0,
        "land_area_sqft": 500.0,
        "construction_type": "Rcc",
        "building_age": 10,
        "assessment_year": 2026,
        "usage_type": "Self-Occupied",
        "recorded_tax": 2280.0,
    }
    base.update(overrides)
    return base


def test_exact_500_row_column_parity_and_summary_metrics() -> None:
    expected_df = read_member2_csv(EXTRACTED_CSV)
    raw_df = expected_df[RAW_INPUT_COLUMNS].copy()
    result = run_member2_pipeline(raw_df, tolerance_percentage=5.0, engine_version=ENGINE_VERSION)
    actual_df = result.dataframe

    assert len(actual_df) == 500
    assert result.duplicate_rows_removed == 0

    for col in expected_df.columns:
        if expected_df[col].dtype == bool or col == "missing_data_flag":
            assert (actual_df[col].astype(bool) == expected_df[col].astype(bool)).all(), col
        elif pd.api.types.is_numeric_dtype(expected_df[col]):
            np.testing.assert_allclose(
                pd.to_numeric(actual_df[col], errors="coerce").to_numpy(),
                pd.to_numeric(expected_df[col], errors="coerce").to_numpy(),
                equal_nan=True,
                rtol=1e-6,
                atol=1e-4,
            )
        else:
            assert (
                actual_df[col].fillna("<NA>").astype(str)
                == expected_df[col].fillna("<NA>").astype(str)
            ).all(), col

    s = result.summary
    assert s["total_properties"] == 500
    assert s["total_wards"] == 20
    assert s["assessable_count"] == 317
    assert s["missing_data_count"] == 183
    assert s["discrepancy_flag_count"] == 94
    assert s["matched_count"] == 223
    assert s["under_assessed_count"] == 59
    assert s["over_assessed_count"] == 35
    assert s["priority_counts"] == {
        "High": 94,
        "Medium": 0,
        "Low": 0,
        "Needs Verification": 183,
        "None": 223,
    }
    assert s["recorded_tax_sum"] == 1509954.45
    assert s["estimated_tax_sum"] == 1550076.13
    assert s["net_tax_difference"] == 40121.68
    assert s["potential_additional_tax"] == 90612.39

    by_type = {item["property_type"]: item["total"] for item in s["property_type_breakdown"]}
    assert by_type == {"Residential": 327, "Commercial": 118, "Industrial": 55}


def test_tax_formula_uses_built_up_area_rates_multipliers_and_depreciation_cap() -> None:
    df = pd.DataFrame(
        [
            # Residential Rcc, age 10 -> rate 2.0, mult 1.2, dep 0.05 -> 1000 * 2 * 1.2 * 0.95 = 2280.0
            _sample_row(property_id="P1", area_sqft=9999.0, built_up_area_sqft=1000.0, building_age=10, recorded_tax=2280.0),
            # Commercial Tiled, age 60 (capped at 0.25) -> 500 * 4 * 1.0 * 0.75 = 1500.0
            _sample_row(
                property_id="P2",
                property_type="commercial",
                construction_type="tiled",
                built_up_area_sqft=500.0,
                building_age=60,
                recorded_tax=1500.0,
            ),
            # Industrial Temporary, age 0 -> 1000 * 3 * 0.7 * 1.0 = 2100.0
            _sample_row(
                property_id="P3",
                property_type="Industrial",
                construction_type="Temporary",
                built_up_area_sqft=1000.0,
                building_age=0,
                recorded_tax=2100.0,
            ),
        ]
    )
    out = run_member2_pipeline(df, engine_version=ENGINE_VERSION).dataframe.set_index("property_id")
    assert TAX_CONFIG["maximum_depreciation"] == 0.25
    assert out.loc["P1", "estimated_tax"] == 2280.0
    assert out.loc["P2", "depreciation_percentage"] == 0.25
    assert out.loc["P2", "estimated_tax"] == 1500.0
    assert out.loc["P3", "estimated_tax"] == 2100.0
    assert (out["audit_status"] == "Matched").all()


def test_edge_cases_zero_negative_missing_unknown_and_coords() -> None:
    df = pd.DataFrame(
        [
            # Zero recorded_tax is valid and Under-assessed (100% under-assessed)
            _sample_row(property_id="ZERO_REC", recorded_tax=0.0),
            # Negative recorded_tax -> Missing data
            _sample_row(property_id="NEG_REC", recorded_tax=-50.0),
            # Zero built_up_area_sqft -> Missing data
            _sample_row(property_id="ZERO_AREA", built_up_area_sqft=0.0),
            # Negative age -> Missing data
            _sample_row(property_id="NEG_AGE", building_age=-2),
            # Unknown property_type -> Missing data
            _sample_row(property_id="UNK_TYPE", property_type="Agricultural"),
            # Invalid coordinate (lat > 90) -> gis_valid False, but STILL assessed cleanly for tax
            _sample_row(property_id="BAD_COORD", latitude=145.0, longitude=80.2, recorded_tax=2280.0),
        ]
    )
    out = run_member2_pipeline(df, engine_version=ENGINE_VERSION).dataframe.set_index("property_id")
    assert out.loc["ZERO_REC", "audit_status"] == "Under-assessed"
    assert out.loc["ZERO_REC", "audit_priority"] == "High"
    assert out.loc["NEG_REC", "audit_status"] == "Missing data"
    assert out.loc["ZERO_AREA", "audit_status"] == "Missing data"
    assert out.loc["NEG_AGE", "audit_status"] == "Missing data"
    assert out.loc["UNK_TYPE", "audit_status"] == "Missing data"
    assert bool(out.loc["BAD_COORD", "gis_valid"]) is False
    assert pd.isna(out.loc["BAD_COORD", "latitude"])
    assert out.loc["BAD_COORD", "audit_status"] == "Matched"


def test_threshold_boundaries_and_custom_tolerance_consistency() -> None:
    # Estimated tax = 1000 * 2.0 * 1.0 * (1 - 0) = 2000.0 (Residential Tiled, age 0)
    df = pd.DataFrame(
        [
            # 5.0% exact -> Matched (strict > 5.0)
            _sample_row(property_id="EXACT_5", construction_type="Tiled", building_age=0, built_up_area_sqft=1000.0, recorded_tax=1900.0),
            # 6.0% -> Under-assessed / Low
            _sample_row(property_id="PCT_6", construction_type="Tiled", building_age=0, built_up_area_sqft=1000.0, recorded_tax=1880.0),
            # 10.0% -> Under-assessed / Medium
            _sample_row(property_id="PCT_10", construction_type="Tiled", building_age=0, built_up_area_sqft=1000.0, recorded_tax=1800.0),
            # 25.0% -> Under-assessed / High
            _sample_row(property_id="PCT_25", construction_type="Tiled", building_age=0, built_up_area_sqft=1000.0, recorded_tax=1500.0),
            # -12.0% -> Over-assessed / Medium
            _sample_row(property_id="OVER_12", construction_type="Tiled", building_age=0, built_up_area_sqft=1000.0, recorded_tax=2240.0),
        ]
    )
    out = run_member2_pipeline(df, tolerance_percentage=5.0).dataframe.set_index("property_id")
    assert out.loc["EXACT_5", "audit_status"] == "Matched"
    assert out.loc["EXACT_5", "audit_priority"] == "None"
    assert out.loc["PCT_6", "audit_status"] == "Under-assessed"
    assert out.loc["PCT_6", "audit_priority"] == "Low"
    assert out.loc["PCT_10", "audit_priority"] == "Medium"
    assert out.loc["PCT_25", "audit_priority"] == "High"
    assert out.loc["OVER_12", "audit_status"] == "Over-assessed"
    assert out.loc["OVER_12", "audit_priority"] == "Medium"

    # Custom tolerance 15.0 -> OVER_12 becomes Matched and must have priority == None
    custom_out = run_member2_pipeline(df, tolerance_percentage=15.0).dataframe.set_index("property_id")
    assert custom_out.loc["OVER_12", "audit_status"] == "Matched"
    assert custom_out.loc["OVER_12", "audit_priority"] == "None"


def test_duplicate_ids_and_validation_errors() -> None:
    dup_df = pd.DataFrame(
        [
            _sample_row(property_id="DUP_1", recorded_tax=2280.0),
            _sample_row(property_id="DUP_1", recorded_tax=100.0),
        ]
    )
    report = validate_raw_dataframe(dup_df)
    assert report.valid is True
    assert report.duplicate_rows_removed == 1
    assert report.unique_rows_after_dedup == 1

    missing_col_df = pd.DataFrame([{"property_id": "X1"}])
    bad_report = validate_raw_dataframe(missing_col_df)
    assert bad_report.valid is False
    assert "built_up_area_sqft" in bad_report.missing_required_columns

    blank_id_df = pd.DataFrame([_sample_row(property_id="   ")])
    with pytest.raises(DatasetValidationError):
        run_member2_pipeline(blank_id_df)
