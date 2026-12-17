"""PostgreSQL compatibility, Neon URL normalization, DDL compilation, CLI idempotency, and concurrency tests."""

from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import schema
from sqlalchemy.dialects import postgresql

from app.cli import main as cli_main
from app.database.session import (
    Base,
    SessionLocal,
    configure_database,
    init_db,
    inspect_postgresql_tls,
    normalize_database_url,
)
from app.main import app
from app.postgres_init import initialize_and_verify
from app.services.property_service import _build_filtered_query
from app.services.seed_data import seed_member2_dataset


def test_neon_url_normalization_and_tls_defaults() -> None:
    pooled = normalize_database_url(
        "postgres://neondb_owner:secret@ep-holy-rain-pooler.ap-southeast-1.aws.neon.tech/neondb"
    )
    assert pooled.startswith("postgresql+psycopg://neondb_owner:secret@")
    assert "sslmode=require" in pooled

    direct = normalize_database_url(
        "postgresql://neondb_owner:secret@ep-holy-rain.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require"
    )
    assert direct.startswith("postgresql+psycopg://")
    assert "sslmode=require" in direct
    assert "channel_binding=require" in direct

    local_pg = normalize_database_url("postgresql://postgres:pw@127.0.0.1:5432/orbx")
    assert local_pg == "postgresql+psycopg://postgres:pw@127.0.0.1:5432/orbx"


def test_postgresql_engine_pooling_and_ddl_compilation(tmp_path: Path) -> None:
    fallback_db = tmp_path / "restore.db"
    pg_url = "postgresql://user:pass@ep-holy-rain-pooler.ap-southeast-1.aws.neon.tech/neondb"
    try:
        pg_engine = configure_database(pg_url)
        assert pg_engine.dialect.name == "postgresql"
        assert pg_engine.dialect.driver == "psycopg"
        assert pg_engine.pool._pre_ping is True
        assert pg_engine.pool._recycle == 300
        assert pg_engine.pool.size() == 3

        from app.models import auth as _auth_models  # noqa: F401
        from app.models import property as _prop_models  # noqa: F401

        pg_dialect = postgresql.dialect()
        table_names = [t.name for t in Base.metadata.sorted_tables]
        assert set(table_names) == {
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
        for table in Base.metadata.sorted_tables:
            ddl = str(schema.CreateTable(table).compile(dialect=pg_dialect))
            assert "CREATE TABLE" in ddl
            assert table.name in ddl

        stmt = _build_filtered_query(
            search="P0004",
            ward="20",
            property_type="Residential",
            audit_status="Under-assessed",
            gis_valid=True,
        )
        compiled = str(stmt.compile(dialect=pg_dialect))
        assert "ILIKE" in compiled
        assert "properties.gis_valid" in compiled
    finally:
        pg_engine.dispose()
        configure_database(f"sqlite:///{fallback_db}")
        init_db()


def test_idempotent_seeding_cli_and_concurrent_requests(tmp_path: Path, monkeypatch) -> None:
    db_path = tmp_path / "pg_compat_concurrent.db"
    configure_database(f"sqlite:///{db_path}")

    report1 = initialize_and_verify(seed=True)
    assert report1["properties_before"] == 0
    assert report1["properties_after"] == 500
    assert report1["matched"] == 341
    assert report1["under_assessed"] == 90
    assert report1["over_assessed"] == 50
    assert report1["missing_data"] == 19
    assert report1["recorded_tax_sum"] == 2626278.41
    assert report1["potential_additional_tax"] == 159560.45

    # Second call must be strictly idempotent without inserting duplicates
    report2 = initialize_and_verify(seed=True)
    assert report2["properties_before"] == 500
    assert report2["properties_after"] == 500

    with SessionLocal() as db:
        assert seed_member2_dataset(db) == 500

    # Non-interactive --if-missing provisioning works cleanly across repeated invocations
    monkeypatch.setenv("ORBX_TEST_PW", "RenderAdmin!2026")
    rc1 = cli_main(
        [
            "create-admin",
            "--username",
            "render_admin",
            "--email",
            "render_admin@orbx.local",
            "--full-name",
            "Render Admin",
            "--password-env",
            "ORBX_TEST_PW",
            "--if-missing",
        ]
    )
    rc2 = cli_main(
        [
            "create-admin",
            "--username",
            "render_admin",
            "--email",
            "render_admin@orbx.local",
            "--full-name",
            "Render Admin",
            "--password-env",
            "ORBX_TEST_PW",
            "--if-missing",
        ]
    )
    assert rc1 == 0 and rc2 == 0

    with TestClient(app) as client:
        login = client.post(
            "/api/auth/login",
            json={"identifier": "render_admin", "password": "RenderAdmin!2026"},
        )
        assert login.status_code == 200
        cookies = login.cookies

        def _hit_api(idx: int) -> tuple[int, int]:
            if idx % 2 == 0:
                res = client.get("/api/dashboard/summary", cookies=cookies)
                return res.status_code, res.json()["total_properties"]
            res = client.get("/api/properties/P0004", cookies=cookies)
            return res.status_code, int(round(res.json()["estimated_tax"]))

        with ThreadPoolExecutor(max_workers=6) as pool:
            results = list(pool.map(_hit_api, range(12)))

        for i, (code, val) in enumerate(results):
            assert code == 200
            assert val == (500 if i % 2 == 0 else 6096)


def test_inspect_postgresql_tls_encrypted_and_unencrypted_connections() -> None:
    """Verify pgconn.ssl_in_use check passes on Neon TLS proxy and fails on unencrypted sockets."""

    class _FakeExecResult:
        def __init__(self, row):
            self._row = row

        def first(self):
            return self._row

    def _build_fake_pg_session(*, ssl_in_use: bool, sslmode: str, channel_binding: str | None = None, server_ssl: bool = False, ssl_attr_proto: bytes | None = None):
        pgconn_attrs = {"ssl_in_use": ssl_in_use}
        if ssl_attr_proto is not None:
            pgconn_attrs["ssl_attribute"] = lambda key: ssl_attr_proto if key == b"protocol" else None

        params = {"sslmode": sslmode}
        if channel_binding is not None:
            params["channel_binding"] = channel_binding

        driver_conn = SimpleNamespace(
            pgconn=SimpleNamespace(**pgconn_attrs),
            info=SimpleNamespace(get_parameters=lambda: params),
        )
        sa_conn = SimpleNamespace(connection=SimpleNamespace(driver_connection=driver_conn))
        return SimpleNamespace(
            get_bind=lambda: SimpleNamespace(dialect=SimpleNamespace(name="postgresql")),
            connection=lambda: sa_conn,
            execute=lambda _stmt: _FakeExecResult((server_ssl,)),
        )

    # 1. Neon proxy pattern: client TLS active (ssl_in_use=True), server pg_stat_ssl=False, channel_binding=require
    neon_session = _build_fake_pg_session(
        ssl_in_use=True,
        sslmode="require",
        channel_binding="require",
        server_ssl=False,
    )
    tls_ok = inspect_postgresql_tls(neon_session, require_tls=True)  # type: ignore[arg-type]
    assert tls_ok["tls_active"] is True
    assert tls_ok["sslmode"] == "require"
    assert tls_ok["channel_binding"] == "require"
    assert tls_ok["server_backend_ssl"] is False
    assert tls_ok["tls_protocol"] is not None

    # 2. When Psycopg exposes pgconn.ssl_attribute(b"protocol"), return negotiated TLS protocol directly
    proto_session = _build_fake_pg_session(
        ssl_in_use=True,
        sslmode="verify-full",
        channel_binding="require",
        server_ssl=False,
        ssl_attr_proto=b"TLSv1.3",
    )
    tls_proto = inspect_postgresql_tls(proto_session, require_tls=True)  # type: ignore[arg-type]
    assert tls_proto["tls_protocol"] == "TLSv1.3"
    assert tls_proto["sslmode"] == "verify-full"

    # 3. Unencrypted client socket (ssl_in_use=False) must fail strictly
    unencrypted_session = _build_fake_pg_session(
        ssl_in_use=False,
        sslmode="disable",
        server_ssl=False,
    )
    with pytest.raises(RuntimeError, match="not using TLS/SSL"):
        inspect_postgresql_tls(unencrypted_session, require_tls=True)  # type: ignore[arg-type]

    # Non-strict mode reports tls_active=False instead of pretending TLS is enabled
    unencrypted_report = inspect_postgresql_tls(unencrypted_session, require_tls=False)  # type: ignore[arg-type]
    assert unencrypted_report["tls_active"] is False

    # 4. Weak sslmode (prefer/allow/disable) must fail require_tls even if ssl_in_use=True
    weak_session = _build_fake_pg_session(
        ssl_in_use=True,
        sslmode="prefer",
        server_ssl=False,
    )
    with pytest.raises(RuntimeError, match="weaker than required"):
        inspect_postgresql_tls(weak_session, require_tls=True)  # type: ignore[arg-type]

