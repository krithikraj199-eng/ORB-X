"""Non-destructive reconciliation & temporary-DB migration tests for CIVIC_ATLAS_MEMBER2_FINAL."""

from __future__ import annotations

import importlib.util
import sqlite3
import sys
import unittest
from pathlib import Path

import numpy as np
import pandas as pd
import pytest

from app.assessment_engine.adapter import ENGINE_VERSION, RAW_INPUT_COLUMNS, run_member2_pipeline
from app.database.session import SessionLocal, configure_database, init_db
from app.models.property import AuditFinding
from app.schemas.analytics import AuditVerificationPatchRequest
from app.services.property_service import get_dashboard_summary, list_audit_results, patch_audit_verification
from app.services.seed_data import persist_pipeline_dataset

ROOT = Path(__file__).resolve().parents[2]
FINAL_DIR = ROOT / "member2_integration" / "final_reference"
NA_VALUES = ["", "NA", "N/A", "null", "NaN", "nan", "NULL"]


def _load_final_module(module_name: str):
    """Load a module directly from member2_integration/final_reference without polluting app.*."""
    mod_path = FINAL_DIR / f"{module_name}.py"
    spec = importlib.util.spec_from_file_location(f"final_m2_{module_name}", mod_path)
    assert spec is not None and spec.loader is not None
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def _read_clean_csv(path: Path) -> pd.DataFrame:
    return pd.read_csv(path, keep_default_na=False, na_values=NA_VALUES)


def test_final_supplied_unittest_suite_passes() -> None:
    """Run all 7 tests inside member2_integration/final_reference/test_engine.py."""
    added = False
    if str(FINAL_DIR) not in sys.path:
        sys.path.insert(0, str(FINAL_DIR))
        added = True
    try:
        suite = unittest.defaultTestLoader.discover(
            start_dir=str(FINAL_DIR), pattern="test_engine.py"
        )
        result = unittest.TextTestRunner(verbosity=0).run(suite)
        assert result.testsRun == 7
        assert result.wasSuccessful()
    finally:
        if added and str(FINAL_DIR) in sys.path:
            sys.path.remove(str(FINAL_DIR))


def test_final_dataset_shapes_and_reproducibility() -> None:
    raw_df = _read_clean_csv(FINAL_DIR / "raw_properties.csv")
    gen_df = _read_clean_csv(FINAL_DIR / "generated_properties.csv")
    proc_df = _read_clean_csv(FINAL_DIR / "processed_properties.csv")
    audit_csv_df = _read_clean_csv(FINAL_DIR / "final_audit_results.csv")

    assert raw_df.shape == (500, 13)
    assert gen_df.shape == (500, 13)
    assert proc_df.shape == (500, 21)
    assert audit_csv_df.shape == (500, 23)
    assert raw_df.equals(gen_df)

    # Re-run generator and prove Windows int32 vs CSV int64 dtype is the ONLY difference
    gen_mod = _load_final_module("generate_dataset")
    repro_df = gen_mod.generate_dataset()
    int_cols = ["ward_no", "area_sqft", "built_up_area_sqft", "land_area_sqft", "building_age"]
    assert raw_df.equals(repro_df) is False  # int64 vs Windows int32 dtype
    assert raw_df.equals(repro_df.astype({c: "int64" for c in int_cols})) is True


def test_final_runtime_schema_formula_priority_and_aggregate_divergences() -> None:
    raw_df = _read_clean_csv(FINAL_DIR / "raw_properties.csv")
    audit_csv_df = _read_clean_csv(FINAL_DIR / "final_audit_results.csv")

    pre_mod = _load_final_module("data_preprocessing")
    tax_mod = _load_final_module("tax_engine")
    aud_mod = _load_final_module("audit_engine")

    p_df = pre_mod.preprocess_data(raw_df)
    t_df = tax_mod.calculate_tax(p_df)
    live_df = aud_mod.detect_discrepancies(t_df, tolerance_percentage=5.0)

    # Schema divergence: 28 runtime columns vs 23 CSV columns
    assert live_df.shape == (500, 28)
    for col in ("priority", "invalid_category_flag", "invalid_estimated_tax_flag", "data_quality_issue"):
        assert col in live_df.columns
    for legacy_col in ("tax_rate", "construction_multiplier", "depreciation_percentage", "audit_priority", "audit_reason"):
        assert legacy_col not in live_df.columns
        assert legacy_col in audit_csv_df.columns

    # Status counts match across both, while priority counts diverge strictly due to formula + Missing data
    expected_statuses = {"Matched": 341, "Under-assessed": 90, "Over-assessed": 50, "Missing data": 19}
    assert live_df["audit_status"].value_counts().to_dict() == expected_statuses
    assert audit_csv_df["audit_status"].value_counts().to_dict() == expected_statuses

    assert audit_csv_df["audit_priority"].value_counts().to_dict() == {
        "None": 341,
        "High": 140,
        "Needs Verification": 19,
    }
    assert live_df["priority"].value_counts().to_dict() == {
        "None": 360,
        "High": 90,
        "Medium": 50,
    }

    # Verify financial aggregate populations honestly
    rec_sum = round(float(live_df["recorded_tax"].dropna().sum()), 2)
    est_all_valid_sum = round(float(live_df["estimated_tax"].dropna().sum()), 2)
    comparable = live_df["estimated_tax"].notna() & live_df["recorded_tax"].notna()
    est_comparable_sum = round(float(live_df.loc[comparable, "estimated_tax"].sum()), 2)
    unrecorded_est_sum = round(float(live_df.loc[~comparable, "estimated_tax"].sum()), 2)

    assert rec_sum == 2626278.41
    assert round(float(audit_csv_df["estimated_tax"].dropna().sum()), 2) == 2700943.51
    assert est_comparable_sum == 2700943.53  # $0.02 diff from per-row 2dp rounding in CSV
    assert est_all_valid_sum == 2798365.77
    assert round(est_all_valid_sum - est_comparable_sum, 2) == unrecorded_est_sum == 97422.24


def test_final_known_edge_case_defects_and_gis_isolation() -> None:
    pre_mod = _load_final_module("data_preprocessing")
    tax_mod = _load_final_module("tax_engine")
    aud_mod = _load_final_module("audit_engine")

    sample = pd.DataFrame(
        [
            # 1) Zero recorded_tax -> final audit_engine falsely treats recorded > 0 as Missing data!
            {
                "property_id": "E_ZERO_REC",
                "ward_no": 1,
                "property_type": "Residential",
                "latitude": 13.05,
                "longitude": 80.20,
                "area_sqft": 1200,
                "built_up_area_sqft": 1000,
                "land_area_sqft": 500,
                "construction_type": "Tiled",
                "building_age": 0,
                "assessment_year": 2026,
                "usage_type": "Residential",
                "recorded_tax": 0.0,
            },
            # 2) Invalid coords ONLY -> data_quality_issue stays False and tax calculation succeeds
            {
                "property_id": "E_BAD_GIS",
                "ward_no": 2,
                "property_type": "Residential",
                "latitude": 195.0,
                "longitude": 80.20,
                "area_sqft": 1200,
                "built_up_area_sqft": 1000,
                "land_area_sqft": 500,
                "construction_type": "Tiled",
                "building_age": 0,
                "assessment_year": 2026,
                "usage_type": "Residential",
                "recorded_tax": 2000.0,
            },
            # 3) Custom tolerance = 15% on ~12% Over-assessed -> Matched status BUT Medium priority bug
            {
                "property_id": "E_CUSTOM_TOL",
                "ward_no": 3,
                "property_type": "Residential",
                "latitude": 13.05,
                "longitude": 80.20,
                "area_sqft": 1200,
                "built_up_area_sqft": 1000,
                "land_area_sqft": 500,
                "construction_type": "Tiled",
                "building_age": 0,
                "assessment_year": 2026,
                "usage_type": "Residential",
                "recorded_tax": 2272.73,
            },
        ]
    )

    p = pre_mod.preprocess_data(sample)
    t = tax_mod.calculate_tax(p)
    a = aud_mod.detect_discrepancies(t, tolerance_percentage=15.0).set_index("property_id")

    assert a.loc["E_ZERO_REC", "audit_status"] == "Missing data"
    assert bool(a.loc["E_BAD_GIS", "invalid_coordinates_flag"]) is True
    assert bool(a.loc["E_BAD_GIS", "data_quality_issue"]) is False
    assert a.loc["E_BAD_GIS", "audit_status"] == "Matched"
    assert a.loc["E_CUSTOM_TOL", "audit_status"] == "Matched"
    assert a.loc["E_CUSTOM_TOL", "priority"] == "Medium"  # Contradictory priority bug


def test_temporary_database_final_dataset_dry_run_and_verification_isolation(tmp_path: Path) -> None:
    """Validate final raw_properties.csv in an isolated temp DB without altering production DB."""
    temp_db = tmp_path / "temp_final_reconcile.db"
    configure_database(f"sqlite:///{temp_db}")
    init_db()

    raw_df = _read_clean_csv(FINAL_DIR / "raw_properties.csv")
    # Also simulate preserving approved engine methodology against new raw_properties.csv
    approved_run = run_member2_pipeline(
        raw_df[RAW_INPUT_COLUMNS],
        tolerance_percentage=5.0,
        engine_version=ENGINE_VERSION,
    )
    assert approved_run.summary["total_properties"] == 500
    assert approved_run.summary["status_counts"] == {
        "Matched": 341,
        "Under-assessed": 90,
        "Over-assessed": 50,
        "Missing data": 19,
    }
    assert approved_run.summary["priority_counts"] == {
        "High": 140,
        "Medium": 0,
        "Low": 0,
        "Needs Verification": 19,
        "None": 341,
    }

    with SessionLocal() as db:
        persist_pipeline_dataset(
            db,
            approved_run,
            filename="final_raw_properties.csv",
            source_type="reconciliation_temp_test",
            total_rows_in_source=len(raw_df),
            is_demonstration_data=True,
            replace_existing=False,
        )
        summary = get_dashboard_summary(db)
        assert summary.total_properties == 500
        assert summary.recorded_tax_sum == 2626278.41
        assert summary.estimated_tax_sum == 2700943.51

        # Verify human review attaches strictly by property_id & is never reused across dataset replacement
        target = list_audit_results(db, audit_status="Under-assessed", page_size=1).items[0]
        assert target.audit_id is not None
        patch_audit_verification(
            db,
            target.audit_id,
            AuditVerificationPatchRequest(
                verification_status="Verified",
                assessor_notes="Temp DB note",
                verified_by="Verifier",
            ),
        )

        # Simulate replacing dataset with completely unrelated IDs ("NEW_001") -> old verification must not bleed
        unrelated_df = pd.DataFrame(
            [
                {
                    "property_id": "NEW_001",
                    "ward_no": 1,
                    "property_type": "Residential",
                    "latitude": 13.08,
                    "longitude": 80.27,
                    "area_sqft": 1200,
                    "built_up_area_sqft": 1000,
                    "land_area_sqft": 500,
                    "construction_type": "Rcc",
                    "building_age": 10,
                    "assessment_year": 2026,
                    "usage_type": "Residential",
                    "recorded_tax": 1000.0,
                }
            ]
        )
        new_run = run_member2_pipeline(unrelated_df)
        persist_pipeline_dataset(
            db,
            new_run,
            filename="unrelated_roll.csv",
            source_type="uploaded_csv",
            total_rows_in_source=1,
            replace_existing=True,
        )
        audits = db.query(AuditFinding).all()
        assert len(audits) == 1
        assert audits[0].verification_status == "Unreviewed"
        assert audits[0].assessor_notes is None


def test_active_production_database_v2_cutover_verified() -> None:
    """Confirm the live civic_atlas.db runs active member2-v2.0 500-property dataset cleanly."""
    prod_db = ROOT / "backend" / "civic_atlas.db"
    assert prod_db.exists()
    conn = sqlite3.connect(prod_db)
    try:
        count = conn.execute("SELECT COUNT(*) FROM properties").fetchone()[0]
        est_sum = conn.execute("SELECT ROUND(SUM(estimated_tax), 2) FROM assessment_results").fetchone()[0]
        latest_engine = conn.execute(
            "SELECT engine_version FROM assessment_runs ORDER BY id DESC LIMIT 1"
        ).fetchone()[0]
        assert count == 500
        assert est_sum == 2798365.77
        assert latest_engine == "member2-v2.0"
    finally:
        conn.close()
