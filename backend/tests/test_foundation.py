"""Foundation health and property endpoint tests backed by Member 2 live dataset."""

from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.database.session import SessionLocal, configure_database
from app.main import app
from app.services.auth_service import create_staff_user


@pytest.fixture()
def client(tmp_path: Path):
    db_file = tmp_path / "test_civic_atlas.db"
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


def test_health_endpoint(client: TestClient) -> None:
    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["database_connected"] is True
    assert body["property_count"] == 500
    assert body["total_wards"] == 20
    assert body["is_demonstration_data"] is True
    assert body["assessment_engine_mode"] == "member2_live"

    head_res = client.head("/api/health")
    assert head_res.status_code == 200
    assert head_res.content == b""


def test_list_properties_pagination_and_filters(client: TestClient) -> None:
    res = client.get("/api/properties?page=1&page_size=25")
    assert res.status_code == 200
    body = res.json()
    assert body["total"] == 500
    assert len(body["items"]) == 25
    assert body["total_pages"] == 20
    assert body["wards"] == list(range(1, 21))

    ward_res = client.get("/api/properties?ward=1")
    assert ward_res.status_code == 200
    ward_body = ward_res.json()
    assert ward_body["total"] > 0
    assert all(item["ward_no"] == 1 for item in ward_body["items"])

    search_res = client.get("/api/properties?search=P0001")
    assert search_res.status_code == 200
    assert search_res.json()["total"] == 1
    assert search_res.json()["items"][0]["property_id"] == "P0001"


def test_get_property_detail_and_404(client: TestClient) -> None:
    ok_res = client.get("/api/properties/P0001")
    assert ok_res.status_code == 200
    detail = ok_res.json()
    assert detail["property_id"] == "P0001"
    assert detail["audit_status"] in {"Matched", "Under-assessed", "Over-assessed", "Missing data"}

    missing_res = client.get("/api/properties/NON-EXISTENT-PROP")
    assert missing_res.status_code == 404
    err = missing_res.json()
    assert err["error"]["code"] == "PROPERTY_NOT_FOUND"
