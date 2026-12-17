"""Comprehensive automated security, Argon2id, session, CSRF, and RBAC tests."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

from app.cli import main as cli_main
from app.core.security import hash_password, hash_session_token, verify_password
from app.database.session import SessionLocal, configure_database
from app.main import app
from app.models.auth import ActivityLog, StaffUser, UserSession
from app.services.auth_service import create_staff_user


def _build_client(tmp_path: Path, name: str = "sec.db") -> TestClient:
    db_file = tmp_path / name
    configure_database(f"sqlite:///{db_file}")
    return TestClient(app)


def _seed_three_roles() -> None:
    with SessionLocal() as db:
        create_staff_user(
            db,
            username="sec_admin",
            email="sec_admin@civic.local",
            full_name="Civic Admin",
            role="Administrator",
            password="AdminStrongPassword!2026",
        )
        create_staff_user(
            db,
            username="sec_assessor",
            email="sec_assessor@civic.local",
            full_name="Civic Assessor",
            role="Municipal Assessor",
            password="AssessorStrongPassword!2026",
        )
        create_staff_user(
            db,
            username="sec_auditor",
            email="sec_auditor@civic.local",
            full_name="Civic Auditor",
            role="Auditor / Viewer",
            password="AuditorStrongPassword!2026",
        )


def test_argon2id_hashing_and_short_password_rejection() -> None:
    digest_a = hash_password("MunicipalTaxAudit!2026")
    digest_b = hash_password("MunicipalTaxAudit!2026")
    assert digest_a.startswith("$argon2id$")
    assert digest_b.startswith("$argon2id$")
    assert digest_a != digest_b  # Unique random salt per call
    assert verify_password("MunicipalTaxAudit!2026", digest_a) is True
    assert verify_password("WrongPassword!2026", digest_a) is False

    with pytest.raises(ValueError):
        hash_password("short")


def test_unauthenticated_api_access_blocked_and_health_public(tmp_path: Path) -> None:
    with _build_client(tmp_path, "unauth.db") as client:
        assert client.get("/api/health").status_code == 200
        for protected_path in (
            "/api/auth/me",
            "/api/properties",
            "/api/properties/P0001",
            "/api/dashboard/summary",
            "/api/gis/properties",
            "/api/assessment/results",
            "/api/audit/results",
            "/api/audit/export",
            "/api/data/history",
            "/api/admin/users",
            "/api/admin/activity-logs",
        ):
            res = client.get(protected_path)
            assert res.status_code == 401, f"Expected 401 on {protected_path}, got {res.status_code}"
            assert res.json()["error"]["code"] == "AUTHENTICATION_REQUIRED"


def test_login_logout_expiration_and_rate_limiting(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("CIVIC_ATLAS_LOGIN_MAX_ATTEMPTS", "3")
    monkeypatch.setenv("CIVIC_ATLAS_LOGIN_WINDOW_SECONDS", "300")

    with _build_client(tmp_path, "auth_flow.db") as client:
        _seed_three_roles()

        # Login with email & verify HttpOnly cookie + CSRF token + no password in response
        ok_res = client.post(
            "/api/auth/login",
            json={"identifier": "sec_assessor@civic.local", "password": "AssessorStrongPassword!2026"},
        )
        assert ok_res.status_code == 200
        body = ok_res.json()
        assert body["username"] == "sec_assessor"
        assert body["role"] == "Municipal Assessor"
        assert "password" not in body and "password_hash" not in body
        assert "civic_atlas_session" in ok_res.cookies
        csrf = body["csrf_token"]

        # Security response headers check
        assert ok_res.headers["x-content-type-options"] == "nosniff"
        assert ok_res.headers["x-frame-options"] == "DENY"

        # /api/auth/me restores session cleanly
        me_res = client.get("/api/auth/me")
        assert me_res.status_code == 200
        assert me_res.json()["username"] == "sec_assessor"

        # Logout invalidates session server-side; reusing captured cookie must fail
        saved_cookie = client.cookies.get("civic_atlas_session")
        logout_res = client.post("/api/auth/logout", headers={"X-CSRF-Token": csrf})
        assert logout_res.status_code == 200
        assert client.get("/api/auth/me").status_code == 401
        if saved_cookie:
            with TestClient(app) as replay_client:
                replay_client.cookies.set("civic_atlas_session", saved_cookie)
                reused = replay_client.get("/api/properties")
                assert reused.status_code == 401

        # Re-login and simulate expired session in DB
        relog = client.post(
            "/api/auth/login",
            json={"identifier": "sec_assessor", "password": "AssessorStrongPassword!2026"},
        )
        assert relog.status_code == 200
        token_val = client.cookies.get("civic_atlas_session")
        assert token_val is not None
        with SessionLocal() as db:
            sess = db.scalar(
                select(UserSession).where(UserSession.session_id_hash == hash_session_token(token_val))
            )
            assert sess is not None
            sess.expires_at = datetime.now(timezone.utc) - timedelta(minutes=5)
            db.commit()
        assert client.get("/api/auth/me").status_code == 401

        # Rate limit after 3 failed password attempts
        client.cookies.clear()
        for _ in range(3):
            bad = client.post(
                "/api/auth/login",
                json={"identifier": "sec_auditor", "password": "WrongPassword!"},
            )
            assert bad.status_code == 401

        blocked = client.post(
            "/api/auth/login",
            json={"identifier": "sec_auditor", "password": "AuditorStrongPassword!2026"},
        )
        assert blocked.status_code == 429
        assert blocked.json()["error"]["code"] == "RATE_LIMIT_EXCEEDED"


def test_rbac_permission_matrix_and_csrf_protection(tmp_path: Path) -> None:
    with _build_client(tmp_path, "rbac.db") as client:
        _seed_three_roles()
        sample_csv = (
            "property_id,ward_no,property_type,latitude,longitude,area_sqft,built_up_area_sqft,"
            "land_area_sqft,construction_type,building_age,assessment_year,usage_type,recorded_tax\n"
            "RB1,1,Residential,13.08,80.27,1200,1000,200,Rcc,10,2026,Self-Occupied,2280\n"
        ).encode("utf-8")

        # 1. Auditor / Viewer: read + export allowed; all mutations & admin routes return 403
        aud_login = client.post(
            "/api/auth/login",
            json={"identifier": "sec_auditor", "password": "AuditorStrongPassword!2026"},
        )
        assert aud_login.status_code == 200
        aud_csrf = aud_login.json()["csrf_token"]

        assert client.get("/api/properties").status_code == 200
        assert client.get("/api/dashboard/summary").status_code == 200
        assert client.get("/api/gis/properties").status_code == 200
        assert client.get("/api/audit/export").status_code == 200

        # Missing CSRF header on write must be rejected with 403 CSRF_VALIDATION_FAILED
        no_csrf = client.post("/api/assessment/run", json={"tolerance_percentage": 5.0})
        assert no_csrf.status_code == 403
        assert no_csrf.json()["error"]["code"] == "CSRF_VALIDATION_FAILED"

        # With valid CSRF, Auditor still gets 403 FORBIDDEN_ROLE on writes and admin routes
        for res in (
            client.post(
                "/api/assessment/run",
                json={"tolerance_percentage": 5.0},
                headers={"X-CSRF-Token": aud_csrf},
            ),
            client.patch(
                "/api/audit/1/verification",
                json={"verification_status": "Verified", "assessor_notes": "Unauthorized"},
                headers={"X-CSRF-Token": aud_csrf},
            ),
            client.post(
                "/api/data/validate",
                files={"file": ("r.csv", sample_csv, "text/csv")},
                headers={"X-CSRF-Token": aud_csrf},
            ),
            client.post(
                "/api/data/upload",
                files={"file": ("r.csv", sample_csv, "text/csv")},
                headers={"X-CSRF-Token": aud_csrf},
            ),
            client.get("/api/admin/users"),
            client.get("/api/admin/activity-logs"),
        ):
            assert res.status_code == 403
            assert res.json()["error"]["code"] == "FORBIDDEN_ROLE"

        client.post("/api/auth/logout", headers={"X-CSRF-Token": aud_csrf})

        # 2. Municipal Assessor: can verify & run assessments; cannot upload datasets or manage staff
        ass_login = client.post(
            "/api/auth/login",
            json={"identifier": "sec_assessor", "password": "AssessorStrongPassword!2026"},
        )
        ass_csrf = ass_login.json()["csrf_token"]

        audit_item = client.get("/api/audit/results?page=1&page_size=1").json()["items"][0]
        verify_ok = client.patch(
            f"/api/audit/{audit_item['audit_id']}/verification",
            json={
                "verification_status": "Verified",
                "assessor_notes": "=CMD|spoof attempt\nLine 2",
                "verified_by": "Spoofed Admin",
            },
            headers={"X-CSRF-Token": ass_csrf},
        )
        assert verify_ok.status_code == 200
        # Server enforces authenticated verified_by identity on PropertyDetail (never trusts client spoofing)
        detail = client.get(f"/api/properties/{audit_item['property_id']}")
        assert detail.status_code == 200
        assert detail.json()["verified_by"] == "Civic Assessor (sec_assessor)"

        # Verify CSV export neutralizes leading '=' formula and collapses newline
        exp = client.get(f"/api/audit/export?search={audit_item['property_id']}")
        assert exp.status_code == 200
        assert "'=CMD|spoof attempt Line 2" in exp.text

        assert (
            client.post(
                "/api/assessment/run",
                json={"tolerance_percentage": 5.0},
                headers={"X-CSRF-Token": ass_csrf},
            ).status_code
            == 200
        )
        assert (
            client.post(
                "/api/data/upload",
                files={"file": ("r.csv", sample_csv, "text/csv")},
                headers={"X-CSRF-Token": ass_csrf},
            ).status_code
            == 403
        )
        assert client.get("/api/admin/users").status_code == 403
        client.post("/api/auth/logout", headers={"X-CSRF-Token": ass_csrf})

        # 3. Administrator: can upload datasets, create/disable staff users, and inspect activity logs
        adm_login = client.post(
            "/api/auth/login",
            json={"identifier": "sec_admin", "password": "AdminStrongPassword!2026"},
        )
        adm_csrf = adm_login.json()["csrf_token"]

        assert (
            client.post(
                "/api/data/upload",
                files={"file": ("r.csv", sample_csv, "text/csv")},
                headers={"X-CSRF-Token": adm_csrf},
            ).status_code
            == 200
        )

        # Create user, verify self-demote guard, disable new user cleanly
        created = client.post(
            "/api/admin/users",
            json={
                "username": "field_staff1",
                "email": "field1@civic.local",
                "full_name": "Field Officer One",
                "role": "Municipal Assessor",
                "password": "FieldOfficerPassword!2026",
            },
            headers={"X-CSRF-Token": adm_csrf},
        )
        assert created.status_code == 200
        new_id = created.json()["id"]
        assert client.patch(
            f"/api/admin/users/{adm_login.json()['id']}",
            json={"is_active": False},
            headers={"X-CSRF-Token": adm_csrf},
        ).status_code == 400
        assert client.patch(
            f"/api/admin/users/{new_id}",
            json={"is_active": False},
            headers={"X-CSRF-Token": adm_csrf},
        ).status_code == 200

        logs = client.get("/api/admin/activity-logs?page=1&page_size=50")
        assert logs.status_code == 200
        actions = {row["action"] for row in logs.json()["items"]}
        assert {"auth.login", "audit.verify", "assessment.run", "dataset.upload", "admin.user_create"} <= actions
        with SessionLocal() as db:
            db.scalar(select(ActivityLog.id).limit(1))
            assert db.scalar(select(StaffUser).where(StaffUser.username == "field_staff1")).is_active is False


def test_upload_size_limit_invalid_requests_and_cli_provisioning(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("CIVIC_ATLAS_MAX_UPLOAD_BYTES", "1200")
    monkeypatch.setenv("CLI_TEST_PASS", "CliProvisionedSecret!2026")

    db_file = tmp_path / "cli_and_limits.db"
    monkeypatch.setenv("CIVIC_ATLAS_DATABASE_URL", f"sqlite:///{db_file}")
    configure_database(f"sqlite:///{db_file}")

    with TestClient(app) as client:
        rc = cli_main(
            [
                "create-admin",
                "--username",
                "cli_root_admin",
                "--email",
                "root@civic.local",
                "--full-name",
                "Root CLI Admin",
                "--password-env",
                "CLI_TEST_PASS",
            ]
        )
        assert rc == 0

        login_res = client.post(
            "/api/auth/login",
            json={"identifier": "cli_root_admin", "password": "CliProvisionedSecret!2026"},
        )
        assert login_res.status_code == 200
        csrf = login_res.json()["csrf_token"]

        oversized = b"property_id,ward_no\n" + (b"P1,1\n" * 400)
        up_big = client.post(
            "/api/data/validate",
            files={"file": ("big.csv", oversized, "text/csv")},
            headers={"X-CSRF-Token": csrf},
        )
        assert up_big.status_code == 413
        assert up_big.json()["error"]["code"] == "FILE_TOO_LARGE"

        # Invalid long search query rejected safely by Pydantic/Query validation
        long_q = client.get(f"/api/properties?search={'A' * 200}")
        assert long_q.status_code == 422


def test_cross_site_login_live_revocation_role_downgrade_and_pw_change(tmp_path: Path) -> None:
    with _build_client(tmp_path, "deep_sec.db") as adm_client:
        _seed_three_roles()

        # 1. Cross-site login attempts rejected cleanly with 403 CROSS_SITE_LOGIN_BLOCKED
        bad_origin = adm_client.post(
            "/api/auth/login",
            json={"identifier": "sec_admin", "password": "AdminStrongPassword!2026"},
            headers={"Origin": "https://attacker.example"},
        )
        assert bad_origin.status_code == 403
        assert bad_origin.json()["error"]["code"] == "CROSS_SITE_LOGIN_BLOCKED"

        bad_sec_fetch = adm_client.post(
            "/api/auth/login",
            json={"identifier": "sec_admin", "password": "AdminStrongPassword!2026"},
            headers={"Sec-Fetch-Site": "cross-site"},
        )
        assert bad_sec_fetch.status_code == 403
        assert bad_sec_fetch.json()["error"]["code"] == "CROSS_SITE_LOGIN_BLOCKED"

        # 2. Same-origin login succeeds for both Admin and Assessor in separate clients
        adm_res = adm_client.post(
            "/api/auth/login",
            json={"identifier": "sec_admin", "password": "AdminStrongPassword!2026"},
            headers={"Origin": "http://localhost:5173", "Sec-Fetch-Site": "same-origin"},
        )
        assert adm_res.status_code == 200
        adm_csrf = adm_res.json()["csrf_token"]

        with TestClient(app) as staff_client:
            ass_res = staff_client.post(
                "/api/auth/login",
                json={"identifier": "sec_assessor", "password": "AssessorStrongPassword!2026"},
            )
            assert ass_res.status_code == 200
            ass_csrf = ass_res.json()["csrf_token"]
            ass_id = ass_res.json()["id"]

            # Password change rejects invalid current password and persists valid change
            bad_pw = staff_client.post(
                "/api/auth/change-password",
                json={"current_password": "WrongPassword!", "new_password": "NewStrongPass!2026"},
                headers={"X-CSRF-Token": ass_csrf},
            )
            assert bad_pw.status_code == 400
            ok_pw = staff_client.post(
                "/api/auth/change-password",
                json={"current_password": "AssessorStrongPassword!2026", "new_password": "NewStrongPass!2026"},
                headers={"X-CSRF-Token": ass_csrf},
            )
            assert ok_pw.status_code == 200

            # Immediate role downgrade by Admin takes effect on active Assessor session immediately
            down_res = adm_client.patch(
                f"/api/admin/users/{ass_id}",
                json={"role": "Auditor / Viewer"},
                headers={"X-CSRF-Token": adm_csrf},
            )
            assert down_res.status_code == 200
            blocked_run = staff_client.post(
                "/api/assessment/run",
                json={"tolerance_percentage": 5.0},
                headers={"X-CSRF-Token": ass_csrf},
            )
            assert blocked_run.status_code == 403

            # Disabling account by Admin immediately revokes active sessions on next request
            disable_res = adm_client.patch(
                f"/api/admin/users/{ass_id}",
                json={"is_active": False},
                headers={"X-CSRF-Token": adm_csrf},
            )
            assert disable_res.status_code == 200
            assert staff_client.get("/api/properties").status_code == 401
            assert staff_client.get("/api/auth/me").status_code == 401


def test_spoofed_forwarded_headers_cannot_bypass_login_rate_limit(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("CIVIC_ATLAS_LOGIN_MAX_ATTEMPTS", "2")
    monkeypatch.setenv("CIVIC_ATLAS_LOGIN_WINDOW_SECONDS", "300")

    with _build_client(tmp_path, "xff_spoof.db") as client:
        _seed_three_roles()
        # IP threshold = max_attempts * 3 = 6 across distinct identifiers.
        # Rotating X-Forwarded-For on every request must NOT evade per-IP throttling.
        for idx in range(6):
            res = client.post(
                "/api/auth/login",
                json={"identifier": f"spray_user_{idx}", "password": "WrongPassword!2026"},
                headers={"X-Forwarded-For": f"198.51.100.{idx + 1}"},
            )
            assert res.status_code == 401

        blocked = client.post(
            "/api/auth/login",
            json={"identifier": "spray_user_final", "password": "WrongPassword!2026"},
            headers={"X-Forwarded-For": "203.0.113.99"},
        )
        assert blocked.status_code == 429
        assert blocked.json()["error"]["code"] == "RATE_LIMIT_EXCEEDED"


