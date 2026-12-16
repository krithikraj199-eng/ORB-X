"""End-to-end FastAPI integration tests across dashboard, GIS, assessment, audit, and data upload."""

import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.database.session import SessionLocal, configure_database
from app.main import app
from app.services.auth_service import create_staff_user


@pytest.fixture()
def client(tmp_path: Path):
    db_file = tmp_path / "api_integration.db"
    configure_database(f"sqlite:///{db_file}")
    with TestClient(app) as test_client:
        with SessionLocal() as db:
            create_staff_user(
                db,
                username="test_admin",
                email="test_admin@civic.local",
                full_name="Test Administrator",
                role="Administrator",
                password="EphemeralTestPassword!2026",
            )
        login_res = test_client.post(
            "/api/auth/login",
            json={"identifier": "test_admin", "password": "EphemeralTestPassword!2026"},
        )
        assert login_res.status_code == 200
        test_client.headers.update({"X-CSRF-Token": login_res.json()["csrf_token"]})
        yield test_client


def test_dashboard_summary_and_json_nan_safety(client: TestClient) -> None:
    dash_res = client.get("/api/dashboard/summary")
    assert dash_res.status_code == 200
    dash = dash_res.json()
    assert dash["total_properties"] == 500
    assert dash["total_wards"] == 20
    assert dash["assessable_count"] == 481
    assert dash["missing_data_count"] == 19
    assert dash["recorded_tax_sum"] == 2626278.41
    assert dash["estimated_tax_sum"] == 2798365.77
    assert dash["comparable_estimated_tax_sum"] == 2700943.53
    assert dash["missing_recorded_estimated_tax_sum"] == 97422.24
    assert dash["assessable_net_tax_difference"] == 74665.12
    assert dash["potential_additional_tax"] == 159560.45
    assert len(dash["ward_breakdown"]) == 20

    # Strict JSON validation (allow_nan=False) on full 500-row payloads
    props_res = client.get("/api/properties?page=1&page_size=500")
    assert props_res.status_code == 200
    props_payload = props_res.json()
    assert len(props_payload["items"]) == 500
    json.dumps(props_payload, allow_nan=False)

    audit_res = client.get("/api/audit/results?page=1&page_size=500")
    assert audit_res.status_code == 200
    json.dumps(audit_res.json(), allow_nan=False)


def test_gis_properties_filter_and_bounds(client: TestClient) -> None:
    res = client.get("/api/gis/properties")
    assert res.status_code == 200
    body = res.json()
    assert body["total_valid_markers"] > 0
    assert body["total_valid_markers"] + body["excluded_invalid_gis_count"] == 500
    for marker in body["items"]:
        assert -90.0 <= marker["latitude"] <= 90.0
        assert -180.0 <= marker["longitude"] <= 180.0

    ward_res = client.get("/api/gis/properties?ward=5&audit_status=Under-assessed")
    assert ward_res.status_code == 200
    for marker in ward_res.json()["items"]:
        assert marker["ward_no"] == 5
        assert marker["audit_status"] == "Under-assessed"


def test_assessment_run_and_human_verification_decoupling(client: TestClient) -> None:
    # Find one flagged record and apply human verification
    audit_res = client.get("/api/audit/results?audit_status=Under-assessed&page=1&page_size=1")
    assert audit_res.status_code == 200
    target = audit_res.json()["items"][0]
    audit_id = target["audit_id"]
    orig_status = target["audit_status"]

    patch_res = client.patch(
        f"/api/audit/{audit_id}/verification",
        json={
            "verification_status": "Verified",
            "assessor_notes": "Site measurement confirmed.",
            "verified_by": "Inspector A",
        },
    )
    assert patch_res.status_code == 200
    patched = patch_res.json()
    assert patched["verification_status"] == "Verified"
    assert patched["audit_status"] == orig_status
    assert patched["assessor_notes"] == "Site measurement confirmed."

    # Re-run assessment engine with higher tolerance (10%) and confirm verification note persists
    run_res = client.post("/api/assessment/run", json={"tolerance_percentage": 10.0})
    assert run_res.status_code == 200
    run_body = run_res.json()
    assert run_body["latest_run"]["tolerance_percentage"] == 10.0

    detail_res = client.get(f"/api/properties/{target['property_id']}")
    assert detail_res.status_code == 200
    assert detail_res.json()["verification_status"] == "Verified"
    assert detail_res.json()["assessor_notes"] == "Site measurement confirmed."


def test_audit_export_csv_and_data_upload_workflow(client: TestClient) -> None:
    export_res = client.get("/api/audit/export?audit_status=Under-assessed")
    assert export_res.status_code == 200
    assert "text/csv" in export_res.headers["content-type"]
    lines = [line for line in export_res.text.strip().splitlines() if line]
    assert len(lines) == 91  # header + 90 Under-assessed rows

    # Validate bad CSV missing required columns
    bad_csv = b"property_id,ward_no\nBAD_1,1\n"
    val_bad = client.post("/api/data/validate", files={"file": ("bad.csv", bad_csv, "text/csv")})
    assert val_bad.status_code == 200
    assert val_bad.json()["valid"] is False

    # Upload bad CSV must reject with 422 without modifying existing 500 properties
    upload_bad = client.post("/api/data/upload", files={"file": ("bad.csv", bad_csv, "text/csv")})
    assert upload_bad.status_code == 422
    assert client.get("/api/health").json()["property_count"] == 500

    # Upload valid small CSV (with one duplicate + one invalid coord) and inspect history
    good_csv = (
        "property_id,ward_no,property_type,latitude,longitude,area_sqft,built_up_area_sqft,"
        "land_area_sqft,construction_type,building_age,assessment_year,usage_type,recorded_tax\n"
        "UP_01,1,Residential,13.08,80.27,1200,1000,200,Rcc,10,2026,Self-Occupied,2280\n"
        "UP_01,1,Residential,13.08,80.27,1200,1000,200,Rcc,10,2026,Self-Occupied,999\n"
        "UP_02,2,Commercial,999.0,80.27,1200,500,700,Tiled,0,2026,Rented,1500\n"
    ).encode("utf-8")

    val_ok = client.post("/api/data/validate", files={"file": ("upload.csv", good_csv, "text/csv")})
    assert val_ok.status_code == 200
    vbody = val_ok.json()
    assert vbody["valid"] is True
    assert vbody["duplicate_rows_removed"] == 1
    assert vbody["invalid_gis_count"] == 1

    up_ok = client.post("/api/data/upload", files={"file": ("upload.csv", good_csv, "text/csv")})
    assert up_ok.status_code == 200
    ubody = up_ok.json()
    assert ubody["summary"]["total_properties"] == 2
    assert ubody["summary"]["gis_valid_count"] == 1
    assert ubody["summary"]["gis_invalid_count"] == 1

    hist_res = client.get("/api/data/history")
    assert hist_res.status_code == 200
    assert len(hist_res.json()["items"]) == 2
