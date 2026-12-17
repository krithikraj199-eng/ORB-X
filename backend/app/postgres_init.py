"""Safe, idempotent PostgreSQL (Neon) and SQLite database initializer and verifier."""

from __future__ import annotations

import argparse
import sys
from urllib.parse import urlsplit

from sqlalchemy import func, select, text

from app.database import session as db_session
from app.database.session import (
    SessionLocal,
    init_db,
    inspect_postgresql_tls,
    is_local_database_host,
)
from app.models.auth import StaffUser
from app.models.property import AssessmentRun, Property
from app.services.property_service import get_dashboard_summary
from app.services.seed_data import seed_member2_dataset


def _redacted_target() -> str:
    url = str(db_session.engine.url.render_as_string(hide_password=True))
    parsed = urlsplit(url)
    if parsed.scheme.startswith("postgresql"):
        return f"{parsed.scheme}://{parsed.hostname or 'postgres'}{parsed.path}"
    return url


def initialize_and_verify(*, seed: bool = True, verify_only: bool = False) -> dict:
    """Create missing tables idempotently, optionally seed if empty, and return summary metrics."""
    if not verify_only:
        init_db()

    with SessionLocal() as db:
        db.execute(text("SELECT 1"))
        active_engine = db_session.engine
        if active_engine.dialect.name == "postgresql":
            tls_info = inspect_postgresql_tls(
                db,
                require_tls=not is_local_database_host(active_engine.url.host),
            )
            ssl_active = tls_info["tls_active"]
        else:
            tls_info = {}
            ssl_active = None

        before_count = db.scalar(select(func.count(Property.id))) or 0
        if not verify_only and seed and before_count == 0:
            seed_member2_dataset(db)

        after_count = db.scalar(select(func.count(Property.id))) or 0
        staff_count = db.scalar(select(func.count(StaffUser.id))) or 0
        latest_run = db.scalar(select(AssessmentRun).order_by(AssessmentRun.id.desc()).limit(1))
        summary = get_dashboard_summary(db)

    return {
        "dialect": db_session.engine.dialect.name,
        "target": _redacted_target(),
        "tls_active": ssl_active,
        "sslmode": tls_info.get("sslmode"),
        "channel_binding": tls_info.get("channel_binding"),
        "tls_protocol": tls_info.get("tls_protocol"),
        "properties_before": int(before_count),
        "properties_after": int(after_count),
        "staff_users": int(staff_count),
        "engine_version": latest_run.engine_version if latest_run else None,
        "methodology_version": latest_run.methodology_version if latest_run else None,
        "total_wards": summary.total_wards,
        "matched": summary.matched_count,
        "under_assessed": summary.under_assessed_count,
        "over_assessed": summary.over_assessed_count,
        "missing_data": summary.missing_data_count,
        "valid_comparisons": summary.assessable_count,
        "high_priority": summary.priority_counts.get("High", 0),
        "needs_verification": summary.priority_counts.get("Needs Verification", 0),
        "recorded_tax_sum": summary.recorded_tax_sum,
        "estimated_tax_sum": summary.estimated_tax_sum,
        "comparable_estimated_tax_sum": summary.comparable_estimated_tax_sum,
        "net_tax_difference": summary.net_tax_difference,
        "potential_additional_tax": summary.potential_additional_tax,
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Idempotent ORB-X schema initialization and dataset verification for Neon PostgreSQL"
    )
    parser.add_argument(
        "--schema-only",
        action="store_true",
        help="Create missing tables only without seeding the 500-property roll",
    )
    parser.add_argument(
        "--verify-only",
        action="store_true",
        help="Verify database schema, row counts, and V2 totals without writing",
    )
    args = parser.parse_args(argv)

    try:
        report = initialize_and_verify(
            seed=not args.schema_only,
            verify_only=args.verify_only,
        )
    except Exception as exc:
        print(f"Database initialization/verification failed: {exc}", file=sys.stderr)
        return 1

    for key, val in report.items():
        print(f"{key}: {val}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
