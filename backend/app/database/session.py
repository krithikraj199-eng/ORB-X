"""Database session and SQLAlchemy configuration supporting SQLite and Neon PostgreSQL."""

import os
from collections.abc import Generator
from pathlib import Path
from typing import Any
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from sqlalchemy import Engine, create_engine, event, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

BACKEND_DIR = Path(__file__).resolve().parents[2]
DEFAULT_DB_PATH = BACKEND_DIR / "civic_atlas.db"


class Base(DeclarativeBase):
    """Base declarative class for all ORM models."""


engine: Engine
SessionLocal = sessionmaker(autoflush=False, autocommit=False, expire_on_commit=False)


def normalize_database_url(raw_url: str) -> str:
    """Normalize SQLite or Neon/PostgreSQL URIs for SQLAlchemy + psycopg v3 with TLS."""
    url = raw_url.strip()
    if url.startswith("postgres://"):
        url = url.replace("postgres://", "postgresql+psycopg://", 1)
    elif url.startswith("postgresql://"):
        url = url.replace("postgresql://", "postgresql+psycopg://", 1)
    elif url.startswith("postgresql+psycopg2://"):
        url = url.replace("postgresql+psycopg2://", "postgresql+psycopg://", 1)

    if url.startswith("postgresql+psycopg://"):
        parsed = urlsplit(url)
        query_items = dict(parse_qsl(parsed.query, keep_blank_values=True))
        hostname = (parsed.hostname or "").lower()
        is_local = hostname in {"localhost", "127.0.0.1", "::1", ""}
        if not is_local and "sslmode" not in query_items:
            query_items["sslmode"] = "require"
        url = urlunsplit(
            (parsed.scheme, parsed.netloc, parsed.path, urlencode(query_items), parsed.fragment)
        )
    return url


def is_postgresql_url(url: str) -> bool:
    """Return True when the normalized URL targets PostgreSQL."""
    return url.startswith("postgresql")


def is_local_database_host(host: str | None) -> bool:
    """Return True when target PostgreSQL host is local loopback."""
    return (host or "").strip().lower() in {"localhost", "127.0.0.1", "::1", ""}


def inspect_postgresql_tls(db: Session, *, require_tls: bool = False) -> dict[str, Any]:
    """Verify client-to-server PostgreSQL TLS encryption via Psycopg pgconn.ssl_in_use."""
    bind = db.get_bind()
    if bind is None or bind.dialect.name != "postgresql":
        return {
            "tls_active": None,
            "sslmode": None,
            "channel_binding": None,
            "tls_protocol": None,
            "server_backend_ssl": None,
        }

    sa_conn = db.connection()
    proxy_conn = sa_conn.connection
    driver_conn = getattr(proxy_conn, "driver_connection", None) or getattr(
        proxy_conn, "dbapi_connection", None
    )
    pgconn = getattr(driver_conn, "pgconn", None)
    if pgconn is None:
        raise RuntimeError("Underlying Psycopg pgconn handle unavailable for TLS verification.")

    ssl_in_use = bool(getattr(pgconn, "ssl_in_use", False))

    info_obj = getattr(driver_conn, "info", None)
    params: dict[str, str] = {}
    if info_obj is not None and callable(getattr(info_obj, "get_parameters", None)):
        params = dict(info_obj.get_parameters())

    sslmode = params.get("sslmode") or "prefer"
    channel_binding = params.get("channel_binding")

    # Psycopg 3.3.10 exposes pgconn.ssl_in_use; read ssl_attribute dynamically if available.
    tls_protocol: str | None = None
    ssl_attr = getattr(pgconn, "ssl_attribute", None)
    if callable(ssl_attr):
        raw_proto = ssl_attr(b"protocol")
        if isinstance(raw_proto, bytes):
            tls_protocol = raw_proto.decode("ascii", errors="ignore") or None
        elif raw_proto:
            tls_protocol = str(raw_proto)
    elif ssl_in_use:
        tls_protocol = "libpq TLS (ssl_attribute not exposed by psycopg 3.3.10)"

    # On Neon serverless compute, pg_stat_ssl reflects the internal compute socket, not client TLS.
    server_ssl: bool | None = None
    try:
        row = db.execute(text("SELECT ssl FROM pg_stat_ssl WHERE pid = pg_backend_pid()")).first()
        if row is not None:
            server_ssl = bool(row[0])
    except Exception:
        server_ssl = None

    if require_tls and not ssl_in_use:
        raise RuntimeError(
            f"PostgreSQL client connection is not using TLS/SSL (pgconn.ssl_in_use=False, sslmode={sslmode})."
        )
    if require_tls and sslmode in {"disable", "allow", "prefer"}:
        raise RuntimeError(
            f"PostgreSQL sslmode='{sslmode}' is weaker than required 'sslmode=require'."
        )

    return {
        "tls_active": ssl_in_use,
        "sslmode": sslmode,
        "channel_binding": channel_binding,
        "tls_protocol": tls_protocol,
        "server_backend_ssl": server_ssl,
    }


def configure_database(database_url: str | None = None) -> Engine:
    """Bind SQLAlchemy engine and SessionLocal to the target SQLite or PostgreSQL URL."""
    global engine
    raw_url = database_url or os.getenv("CIVIC_ATLAS_DATABASE_URL", f"sqlite:///{DEFAULT_DB_PATH}")
    url = normalize_database_url(raw_url)

    if url.startswith("sqlite:///") and not url.startswith("sqlite:///:memory:"):
        db_path = Path(url.removeprefix("sqlite:///"))
        db_path.parent.mkdir(parents=True, exist_ok=True)

    engine_kwargs: dict[str, Any] = {"future": True}
    if url.startswith("sqlite"):
        engine_kwargs["connect_args"] = {"check_same_thread": False}
    elif is_postgresql_url(url):
        # Disable server-side prepared statements for PgBouncer/Neon transaction pooling safety
        # and verify pooled connections cleanly after Neon free-tier scale-to-zero wakes.
        engine_kwargs["connect_args"] = {"prepare_threshold": None}
        engine_kwargs["pool_pre_ping"] = True
        engine_kwargs["pool_recycle"] = 300
        engine_kwargs["pool_size"] = 3
        engine_kwargs["max_overflow"] = 2
        engine_kwargs["pool_timeout"] = 30

    engine = create_engine(url, **engine_kwargs)

    if url.startswith("sqlite"):
        @event.listens_for(engine, "connect")
        def _enable_sqlite_fk(dbapi_connection, _connection_record) -> None:
            cursor = dbapi_connection.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.close()

    SessionLocal.configure(bind=engine)
    return engine


configure_database()


def get_db() -> Generator[Session, None, None]:
    """Yield a transactional SQLAlchemy session per request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db() -> None:
    """Create all database tables if they do not exist."""
    from app.models import auth as _auth_models  # noqa: F401
    from app.models import property as _property_models  # noqa: F401

    Base.metadata.create_all(bind=engine)
