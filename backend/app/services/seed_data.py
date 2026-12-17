"""Database ingestion and Member 2 pipeline execution services."""

from __future__ import annotations

import json
import uuid
from datetime import datetime, timezone
from pathlib import Path

import pandas as pd
from sqlalchemy import delete, func, select, text
from sqlalchemy.orm import Session

from app.assessment_engine.adapter import (
    DEFAULT_TOLERANCE_PERCENTAGE,
    ENGINE_VERSION_V2,
    PipelineRunOutput,
    RAW_INPUT_COLUMNS,
    get_active_engine_version,
    get_engine_metadata,
    read_member2_csv,
    run_member2_pipeline,
)
from app.models.property import (
    AssessmentResult,
    AssessmentRun,
    AuditFinding,
    DatasetImportHistory,
    Property,
)

MEMBER2_SEED_CSV_PATH = (
    Path(__file__).resolve().parents[3]
    / "member2_integration"
    / "extracted"
    / "processed_properties.csv"
)
_V2_EXTRACTED_CSV = (
    Path(__file__).resolve().parents[3]
    / "member2_integration"
    / "extracted"
    / "CIVIC_ATLAS_MEMBER2_FINAL_V2%20%281%29"
    / "raw_properties.csv"
)
_V2_FINAL_REF_CSV = (
    Path(__file__).resolve().parents[3]
    / "member2_integration"
    / "final_reference"
    / "raw_properties.csv"
)
MEMBER2_V2_SEED_CSV_PATH = _V2_EXTRACTED_CSV if _V2_EXTRACTED_CSV.exists() else _V2_FINAL_REF_CSV

DEMONSTRATION_NOTICE = (
    "Demonstration property roll and TN-region coordinates integrated from Member 2 engine "
    "(assessment_year=2026). Ward boundaries and official municipal tax periods are not asserted."
)


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _latest_assessment_year(records: list[dict]) -> int | None:
    years = [int(r["assessment_year"]) for r in records if r.get("assessment_year") is not None]
    return max(years) if years else None


def persist_pipeline_dataset(
    db: Session,
    pipeline_output: PipelineRunOutput,
    *,
    filename: str,
    source_type: str,
    total_rows_in_source: int,
    summary_note: str | None = None,
    is_demonstration_data: bool = True,
    replace_existing: bool = True,
    commit: bool = True,
) -> tuple[DatasetImportHistory, AssessmentRun]:
    """Persist validated Member 2 pipeline output cleanly inside a single DB transaction."""
    if replace_existing:
        db.execute(delete(AuditFinding))
        db.execute(delete(AssessmentResult))
        db.execute(delete(Property))
        db.flush()

    summary = pipeline_output.summary
    now = _utc_now()

    import_record = DatasetImportHistory(
        filename=filename,
        source_type=source_type,
        total_rows=total_rows_in_source,
        accepted_rows=summary["total_properties"],
        duplicate_rows_removed=pipeline_output.duplicate_rows_removed,
        invalid_gis_count=summary["gis_invalid_count"],
        missing_data_count=summary["missing_data_count"],
        status="completed",
        summary_note=summary_note
        or (
            f"Ingested {summary['total_properties']} records across {summary['total_wards']} wards "
            f"({summary['assessable_count']} assessable, {summary['missing_data_count']} missing data, "
            f"{summary['gis_invalid_count']} excluded from GIS)."
        ),
        is_demonstration_data=is_demonstration_data,
        imported_at=now,
    )
    db.add(import_record)
    db.flush()

    engine_ver, method_ver = get_engine_metadata()
    run_record = AssessmentRun(
        run_id=f"run-{uuid.uuid4().hex[:12]}",
        dataset_id=import_record.id,
        assessment_year=_latest_assessment_year(pipeline_output.records),
        applied_config_json=json.dumps(pipeline_output.applied_config),
        tolerance_percentage=pipeline_output.tolerance_percentage,
        engine_version=engine_ver,
        methodology_version=method_ver,
        total_properties=summary["total_properties"],
        assessable_count=summary["assessable_count"],
        missing_data_count=summary["missing_data_count"],
        recorded_tax_sum=summary["recorded_tax_sum"],
        estimated_tax_sum=summary["estimated_tax_sum"],
        net_tax_difference=summary["net_tax_difference"],
        potential_additional_tax=summary["potential_additional_tax"],
        run_timestamp=now,
    )
    db.add(run_record)
    db.flush()

    props: list[Property] = []
    for row in pipeline_output.records:
        props.append(
            Property(
                property_id=str(row["property_id"]),
                ward_no=row.get("ward_no"),
                property_type=row.get("property_type"),
                latitude=row.get("latitude"),
                longitude=row.get("longitude"),
                gis_valid=bool(row.get("gis_valid", False)),
                area_sqft=row.get("area_sqft"),
                built_up_area_sqft=row.get("built_up_area_sqft"),
                land_area_sqft=row.get("land_area_sqft"),
                construction_type=row.get("construction_type"),
                building_age=row.get("building_age"),
                assessment_year=row.get("assessment_year"),
                usage_type=row.get("usage_type"),
                recorded_tax=row.get("recorded_tax"),
                missing_data_flag=bool(row.get("missing_data_flag", False)),
                created_at=now,
                updated_at=now,
            )
        )
    db.add_all(props)
    db.flush()

    assessments: list[AssessmentResult] = []
    audits: list[AuditFinding] = []
    for prop, row in zip(props, pipeline_output.records, strict=True):
        assessments.append(
            AssessmentResult(
                property_ref_id=prop.id,
                run_ref_id=run_record.id,
                tax_rate=row.get("tax_rate"),
                construction_multiplier=row.get("construction_multiplier"),
                depreciation_percentage=row.get("depreciation_percentage"),
                estimated_tax=row.get("estimated_tax"),
                engine_version=engine_ver,
                computed_at=now,
            )
        )
        audits.append(
            AuditFinding(
                property_ref_id=prop.id,
                run_ref_id=run_record.id,
                tax_difference=row.get("tax_difference"),
                discrepancy_percentage=row.get("discrepancy_percentage"),
                audit_status=str(row.get("audit_status") or "Missing data"),
                audit_reason=str(row.get("audit_reason") or ""),
                audit_priority=str(row.get("audit_priority") or "Needs Verification"),
                verification_status="Unreviewed",
                assessor_notes=None,
                created_at=now,
                updated_at=now,
            )
        )
    db.add_all(assessments)
    db.add_all(audits)

    if commit:
        db.commit()
        db.refresh(import_record)
        db.refresh(run_record)
    else:
        db.flush()
    return import_record, run_record


def seed_member2_dataset(db: Session, csv_path: Path | None = None) -> int:
    """Seed the database from Member 2's CSV via live engine execution if empty."""
    bind = db.get_bind()
    if bind is not None and bind.dialect.name == "postgresql":
        db.execute(text("SELECT pg_advisory_xact_lock(48291042)"))

    existing_count = db.scalar(select(func.count(Property.id))) or 0
    if existing_count > 0:
        return existing_count

    if csv_path is not None:
        target_csv = csv_path
    elif get_active_engine_version() == ENGINE_VERSION_V2 and MEMBER2_V2_SEED_CSV_PATH.exists():
        target_csv = MEMBER2_V2_SEED_CSV_PATH
    else:
        target_csv = MEMBER2_SEED_CSV_PATH
    raw_csv_df = read_member2_csv(target_csv)
    raw_subset = raw_csv_df[[col for col in RAW_INPUT_COLUMNS if col in raw_csv_df.columns]].copy()

    pipeline_out = run_member2_pipeline(
        raw_subset,
        tolerance_percentage=DEFAULT_TOLERANCE_PERCENTAGE,
    )
    persist_pipeline_dataset(
        db,
        pipeline_out,
        filename=target_csv.name,
        source_type="member2_seed",
        total_rows_in_source=len(raw_csv_df),
        summary_note="Initial load from Member 2 delivered dataset via live engine execution.",
        is_demonstration_data=True,
        replace_existing=False,
    )
    return pipeline_out.summary["total_properties"]


def recalculate_existing_dataset(
    db: Session,
    *,
    config_override: dict | None = None,
    tolerance_percentage: float = DEFAULT_TOLERANCE_PERCENTAGE,
) -> tuple[AssessmentRun, PipelineRunOutput]:
    """Re-run Member 2's pipeline on currently persisted properties while preserving human notes."""
    props = db.scalars(select(Property).order_by(Property.property_id)).all()
    if not props:
        raise ValueError("No property records available in database to assess.")

    existing_audits = db.scalars(select(AuditFinding)).all()
    audit_by_prop_ref = {audit.property_ref_id: audit for audit in existing_audits}

    latest_import = db.scalar(
        select(DatasetImportHistory).order_by(DatasetImportHistory.id.desc()).limit(1)
    )

    raw_rows = [
        {
            "property_id": prop.property_id,
            "ward_no": prop.ward_no,
            "property_type": prop.property_type,
            "latitude": prop.latitude,
            "longitude": prop.longitude,
            "area_sqft": prop.area_sqft,
            "built_up_area_sqft": prop.built_up_area_sqft,
            "land_area_sqft": prop.land_area_sqft,
            "construction_type": prop.construction_type,
            "building_age": prop.building_age,
            "assessment_year": prop.assessment_year,
            "usage_type": prop.usage_type,
            "recorded_tax": prop.recorded_tax,
        }
        for prop in props
    ]
    raw_df = pd.DataFrame(raw_rows)
    pipeline_out = run_member2_pipeline(
        raw_df,
        config_override=config_override,
        tolerance_percentage=tolerance_percentage,
    )

    engine_ver, method_ver = get_engine_metadata()
    now = _utc_now()
    summary = pipeline_output_dict = pipeline_out.summary
    run_record = AssessmentRun(
        run_id=f"run-{uuid.uuid4().hex[:12]}",
        dataset_id=latest_import.id if latest_import else None,
        assessment_year=_latest_assessment_year(pipeline_out.records),
        applied_config_json=json.dumps(pipeline_out.applied_config),
        tolerance_percentage=pipeline_out.tolerance_percentage,
        engine_version=engine_ver,
        methodology_version=method_ver,
        total_properties=summary["total_properties"],
        assessable_count=summary["assessable_count"],
        missing_data_count=summary["missing_data_count"],
        recorded_tax_sum=summary["recorded_tax_sum"],
        estimated_tax_sum=summary["estimated_tax_sum"],
        net_tax_difference=summary["net_tax_difference"],
        potential_additional_tax=summary["potential_additional_tax"],
        run_timestamp=now,
    )
    db.add(run_record)
    db.flush()

    prop_by_id = {prop.property_id: prop for prop in props}
    existing_assessments = db.scalars(select(AssessmentResult)).all()
    assessment_by_prop_ref = {res.property_ref_id: res for res in existing_assessments}

    for row in pipeline_out.records:
        prop = prop_by_id[str(row["property_id"])]
        prop.missing_data_flag = bool(row.get("missing_data_flag", False))
        prop.gis_valid = bool(row.get("gis_valid", False))
        prop.updated_at = now

        res = assessment_by_prop_ref.get(prop.id)
        if res is None:
            res = AssessmentResult(property_ref_id=prop.id, engine_version=engine_ver)
            db.add(res)
        res.run_ref_id = run_record.id
        res.tax_rate = row.get("tax_rate")
        res.construction_multiplier = row.get("construction_multiplier")
        res.depreciation_percentage = row.get("depreciation_percentage")
        res.estimated_tax = row.get("estimated_tax")
        res.engine_version = engine_ver
        res.computed_at = now

        audit = audit_by_prop_ref.get(prop.id)
        if audit is None:
            audit = AuditFinding(
                property_ref_id=prop.id,
                verification_status="Unreviewed",
                created_at=now,
            )
            db.add(audit)
        audit.run_ref_id = run_record.id
        audit.tax_difference = row.get("tax_difference")
        audit.discrepancy_percentage = row.get("discrepancy_percentage")
        audit.audit_status = str(row.get("audit_status") or "Missing data")
        audit.audit_reason = str(row.get("audit_reason") or "")
        audit.audit_priority = str(row.get("audit_priority") or "Needs Verification")
        audit.updated_at = now

    db.commit()
    db.refresh(run_record)
    return run_record, pipeline_out
