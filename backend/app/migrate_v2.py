"""Controlled transactional migration procedure from Member 2 V1 to V2."""

from __future__ import annotations

import argparse
from datetime import datetime, timezone
import hashlib
from pathlib import Path
import sys

from sqlalchemy import func, select, text

from app.assessment_engine.adapter import (
    DEFAULT_TOLERANCE_PERCENTAGE,
    ENGINE_VERSION_V2,
    RAW_INPUT_COLUMNS,
    get_engine_metadata,
    run_member2_pipeline,
)
from app.database.session import SessionLocal, engine as db_engine, init_db
from app.models.auth import ActivityLog, LoginAttempt, StaffUser, UserSession
from app.models.property import AssessmentResult, AssessmentRun, AuditFinding, DatasetImportHistory, Property
from app.services.seed_data import MEMBER2_V2_SEED_CSV_PATH, persist_pipeline_dataset, read_member2_csv

EXPECTED_V2_RAW_SHA256 = "7484a5485bc1e1be8f469c90606c2b9920e696a7822e94d670a543874729173f"


def _sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(65536), b""):
            h.update(chunk)
    return h.hexdigest().lower()


def run_v2_cutover(*, force: bool = False) -> int:
    """Execute verified transactional migration to member2-v2.0 on the active database."""
    active_engine, methodology_ver = get_engine_metadata()
    if active_engine != ENGINE_VERSION_V2:
        raise RuntimeError(
            f"Active engine resolves to '{active_engine}'; unset CIVIC_ATLAS_ENGINE_VERSION=member2-v1.0 before V2 cutover."
        )

    csv_path = MEMBER2_V2_SEED_CSV_PATH
    if not csv_path.exists():
        raise FileNotFoundError(f"Verified V2 raw CSV not found at {csv_path}")

    actual_sha = _sha256_file(csv_path)
    if actual_sha != EXPECTED_V2_RAW_SHA256:
        raise RuntimeError(
            f"V2 raw CSV SHA-256 mismatch for {csv_path}: expected {EXPECTED_V2_RAW_SHA256}, got {actual_sha}"
        )

    raw_df = read_member2_csv(csv_path)
    raw_subset = raw_df[[col for col in RAW_INPUT_COLUMNS if col in raw_df.columns]].copy()
    pipeline_out = run_member2_pipeline(
        raw_subset,
        tolerance_percentage=DEFAULT_TOLERANCE_PERCENTAGE,
        engine_version=ENGINE_VERSION_V2,
    )
    if pipeline_out.duplicate_rows_removed != 0 or pipeline_out.summary["total_properties"] != 500:
        raise RuntimeError(
            f"Pre-flight V2 pipeline sanity check failed: total={pipeline_out.summary['total_properties']}, "
            f"duplicates={pipeline_out.duplicate_rows_removed}"
        )

    init_db()
    with SessionLocal() as db:
        # Acquire SQLite reserved write lock upfront to prevent concurrent writers during migration.
        if db_engine.dialect.name == "sqlite":
            db.execute(text("BEGIN IMMEDIATE"))

        latest_run = db.scalar(select(AssessmentRun).order_by(AssessmentRun.id.desc()))
        if latest_run is not None and latest_run.engine_version == ENGINE_VERSION_V2 and not force:
            db.rollback()
            raise RuntimeError(
                f"Active database already runs engine_version='{ENGINE_VERSION_V2}' (run_id={latest_run.run_id}). "
                "Pass --force only if an explicit re-migration is intended."
            )

        staff_before = db.scalar(select(func.count(StaffUser.id))) or 0
        sessions_before = db.scalar(select(func.count(UserSession.id))) or 0
        attempts_before = db.scalar(select(func.count(LoginAttempt.id))) or 0
        logs_before = db.scalar(select(func.count(ActivityLog.id))) or 0

        import_rec, run_rec = persist_pipeline_dataset(
            db,
            pipeline_out,
            filename="raw_properties.csv",
            source_type="member2_v2_cutover",
            total_rows_in_source=len(raw_df),
            summary_note=(
                f"Controlled V2 cutover to {ENGINE_VERSION_V2} ({methodology_ver}); "
                f"SHA-256={actual_sha[:12]}; V1 notes isolated and excluded."
            ),
            is_demonstration_data=True,
            replace_existing=True,
            commit=False,
        )

        # Log the migration event transactionally in activity_logs without touching auth tables.
        db.add(
            ActivityLog(
                user_id=None,
                username="system-migration",
                role="Administrator",
                action="migration.v2_cutover",
                resource_type="assessment_run",
                resource_id=run_rec.run_id,
                result="success",
                detail=(
                    f"Migrated dataset to engine={ENGINE_VERSION_V2}, methodology={methodology_ver}, "
                    f"import_id={import_rec.id}, records={pipeline_out.summary['total_properties']}"
                ),
                created_at=datetime.now(timezone.utc),
            )
        )
        db.commit()

        props_after = db.scalar(select(func.count(Property.id))) or 0
        results_after = db.scalar(select(func.count(AssessmentResult.id))) or 0
        findings_after = db.scalar(select(func.count(AuditFinding.id))) or 0
        imports_after = db.scalar(select(func.count(DatasetImportHistory.id))) or 0
        staff_after = db.scalar(select(func.count(StaffUser.id))) or 0
        sessions_after = db.scalar(select(func.count(UserSession.id))) or 0
        attempts_after = db.scalar(select(func.count(LoginAttempt.id))) or 0
        logs_after = db.scalar(select(func.count(ActivityLog.id))) or 0

        assert props_after == 500 and results_after == 500 and findings_after == 500
        assert staff_after == staff_before
        assert sessions_after == sessions_before
        assert attempts_after == attempts_before
        assert logs_after == logs_before + 1

        print(f"Cutover complete: run_id={run_rec.run_id}, engine={run_rec.engine_version}, methodology={run_rec.methodology_version}")
        print(f"Properties={props_after}, AssessmentResults={results_after}, AuditFindings={findings_after}, ImportHistory={imports_after}")
        print(f"Preserved auth tables: staff_users={staff_after}, user_sessions={sessions_after}, login_attempts={attempts_after}, activity_logs={logs_after}")
    return 0


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="CIVIC ATLAS transactional V2 dataset and engine cutover")
    parser.add_argument("--force", action="store_true", help="Allow re-running cutover if DB already reports member2-v2.0")
    args = parser.parse_args(argv)
    try:
        return run_v2_cutover(force=args.force)
    except Exception as exc:
        print(f"Cutover failed: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
