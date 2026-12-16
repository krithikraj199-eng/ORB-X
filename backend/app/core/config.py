"""Environment-driven runtime and security settings for CIVIC ATLAS."""

import os
from dataclasses import dataclass
from pathlib import Path
from typing import Literal


def _parse_bool(raw: str | None, default: bool) -> bool:
    if raw is None:
        return default
    normalized = raw.strip().lower()
    if normalized in {"1", "true", "yes", "on"}:
        return True
    if normalized in {"0", "false", "no", "off"}:
        return False
    return default


def _parse_int(raw: str | None, default: int, minimum: int = 1) -> int:
    if raw is None:
        return default
    try:
        return max(minimum, int(raw))
    except ValueError:
        return default


@dataclass(frozen=True)
class SecuritySettings:
    """Resolved runtime configuration read directly from process environment."""

    env: str
    is_production: bool
    cors_origins: list[str]
    session_cookie_name: str
    csrf_cookie_name: str
    session_ttl_minutes: int
    cookie_secure: bool
    cookie_samesite: Literal["lax", "strict", "none"]
    login_max_attempts: int
    login_window_seconds: int
    max_upload_bytes: int
    serve_frontend: bool
    frontend_dist_dir: Path


def get_settings() -> SecuritySettings:
    env = os.getenv("CIVIC_ATLAS_ENV", "development").strip().lower()
    is_prod = env == "production"

    raw_origins = os.getenv(
        "CIVIC_ATLAS_CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    )
    cors_origins = [
        origin.strip()
        for origin in raw_origins.split(",")
        if origin.strip() and origin.strip() != "*"
    ]
    if not cors_origins and not is_prod:
        cors_origins = ["http://localhost:5173", "http://127.0.0.1:5173"]

    raw_samesite = os.getenv("CIVIC_ATLAS_COOKIE_SAMESITE", "lax").strip().lower()
    samesite: Literal["lax", "strict", "none"] = (
        raw_samesite if raw_samesite in {"lax", "strict", "none"} else "lax"
    )

    cookie_secure = _parse_bool(os.getenv("CIVIC_ATLAS_COOKIE_SECURE"), default=is_prod)
    serve_frontend = _parse_bool(os.getenv("CIVIC_ATLAS_SERVE_FRONTEND"), default=is_prod)
    default_dist = Path(__file__).resolve().parents[3] / "frontend" / "dist"
    raw_dist = os.getenv("CIVIC_ATLAS_FRONTEND_DIST_DIR")
    frontend_dist_dir = Path(raw_dist).expanduser() if raw_dist else default_dist

    return SecuritySettings(
        env=env,
        is_production=is_prod,
        cors_origins=cors_origins,
        session_cookie_name=os.getenv("CIVIC_ATLAS_SESSION_COOKIE_NAME", "civic_atlas_session").strip(),
        csrf_cookie_name=os.getenv("CIVIC_ATLAS_CSRF_COOKIE_NAME", "civic_atlas_csrf").strip(),
        session_ttl_minutes=_parse_int(os.getenv("CIVIC_ATLAS_SESSION_TTL_MINUTES"), 480, minimum=1),
        cookie_secure=cookie_secure,
        cookie_samesite=samesite,
        login_max_attempts=_parse_int(os.getenv("CIVIC_ATLAS_LOGIN_MAX_ATTEMPTS"), 5, minimum=1),
        login_window_seconds=_parse_int(os.getenv("CIVIC_ATLAS_LOGIN_WINDOW_SECONDS"), 300, minimum=10),
        max_upload_bytes=_parse_int(os.getenv("CIVIC_ATLAS_MAX_UPLOAD_BYTES"), 10 * 1024 * 1024, minimum=1024),
        serve_frontend=serve_frontend,
        frontend_dist_dir=frontend_dist_dir,
    )
