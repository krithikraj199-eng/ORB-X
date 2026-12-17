"""Release-readiness production configuration, CSP/HSTS headers, and SPA static serving tests."""

from __future__ import annotations

import importlib
from pathlib import Path

from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.database.session import SessionLocal, configure_database
from app.services.auth_service import create_staff_user


def test_production_settings_security_headers_and_spa_fallback(tmp_path: Path, monkeypatch) -> None:
    dist_dir = tmp_path / "dist"
    assets_dir = dist_dir / "assets"
    assets_dir.mkdir(parents=True)
    (dist_dir / "index.html").write_text("<!doctype html><html><body>CIVIC_SPA_ROOT</body></html>", encoding="utf-8")
    (dist_dir / "favicon.svg").write_text("<svg></svg>", encoding="utf-8")
    (assets_dir / "app.js").write_text("console.log('ok');", encoding="utf-8")

    db_file = tmp_path / "nested_dir" / "prod_smoke.db"
    configure_database(f"sqlite:///{db_file}")

    monkeypatch.setenv("CIVIC_ATLAS_ENV", "production")
    monkeypatch.setenv("CIVIC_ATLAS_COOKIE_SECURE", "true")
    monkeypatch.setenv("CIVIC_ATLAS_SERVE_FRONTEND", "true")
    monkeypatch.setenv("CIVIC_ATLAS_FRONTEND_DIST_DIR", str(dist_dir))
    monkeypatch.setenv("CIVIC_ATLAS_CORS_ORIGINS", "https://civic-atlas.example.gov")

    resolved = get_settings()
    assert resolved.is_production is True
    assert resolved.cookie_secure is True
    assert resolved.serve_frontend is True
    assert db_file.parent.exists()

    import app.main as main_mod

    reloaded = importlib.reload(main_mod)
    try:
        with TestClient(reloaded.app) as client:
            root_res = client.get("/")
            assert root_res.status_code == 200
            assert "CIVIC_SPA_ROOT" in root_res.text
            assert root_res.headers["x-content-type-options"] == "nosniff"
            assert root_res.headers["x-frame-options"] == "DENY"
            assert "default-src 'self'" in root_res.headers["content-security-policy"]
            assert "max-age=31536000" in root_res.headers["strict-transport-security"]

            spa_res = client.get("/app/gis")
            assert spa_res.status_code == 200
            assert "CIVIC_SPA_ROOT" in spa_res.text

            head_root = client.head("/")
            assert head_root.status_code == 200
            assert head_root.content == b""

            head_spa = client.head("/app/gis")
            assert head_spa.status_code == 200
            assert head_spa.content == b""

            asset_res = client.get("/assets/app.js")
            assert asset_res.status_code == 200

            favicon_res = client.get("/favicon.svg")
            assert favicon_res.status_code == 200
            assert "<svg>" in favicon_res.text

            api_404 = client.get("/api/does-not-exist")
            assert api_404.status_code == 404
            assert api_404.json()["error"]["message"] == "API endpoint not found"

            with SessionLocal() as db:
                create_staff_user(
                    db,
                    username="prod_admin",
                    email="prod_admin@civic.local",
                    full_name="Prod Admin",
                    role="Administrator",
                    password="ProdAdminPassword!2026",
                )

            # Reverse-proxy X-Forwarded-Proto: https matches Origin cleanly without blocking evil origin
            ok_login = client.post(
                "/api/auth/login",
                json={"identifier": "prod_admin", "password": "ProdAdminPassword!2026"},
                headers={
                    "Host": "civic-atlas.example.org",
                    "X-Forwarded-Proto": "https",
                    "Origin": "https://civic-atlas.example.org",
                },
            )
            assert ok_login.status_code == 200

            evil_login = client.post(
                "/api/auth/login",
                json={"identifier": "prod_admin", "password": "ProdAdminPassword!2026"},
                headers={
                    "Host": "civic-atlas.example.org",
                    "X-Forwarded-Proto": "https",
                    "Origin": "https://evil.example.net",
                },
            )
            assert evil_login.status_code == 403
    finally:
        monkeypatch.delenv("CIVIC_ATLAS_ENV", raising=False)
        monkeypatch.delenv("CIVIC_ATLAS_COOKIE_SECURE", raising=False)
        monkeypatch.delenv("CIVIC_ATLAS_SERVE_FRONTEND", raising=False)
        monkeypatch.delenv("CIVIC_ATLAS_FRONTEND_DIST_DIR", raising=False)
        monkeypatch.delenv("CIVIC_ATLAS_CORS_ORIGINS", raising=False)
        importlib.reload(main_mod)
