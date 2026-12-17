"""Staged Phase 6 verification suite for Member 2 Final V2 in isolated temporary databases."""

from __future__ import annotations

import json
import os
import shutil
import sys
import unittest
from pathlib import Path

import numpy as np
import pandas as pd
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

from app.assessment_engine.adapter import (
    ENGINE_VERSION_V2,
    METHODOLOGY_VERSION_V2,
    get_engine_metadata,
    read_member2_csv,
    run_member2_pipeline,
)
from app.database.session import SessionLocal, configure_database
from app.main import app
from app.models.auth import ActivityLog, StaffUser
from app.services.auth_service import create_staff_user
from app.services.property_service import patch_audit_verification
from app.schemas.analytics import AuditVerificationPatchRequest

ROOT = Path(__file__).resolve().parents[2]
V2_DIR = ROOT / "member2_integration" / "extracted" / "CIVIC_ATLAS_MEMBER2_FINAL_V2%20%281%29"

EXPECTED_V2_FILES = {
    "CHANGELOG.md",
    "MEMBER2_INTEGRATION_GUIDE.md",
    "audit_engine.py",
    "data_preprocessing.py",
    "final_audit_results.csv",
    "generate_dataset.py",
    "generated_properties.csv",
    "methodology.md",
    "processed_properties.csv",
    "raw_properties.csv",
    "requirements.txt",
    "tax_engine.py",
    "test_engine.py",
}


def test_v2_package_contains_13_files_and_29_supplied_tests_pass() -> None:
    present = {p.name for p in V2_DIR.iterdir() if p.is_file()}
    assert EXPECTED_V2_FILES <= present

    added = False
    if str(V2_DIR) not in sys.path:
        sys.path.insert(0, str(V2_DIR))
        added = True
    try:
        for mod_name in ("data_preprocessing", "tax_engine", "audit_engine", "test_engine"):
            sys.modules.pop(mod_name, None)
        suite = unittest.defaultTestLoader.discover(start_dir=str(V2_DIR), pattern="test_engine.py")
        assert suite.countTestCases() == 29
        runner = unittest.TextTestRunner(verbosity=0)
        result = runner.run(suite)
        assert result.wasSuccessful(), f"Failures={result.failures} Errors={result.errors}"
    finally:
        if added:
            sys.path.remove(str(V2_DIR))
        for mod_name in ("data_preprocessing", "tax_engine", "audit_engine", "test_engine"):
            sys.modules.pop(mod_name, None)


def test_v2_staged_adapter_500_row_exact_audit_and_financial_metrics() -> None:
    raw_df = read_member2_csv(V2_DIR / "raw_properties.csv")
    out = run_member2_pipeline(raw_df, tolerance_percentage=5.0, engine_version=ENGINE_VERSION_V2)

    s = out.summary
    assert s["total_properties"] == 500
    assert s["matched_count"] == 341
    assert s["under_assessed_count"] == 90
    assert s["over_assessed_count"] == 50
    assert s["missing_data_count"] == 19
    assert s["assessable_count"] == 481
    assert s["priority_counts"]["High"] == 140
    assert s["priority_counts"]["Needs Verification"] == 19
    assert s["priority_counts"]["None"] == 341

    assert s["recorded_tax_sum"] == 2626278.41
    assert s["estimated_tax_sum"] == 2798365.77
    assert s["comparable_estimated_tax_sum"] == 2700943.53
    assert s["missing_recorded_estimated_tax_sum"] == 97422.24
    assert s["assessable_net_tax_difference"] == 74665.12
    assert s["potential_additional_tax"] == 159560.45

    # Ensure every required calculation breakdown column is preserved cleanly
    first_rec = out.records[0]
    for key in (
        "tax_rate",
        "construction_multiplier",
        "depreciation_percentage",
        "estimated_tax",
        "tax_difference",
        "discrepancy_percentage",
        "audit_status",
        "audit_reason",
        "audit_priority",
    ):
        assert key in first_rec

    json.dumps(out.records, allow_nan=False)
    json.dumps(s, allow_nan=False)


def test_v2_floating_point_boundary_protection_and_invalid_record_rejection() -> None:
    # (57.0 - 54.15) / 57.0 * 100 yields 5.000000000000005 in IEEE-754 float64
    edge_df = pd.DataFrame(
        [
            {
                "property_id": "FP_5_BOUND",
                "ward_no": 1,
                "property_type": "Industrial",
                "latitude": 13.05,
                "longitude": 80.20,
                "area_sqft": 19,
                "built_up_area_sqft": 19,  # 19 * 3.00 * 1.00 * (1 - 0) = 57.0
                "land_area_sqft": 19,
                "construction_type": "Tiled",
                "building_age": 0,
                "assessment_year": 2026,
                "usage_type": "Industrial",
                "recorded_tax": 54.15,  # exact 95% of 57.0
            },
            {
                "property_id": "INF_ROW",
                "ward_no": 2,
                "property_type": "Residential",
                "latitude": 13.06,
                "longitude": 80.21,
                "area_sqft": np.inf,
                "built_up_area_sqft": -100,
                "land_area_sqft": 100,
                "construction_type": "Rcc",
                "building_age": -2,
                "assessment_year": 2026,
                "usage_type": "Residential",
                "recorded_tax": 1200.0,
            },
            {
                "property_id": "UNKNOWN_CAT",
                "ward_no": 3,
                "property_type": "Unknown",
                "latitude": 999.0,  # out of GIS range
                "longitude": 80.22,
                "area_sqft": 1000,
                "built_up_area_sqft": 1000,
                "land_area_sqft": 1000,
                "construction_type": "Bamboo",
                "building_age": 5,
                "assessment_year": 2026,
                "usage_type": "Residential",
                "recorded_tax": 2000.0,
            },
        ]
    )

    out = run_member2_pipeline(edge_df, tolerance_percentage=5.0, engine_version=ENGINE_VERSION_V2)
    by_id = {r["property_id"]: r for r in out.records}

    assert by_id["FP_5_BOUND"]["audit_status"] == "Matched"
    assert by_id["FP_5_BOUND"]["audit_priority"] == "None"
    assert by_id["INF_ROW"]["audit_status"] == "Missing data"
    assert by_id["INF_ROW"]["estimated_tax"] is None
    assert by_id["UNKNOWN_CAT"]["audit_status"] == "Missing data"
    assert by_id["UNKNOWN_CAT"]["gis_valid"] is False

    json.dumps(out.records, allow_nan=False)


def test_v2_temp_db_migration_preserves_staff_and_logs_without_leaking_v1_notes(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    db_file = tmp_path / "staged_v1_to_v2.db"
    configure_database(f"sqlite:///{db_file}")

    # Phase 1 inside isolated DB: Boot as member2-v1.0, seed V1, add staff + activity + V1 assessor note
    monkeypatch.setenv("CIVIC_ATLAS_ENGINE_VERSION", "member2-v1.0")
    with TestClient(app) as v1_client:
        with SessionLocal() as db:
            create_staff_user(
                db,
                username="mig_admin",
                email="mig_admin@civic.local",
                full_name="Migration Admin",
                role="Administrator",
                password="MigAdminPassword!2026",
            )
            create_staff_user(
                db,
                username="mig_auditor",
                email="mig_auditor@civic.local",
                full_name="Migration Auditor",
                role="Auditor / Viewer",
                password="MigAuditorPassword!2026",
            )
        assert v1_client.get("/api/health").json()["engine_version"] == "member2-v1.0"
        login_res = v1_client.post(
            "/api/auth/login",
            json={"identifier": "mig_admin", "password": "MigAdminPassword!2026"},
        )
        assert login_res.status_code == 200
        csrf = login_res.json()["csrf_token"]

        # Record a V1 human verification note on P0001 before migrating
        p1 = v1_client.get("/api/properties/P0001").json()
        patch_res = v1_client.patch(
            f"/api/audit/{p1['audit_id']}/verification",
            json={"verification_status": "Verified", "assessor_notes": "V1 legacy note on P0001"},
            headers={"X-CSRF-Token": csrf},
        )
        assert patch_res.status_code == 200

    # Switch staged runtime env to member2-v2.0 cleanly on the same temp DB
    monkeypatch.setenv("CIVIC_ATLAS_ENGINE_VERSION", ENGINE_VERSION_V2)
    ver, meth = get_engine_metadata()
    assert ver == ENGINE_VERSION_V2
    assert meth == METHODOLOGY_VERSION_V2

    with TestClient(app) as v2_client:
        # Preserve staff & login via restored/authenticated admin session
        adm_res = v2_client.post(
            "/api/auth/login",
            json={"identifier": "mig_admin", "password": "MigAdminPassword!2026"},
        )
        assert adm_res.status_code == 200
        v2_csrf = adm_res.json()["csrf_token"]

        # Replace V1 dataset with V2 raw_properties.csv via authenticated CSV upload endpoint
        v2_csv_bytes = (V2_DIR / "raw_properties.csv").read_bytes()
        up_res = v2_client.post(
            "/api/data/upload?is_demonstration_data=true",
            files={"file": ("raw_properties.csv", v2_csv_bytes, "text/csv")},
            headers={"X-CSRF-Token": v2_csrf},
        )
        assert up_res.status_code == 200, up_res.text

        health = v2_client.get("/api/health").json()
        assert health["engine_version"] == "member2-v2.0"
        assert health["methodology_version"] == "2026.2-tn-demo-v2"
        assert health["property_count"] == 500

        dash = v2_client.get("/api/dashboard/summary").json()
        assert dash["total_properties"] == 500
        assert dash["matched_count"] == 341
        assert dash["under_assessed_count"] == 90
        assert dash["over_assessed_count"] == 50
        assert dash["missing_data_count"] == 19
        assert dash["assessable_count"] == 481
        assert dash["recorded_tax_sum"] == 2626278.41
        assert dash["estimated_tax_sum"] == 2798365.77
        assert dash["comparable_estimated_tax_sum"] == 2700943.53
        assert dash["missing_recorded_estimated_tax_sum"] == 97422.24
        assert dash["assessable_net_tax_difference"] == 74665.12
        assert dash["potential_additional_tax"] == 159560.45
        json.dumps(dash, allow_nan=False)

        # Old V1 assessor note on P0001 must NOT bleed onto replacement V2 P0001
        v2_p1 = v2_client.get("/api/properties/P0001").json()
        assert v2_p1["verification_status"] == "Unreviewed"
        assert v2_p1["assessor_notes"] is None
        assert v2_p1["engine_version"] == "member2-v2.0"

        # Historical staff users & activity logs (including V1 verification & V2 upload) remain intact
        with SessionLocal() as db:
            users = {u.username for u in db.scalars(select(StaffUser)).all()}
            assert {"mig_admin", "mig_auditor"} <= users
            actions = {a.action for a in db.scalars(select(ActivityLog)).all()}
            assert {"audit.verify", "dataset.upload", "auth.login"} <= actions

        # Verify Auditor RBAC remains strictly enforced on staged V2 engine
        aud_res = v2_client.post(
            "/api/auth/login",
            json={"identifier": "mig_auditor", "password": "MigAuditorPassword!2026"},
        )
        assert aud_res.status_code == 200
        assert (
            v2_client.post(
                "/api/assessment/run",
                json={"tolerance_percentage": 5.0},
                headers={"X-CSRF-Token": aud_res.json()["csrf_token"]},
            ).status_code
            == 403
        )


def test_rollback_from_v2_to_v1_via_env_and_backup(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Verify controlled rollback to member2-v1.0 using CIVIC_ATLAS_ENGINE_VERSION and pre-cutover backup."""
    monkeypatch.delenv("CIVIC_ATLAS_ENGINE_VERSION", raising=False)
    default_ver, default_meth = get_engine_metadata()
    assert default_ver == "member2-v2.0"
    assert default_meth == "2026.2-tn-demo-v2"

    monkeypatch.setenv("CIVIC_ATLAS_ENGINE_VERSION", "member2-v1.0")
    v1_ver, v1_meth = get_engine_metadata()
    assert v1_ver == "member2-v1.0"
    assert v1_meth == "2026.1-tn-demo"

    backup_src = ROOT / "data" / "private" / "civic_atlas_pre_v2_cutover.db"
    rollback_db = tmp_path / "rollback_v1_verify.db"
    if backup_src.exists():
        shutil.copy2(backup_src, rollback_db)
    configure_database(f"sqlite:///{rollback_db}")

    with TestClient(app) as rb_client:
        health = rb_client.get("/api/health").json()
        assert health["engine_version"] == "member2-v1.0"
        assert health["methodology_version"] == "2026.1-tn-demo"
        assert health["property_count"] == 500

        with SessionLocal() as db:
            create_staff_user(
                db,
                username="rb_viewer",
                email="rb_viewer@civic.local",
                full_name="Rollback Viewer",
                role="Auditor / Viewer",
                password="RollbackViewerPassword!2026",
            )
        login_res = rb_client.post(
            "/api/auth/login",
            json={"identifier": "rb_viewer", "password": "RollbackViewerPassword!2026"},
        )
        assert login_res.status_code == 200
        dash = rb_client.get("/api/dashboard/summary").json()
        assert dash["total_properties"] == 500
        assert dash["assessable_count"] == 317
        assert dash["recorded_tax_sum"] == 1509954.45
        assert dash["estimated_tax_sum"] == 1550076.13
        assert dash["potential_additional_tax"] == 90612.39
