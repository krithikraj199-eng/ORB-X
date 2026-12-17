"""Non-destructive live PostgreSQL verification runner for an isolated Neon test branch."""

from __future__ import annotations

import os
import sys
from concurrent.futures import ThreadPoolExecutor

from fastapi.testclient import TestClient
from sqlalchemy import inspect, select, text

from app.assessment_engine.adapter import get_engine_metadata
from app.database.session import (
    SessionLocal,
    configure_database,
    init_db,
    inspect_postgresql_tls,
)
from app.main import app
from app.models.auth import StaffUser
from app.models.property import Property
from app.services.auth_service import create_staff_user
from app.services.property_service import get_dashboard_summary
from app.services.seed_data import seed_member2_dataset

EXPECTED_TABLES = {
    "staff_users",
    "user_sessions",
    "login_attempts",
    "activity_logs",
    "dataset_import_history",
    "assessment_runs",
    "properties",
    "assessment_results",
    "audit_findings",
}


def run_live_verification(direct_url: str, pooled_url: str | None = None) -> int:
    """Verify schema, 500-row V2 parity, auth/RBAC, rate-limiting, concurrency, GIS, and audit on PostgreSQL."""
    # Safety guard: refuse to target non-PostgreSQL unless explicitly testing PostgreSQL live branch.
    pg_direct = configure_database(direct_url)
    if pg_direct.dialect.name != "postgresql":
        raise RuntimeError(f"Expected a PostgreSQL URL, got dialect '{pg_direct.dialect.name}'.")

    parsed_host = pg_direct.url.host or "postgres"
    print(f"[1/7] Connected DIRECT PostgreSQL endpoint host={parsed_host} (credentials redacted)")

    init_db()
    with SessionLocal() as db:
        tls_info = inspect_postgresql_tls(db, require_tls=True)

        # Check all 9 tables exist
        tables = set(inspect(pg_direct).get_table_names())
        missing = EXPECTED_TABLES - tables
        assert not missing, f"Missing tables on PostgreSQL: {sorted(missing)}"
        print(
            "[2/7] Verified client TLS=True "
            f"(sslmode={tls_info['sslmode']}, channel_binding={tls_info['channel_binding']}, "
            f"protocol={tls_info['tls_protocol']}, server_backend_ssl={tls_info['server_backend_ssl']}) "
            f"and all {len(EXPECTED_TABLES)} application tables exist."
        )

        count1 = seed_member2_dataset(db)
        count2 = seed_member2_dataset(db)
        assert count1 == 500 and count2 == 500, f"Expected idempotent 500 properties, got {count1}, {count2}"

        summary = get_dashboard_summary(db)
        assert summary.total_properties == 500
        assert summary.total_wards == 20
        assert summary.matched_count == 341
        assert summary.under_assessed_count == 90
        assert summary.over_assessed_count == 50
        assert summary.missing_data_count == 19
        assert summary.assessable_count == 481
        assert summary.priority_counts.get("High") == 140
        assert summary.priority_counts.get("Needs Verification") == 19
        assert summary.recorded_tax_sum == 2626278.41
        assert summary.estimated_tax_sum == 2798365.77
        assert summary.comparable_estimated_tax_sum == 2700943.53
        assert summary.net_tax_difference == 74665.12
        assert summary.potential_additional_tax == 159560.45
        eng, meth = get_engine_metadata()
        print(f"[3/7] Verified 500 parcels, 20 wards, and Assessment Engine v2.0 ({eng}/{meth}) financial totals.")

        # Provision isolated test accounts if missing
        for uname, role, pw in (
            ("neon_test_admin", "Administrator", "NeonVerifyAdmin!2026"),
            ("neon_test_viewer", "Auditor / Viewer", "NeonVerifyViewer!2026"),
        ):
            existing = db.scalar(select(StaffUser).where(StaffUser.username == uname))
            if existing is None:
                create_staff_user(
                    db,
                    username=uname,
                    email=f"{uname}@orbx-test.local",
                    full_name=f"Test {role}",
                    role=role,
                    password=pw,
                )

    pg_direct.dispose()

    # Switch to pooled URL (if supplied) for normal application runtime tests
    active_runtime_url = pooled_url or direct_url
    pg_pool = configure_database(active_runtime_url)
    print(f"[4/7] Switched runtime engine to pooled PostgreSQL host={pg_pool.url.host or 'postgres'}.")

    # Verify rollback isolation AND client-side TLS on the pooled connection
    with SessionLocal() as db:
        pooled_tls = inspect_postgresql_tls(db, require_tls=True)
        assert pooled_tls["tls_active"] is True
        first_prop = db.scalar(select(Property).where(Property.property_id == "P0004"))
        assert first_prop is not None
        orig_notes = "neon-rollback-check"
        db.execute(text("UPDATE properties SET usage_type = :v WHERE property_id = 'P0004'"), {"v": orig_notes})
        db.rollback()
        db.expire_all()
        reloaded = db.scalar(select(Property).where(Property.property_id == "P0004"))
        assert reloaded is not None and reloaded.usage_type == "Residential"

    # Login, session persistence across TestClient restart, RBAC, XFF spoofing protection, GIS, Audit, Concurrency
    saved_session_cookie: str | None = None
    with TestClient(app) as client:
        # 1) Viewer RBAC verification
        v_login = client.post(
            "/api/auth/login",
            json={"identifier": "neon_test_viewer", "password": "NeonVerifyViewer!2026"},
        )
        assert v_login.status_code == 200
        v_csrf = v_login.json()["csrf_token"]
        blocked_run = client.post(
            "/api/assessment/run",
            json={"tolerance_percentage": 5.0},
            headers={"X-CSRF-Token": v_csrf},
        )
        assert blocked_run.status_code == 403

        # 2) Admin login & cookie persistence
        a_login = client.post(
            "/api/auth/login",
            json={"identifier": "neon_test_admin", "password": "NeonVerifyAdmin!2026"},
        )
        assert a_login.status_code == 200
        a_csrf = a_login.json()["csrf_token"]
        saved_session_cookie = client.cookies.get("civic_atlas_session")
        assert saved_session_cookie

        # 3) GIS markers + P0004 + Audit verification patch
        gis = client.get("/api/gis/properties")
        assert gis.status_code == 200 and gis.json()["total_valid_markers"] == 500
        p4 = client.get("/api/properties/P0004")
        assert p4.status_code == 200
        audit_id = p4.json()["audit_id"]
        patch_res = client.patch(
            f"/api/audit/{audit_id}/verification",
            json={"verification_status": "Verified", "assessor_notes": "Neon isolated PG check."},
            headers={"X-CSRF-Token": a_csrf},
        )
        assert patch_res.status_code == 200
        assert patch_res.json()["audit_status"] == "Under-assessed"
        assert patch_res.json()["verification_status"] == "Verified"
        print("[5/7] Verified transaction rollback, RBAC (403 Viewer / 200 Admin), GIS (500 markers), and Audit patch.")

        # 4) Concurrent pooled reads
        def _concurrent_query(idx: int) -> int:
            r = client.get("/api/dashboard/summary" if idx % 2 == 0 else "/api/properties/P0004")
            return r.status_code

        with ThreadPoolExecutor(max_workers=5) as pool:
            codes = list(pool.map(_concurrent_query, range(10)))
        assert all(c == 200 for c in codes)

        # 5) Rate limit protection even when rotating X-Forwarded-For headers
        for idx in range(16):
            r = client.post(
                "/api/auth/login",
                json={"identifier": f"neon_spray_{idx}", "password": "WrongPassword!99"},
                headers={"X-Forwarded-For": f"198.51.100.{idx + 1}"},
            )
            if r.status_code == 429:
                print(f"[6/7] Verified concurrent pooled requests and X-Forwarded-For anti-spoof rate limiting (429 at attempt {idx + 1}).")
                break
        else:
            raise AssertionError("Expected 429 rate-limit response across spoofed X-Forwarded-For attempts.")

    # Simulate container/process restart with a brand-new TestClient restoring session from Neon PostgreSQL
    with TestClient(app) as client_after_restart:
        client_after_restart.cookies.set("civic_atlas_session", saved_session_cookie)
        me_after = client_after_restart.get("/api/auth/me")
        assert me_after.status_code == 200 and me_after.json()["username"] == "neon_test_admin"
        p4_after = client_after_restart.get("/api/properties/P0004")
        assert p4_after.status_code == 200 and p4_after.json()["verification_status"] == "Verified"
        print("[7/7] Verified session persistence and audit persistence across simulated restart.")

    pg_pool.dispose()
    return 0


def main() -> int:
    direct = os.getenv("ORBX_TEST_DIRECT_URL") or os.getenv("CIVIC_ATLAS_DATABASE_URL")
    pooled = os.getenv("ORBX_TEST_POOLED_URL")
    if not direct:
        print(
            "Error: Set ORBX_TEST_DIRECT_URL (or CIVIC_ATLAS_DATABASE_URL) to an isolated Neon test branch URI.",
            file=sys.stderr,
        )
        return 1
    try:
        return run_live_verification(direct, pooled)
    except Exception as exc:
        print(f"Live PostgreSQL verification failed: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
