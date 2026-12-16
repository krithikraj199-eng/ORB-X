"""Query, analytics, GIS, and audit services backed by Member 2 engine results."""

from __future__ import annotations

import csv
import io
import json
import math
from datetime import datetime, timezone
from typing import Literal

import pandas as pd
from sqlalchemy import Select, asc, desc, func, or_, select
from sqlalchemy.orm import Session

from app.assessment_engine.adapter import compute_summary_metrics, get_tax_config
from app.models.property import (
    AssessmentResult,
    AssessmentRun,
    AuditFinding,
    DatasetImportHistory,
    Property,
)
from app.schemas.analytics import (
    AssessmentResultsResponse,
    AssessmentRunMetadata,
    AuditResultsResponse,
    AuditVerificationPatchRequest,
    DashboardSummaryResponse,
    DatasetImportRecord,
    GisPropertiesResponse,
    GisPropertyMarker,
)
from app.schemas.property import PropertyDetail, PropertyListResponse, PropertySummary
from app.services.seed_data import DEMONSTRATION_NOTICE

SortField = Literal[
    "property_id",
    "ward_no",
    "property_type",
    "built_up_area_sqft",
    "recorded_tax",
    "estimated_tax",
    "tax_difference",
    "discrepancy_percentage",
    "audit_status",
    "audit_priority",
]


def _serialize_run(run: AssessmentRun | None) -> AssessmentRunMetadata | None:
    if run is None:
        return None
    try:
        applied_config = json.loads(run.applied_config_json)
    except json.JSONDecodeError:
        applied_config = get_tax_config()
    return AssessmentRunMetadata(
        run_id=run.run_id,
        assessment_year=run.assessment_year,
        applied_config=applied_config,
        tolerance_percentage=run.tolerance_percentage,
        engine_version=run.engine_version,
        methodology_version=run.methodology_version,
        total_properties=run.total_properties,
        assessable_count=run.assessable_count,
        missing_data_count=run.missing_data_count,
        recorded_tax_sum=run.recorded_tax_sum,
        estimated_tax_sum=run.estimated_tax_sum,
        net_tax_difference=run.net_tax_difference,
        potential_additional_tax=run.potential_additional_tax,
        run_timestamp=run.run_timestamp,
    )


def _to_property_summary(
    prop: Property,
    assessment: AssessmentResult | None,
    audit: AuditFinding | None,
) -> PropertySummary:
    return PropertySummary(
        id=prop.id,
        audit_id=audit.id if audit else None,
        property_id=prop.property_id,
        ward_no=prop.ward_no,
        property_type=prop.property_type,
        latitude=prop.latitude,
        longitude=prop.longitude,
        gis_valid=prop.gis_valid,
        area_sqft=prop.area_sqft,
        built_up_area_sqft=prop.built_up_area_sqft,
        land_area_sqft=prop.land_area_sqft,
        construction_type=prop.construction_type,
        building_age=prop.building_age,
        assessment_year=prop.assessment_year,
        usage_type=prop.usage_type,
        recorded_tax=prop.recorded_tax,
        missing_data_flag=prop.missing_data_flag,
        tax_rate=assessment.tax_rate if assessment else None,
        construction_multiplier=assessment.construction_multiplier if assessment else None,
        depreciation_percentage=assessment.depreciation_percentage if assessment else None,
        estimated_tax=assessment.estimated_tax if assessment else None,
        tax_difference=audit.tax_difference if audit else None,
        discrepancy_percentage=audit.discrepancy_percentage if audit else None,
        audit_status=audit.audit_status if audit else "Missing data",
        audit_reason=audit.audit_reason if audit else "Required assessment information is missing or invalid",
        audit_priority=audit.audit_priority if audit else "Needs Verification",
        verification_status=audit.verification_status if audit else "Unreviewed",
        assessor_notes=audit.assessor_notes if audit else None,
    )


def _build_filtered_query(
    *,
    search: str | None = None,
    ward: str | None = "all",
    property_type: str | None = "all",
    audit_status: str | None = "all",
    audit_priority: str | None = "all",
    verification_status: str | None = "all",
    gis_valid: bool | None = None,
    sort_by: SortField = "property_id",
    sort_dir: Literal["asc", "desc"] = "asc",
) -> Select:
    stmt = (
        select(Property, AssessmentResult, AuditFinding)
        .outerjoin(AssessmentResult, AssessmentResult.property_ref_id == Property.id)
        .outerjoin(AuditFinding, AuditFinding.property_ref_id == Property.id)
    )

    if search and search.strip():
        term = f"%{search.strip()}%"
        conditions = [
            Property.property_id.ilike(term),
            Property.property_type.ilike(term),
            Property.construction_type.ilike(term),
            Property.usage_type.ilike(term),
            AuditFinding.audit_reason.ilike(term),
        ]
        if search.strip().isdigit():
            conditions.append(Property.ward_no == int(search.strip()))
        stmt = stmt.where(or_(*conditions))

    if ward and ward.lower() != "all":
        cleaned_ward = ward.strip().lstrip("Ww")
        if cleaned_ward.isdigit():
            stmt = stmt.where(Property.ward_no == int(cleaned_ward))

    if property_type and property_type.lower() != "all":
        stmt = stmt.where(func.lower(Property.property_type) == property_type.strip().lower())

    if audit_status and audit_status.lower() != "all":
        stmt = stmt.where(func.lower(AuditFinding.audit_status) == audit_status.strip().lower())

    if audit_priority and audit_priority.lower() != "all":
        stmt = stmt.where(func.lower(AuditFinding.audit_priority) == audit_priority.strip().lower())

    if verification_status and verification_status.lower() != "all":
        stmt = stmt.where(
            func.lower(AuditFinding.verification_status) == verification_status.strip().lower()
        )

    if gis_valid is not None:
        stmt = stmt.where(Property.gis_valid == gis_valid)

    sort_map = {
        "property_id": Property.property_id,
        "ward_no": Property.ward_no,
        "property_type": Property.property_type,
        "built_up_area_sqft": Property.built_up_area_sqft,
        "recorded_tax": Property.recorded_tax,
        "estimated_tax": AssessmentResult.estimated_tax,
        "tax_difference": AuditFinding.tax_difference,
        "discrepancy_percentage": AuditFinding.discrepancy_percentage,
        "audit_status": AuditFinding.audit_status,
        "audit_priority": AuditFinding.audit_priority,
    }
    sort_col = sort_map.get(sort_by, Property.property_id)
    order_expr = desc(sort_col) if sort_dir == "desc" else asc(sort_col)
    return stmt.order_by(order_expr, Property.property_id.asc())


def list_properties(
    db: Session,
    *,
    search: str | None = None,
    ward: str | None = "all",
    property_type: str | None = "all",
    audit_status: str | None = "all",
    audit_priority: str | None = "all",
    verification_status: str | None = "all",
    gis_valid: bool | None = None,
    sort_by: SortField = "property_id",
    sort_dir: Literal["asc", "desc"] = "asc",
    page: int = 1,
    page_size: int = 15,
) -> PropertyListResponse:
    stmt = _build_filtered_query(
        search=search,
        ward=ward,
        property_type=property_type,
        audit_status=audit_status,
        audit_priority=audit_priority,
        verification_status=verification_status,
        gis_valid=gis_valid,
        sort_by=sort_by,
        sort_dir=sort_dir,
    )

    rows = db.execute(stmt).all()
    total = len(rows)
    total_pages = max(1, math.ceil(total / page_size))
    offset = (page - 1) * page_size
    page_rows = rows[offset : offset + page_size]

    items = [_to_property_summary(prop, assessment, audit) for prop, assessment, audit in page_rows]

    wards = sorted(
        int(w)
        for w in db.scalars(
            select(Property.ward_no).where(Property.ward_no.isnot(None)).distinct()
        ).all()
    )
    property_types = sorted(
        str(pt)
        for pt in db.scalars(
            select(Property.property_type).where(Property.property_type.isnot(None)).distinct()
        ).all()
    )
    audit_statuses = ["Matched", "Under-assessed", "Over-assessed", "Missing data"]
    audit_priorities = ["High", "Medium", "Low", "Needs Verification", "None"]

    return PropertyListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
        wards=wards,
        property_types=property_types,
        audit_statuses=audit_statuses,
        audit_priorities=audit_priorities,
    )


def get_property_detail(db: Session, property_id: str) -> PropertyDetail | None:
    row = db.execute(
        select(Property, AssessmentResult, AuditFinding)
        .outerjoin(AssessmentResult, AssessmentResult.property_ref_id == Property.id)
        .outerjoin(AuditFinding, AuditFinding.property_ref_id == Property.id)
        .where(Property.property_id == property_id)
    ).first()
    if row is None:
        return None
    prop, assessment, audit = row
    summary = _to_property_summary(prop, assessment, audit)
    return PropertyDetail(
        **summary.model_dump(),
        verified_by=audit.verified_by if audit else None,
        verified_at=audit.verified_at if audit else None,
        engine_version=assessment.engine_version if assessment else None,
        computed_at=assessment.computed_at if assessment else None,
    )


def get_dashboard_summary(db: Session) -> DashboardSummaryResponse:
    rows = db.execute(
        select(Property, AssessmentResult, AuditFinding)
        .outerjoin(AssessmentResult, AssessmentResult.property_ref_id == Property.id)
        .outerjoin(AuditFinding, AuditFinding.property_ref_id == Property.id)
    ).all()

    records = []
    for prop, assessment, audit in rows:
        records.append(
            {
                "property_id": prop.property_id,
                "ward_no": prop.ward_no,
                "property_type": prop.property_type,
                "latitude": prop.latitude,
                "longitude": prop.longitude,
                "gis_valid": prop.gis_valid,
                "recorded_tax": prop.recorded_tax,
                "estimated_tax": assessment.estimated_tax if assessment else None,
                "tax_difference": audit.tax_difference if audit else None,
                "audit_status": audit.audit_status if audit else "Missing data",
                "audit_priority": audit.audit_priority if audit else "Needs Verification",
            }
        )

    if records:
        df = pd.DataFrame(records)
        summary = compute_summary_metrics(df)
    else:
        summary = {
            "total_properties": 0,
            "total_wards": 0,
            "assessable_count": 0,
            "missing_data_count": 0,
            "discrepancy_flag_count": 0,
            "matched_count": 0,
            "under_assessed_count": 0,
            "over_assessed_count": 0,
            "gis_valid_count": 0,
            "gis_invalid_count": 0,
            "recorded_tax_sum": 0.0,
            "assessable_recorded_tax_sum": 0.0,
            "estimated_tax_sum": 0.0,
            "comparable_estimated_tax_sum": 0.0,
            "missing_recorded_estimated_tax_sum": 0.0,
            "net_tax_difference": 0.0,
            "assessable_net_tax_difference": 0.0,
            "potential_additional_tax": 0.0,
            "over_assessed_excess_tax": 0.0,
            "status_counts": {
                "Matched": 0,
                "Under-assessed": 0,
                "Over-assessed": 0,
                "Missing data": 0,
            },
            "priority_counts": {
                "High": 0,
                "Medium": 0,
                "Low": 0,
                "Needs Verification": 0,
                "None": 0,
            },
            "property_type_breakdown": [],
            "ward_breakdown": [],
        }

    latest_run = db.scalar(select(AssessmentRun).order_by(AssessmentRun.id.desc()).limit(1))
    return DashboardSummaryResponse(
        **summary,
        latest_run=_serialize_run(latest_run),
        demonstration_notice=DEMONSTRATION_NOTICE,
    )


def get_gis_properties(
    db: Session,
    *,
    search: str | None = None,
    ward: str | None = "all",
    property_type: str | None = "all",
    audit_status: str | None = "all",
    audit_priority: str | None = "all",
) -> GisPropertiesResponse:
    excluded_invalid_gis_count = (
        db.scalar(select(func.count(Property.id)).where(Property.gis_valid.is_(False))) or 0
    )

    stmt = _build_filtered_query(
        search=search,
        ward=ward,
        property_type=property_type,
        audit_status=audit_status,
        audit_priority=audit_priority,
        gis_valid=True,
        sort_by="property_id",
        sort_dir="asc",
    ).where(Property.latitude.isnot(None), Property.longitude.isnot(None))

    rows = db.execute(stmt).all()
    markers: list[GisPropertyMarker] = []
    lats: list[float] = []
    lons: list[float] = []

    for prop, assessment, audit in rows:
        if prop.latitude is None or prop.longitude is None:
            continue
        lats.append(float(prop.latitude))
        lons.append(float(prop.longitude))
        markers.append(
            GisPropertyMarker(
                property_id=prop.property_id,
                ward_no=prop.ward_no,
                property_type=prop.property_type,
                construction_type=prop.construction_type,
                usage_type=prop.usage_type,
                latitude=float(prop.latitude),
                longitude=float(prop.longitude),
                built_up_area_sqft=prop.built_up_area_sqft,
                building_age=prop.building_age,
                recorded_tax=prop.recorded_tax,
                estimated_tax=assessment.estimated_tax if assessment else None,
                tax_difference=audit.tax_difference if audit else None,
                discrepancy_percentage=audit.discrepancy_percentage if audit else None,
                audit_status=audit.audit_status if audit else "Missing data",
                audit_priority=audit.audit_priority if audit else "Needs Verification",
                audit_reason=audit.audit_reason if audit else "",
                verification_status=audit.verification_status if audit else "Unreviewed",
            )
        )

    bounds = (
        {
            "min_lat": min(lats),
            "max_lat": max(lats),
            "min_lon": min(lons),
            "max_lon": max(lons),
        }
        if lats and lons
        else None
    )

    wards = sorted(
        int(w)
        for w in db.scalars(
            select(Property.ward_no).where(Property.ward_no.isnot(None)).distinct()
        ).all()
    )
    property_types = sorted(
        str(pt)
        for pt in db.scalars(
            select(Property.property_type).where(Property.property_type.isnot(None)).distinct()
        ).all()
    )

    return GisPropertiesResponse(
        items=markers,
        total_valid_markers=len(markers),
        excluded_invalid_gis_count=excluded_invalid_gis_count,
        wards=wards,
        property_types=property_types,
        bounds=bounds,
        demonstration_notice=DEMONSTRATION_NOTICE,
    )


def get_assessment_results(
    db: Session,
    *,
    ward: str | None = "all",
    property_type: str | None = "all",
    audit_status: str | None = "all",
    page: int = 1,
    page_size: int = 15,
) -> AssessmentResultsResponse:
    listing = list_properties(
        db,
        ward=ward,
        property_type=property_type,
        audit_status=audit_status,
        sort_by="tax_difference",
        sort_dir="desc",
        page=page,
        page_size=page_size,
    )
    latest_run = db.scalar(select(AssessmentRun).order_by(AssessmentRun.id.desc()).limit(1))
    serialized_run = _serialize_run(latest_run)
    active_config = serialized_run.applied_config if serialized_run else get_tax_config()

    return AssessmentResultsResponse(
        latest_run=serialized_run,
        tax_config=active_config,
        items=listing.items,
        total=listing.total,
        page=listing.page,
        page_size=listing.page_size,
        total_pages=listing.total_pages,
    )


def list_audit_results(
    db: Session,
    *,
    search: str | None = None,
    ward: str | None = "all",
    audit_status: str | None = "all",
    audit_priority: str | None = "all",
    verification_status: str | None = "all",
    sort_by: SortField = "discrepancy_percentage",
    sort_dir: Literal["asc", "desc"] = "desc",
    page: int = 1,
    page_size: int = 15,
) -> AuditResultsResponse:
    listing = list_properties(
        db,
        search=search,
        ward=ward,
        audit_status=audit_status,
        audit_priority=audit_priority,
        verification_status=verification_status,
        sort_by=sort_by,
        sort_dir=sort_dir,
        page=page,
        page_size=page_size,
    )

    all_audits = db.scalars(select(AuditFinding)).all()
    status_counts = {
        s: sum(1 for a in all_audits if a.audit_status == s)
        for s in ["Matched", "Under-assessed", "Over-assessed", "Missing data"]
    }
    priority_counts = {
        p: sum(1 for a in all_audits if a.audit_priority == p)
        for p in ["High", "Medium", "Low", "Needs Verification", "None"]
    }
    verification_counts = {
        v: sum(1 for a in all_audits if a.verification_status == v)
        for v in ["Unreviewed", "Verified", "Disputed", "Resolved"]
    }

    return AuditResultsResponse(
        items=listing.items,
        total=listing.total,
        page=listing.page,
        page_size=listing.page_size,
        total_pages=listing.total_pages,
        status_counts=status_counts,
        priority_counts=priority_counts,
        verification_counts=verification_counts,
    )


def patch_audit_verification(
    db: Session,
    audit_id: int,
    payload: AuditVerificationPatchRequest,
) -> PropertySummary | None:
    row = db.execute(
        select(Property, AssessmentResult, AuditFinding)
        .join(AuditFinding, AuditFinding.property_ref_id == Property.id)
        .outerjoin(AssessmentResult, AssessmentResult.property_ref_id == Property.id)
        .where(AuditFinding.id == audit_id)
    ).first()
    if row is None:
        return None
    prop, assessment, audit = row
    audit.verification_status = payload.verification_status
    audit.assessor_notes = payload.assessor_notes
    audit.verified_by = payload.verified_by
    audit.verified_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(audit)
    return _to_property_summary(prop, assessment, audit)


def export_audit_csv(
    db: Session,
    *,
    search: str | None = None,
    ward: str | None = "all",
    audit_status: str | None = "all",
    audit_priority: str | None = "all",
    verification_status: str | None = "all",
) -> str:
    stmt = _build_filtered_query(
        search=search,
        ward=ward,
        audit_status=audit_status,
        audit_priority=audit_priority,
        verification_status=verification_status,
        sort_by="property_id",
        sort_dir="asc",
    )
    rows = db.execute(stmt).all()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(
        [
            "property_id",
            "ward_no",
            "property_type",
            "construction_type",
            "usage_type",
            "built_up_area_sqft",
            "building_age",
            "assessment_year",
            "recorded_tax",
            "tax_rate",
            "construction_multiplier",
            "depreciation_percentage",
            "estimated_tax",
            "tax_difference",
            "discrepancy_percentage",
            "audit_status",
            "audit_priority",
            "audit_reason",
            "gis_valid",
            "verification_status",
            "assessor_notes",
        ]
    )
    def _safe_csv_text(val: str | None) -> str:
        if not val:
            return ""
        cleaned = val.replace("\r", " ").replace("\n", " ")
        if cleaned[0] in ("=", "+", "-", "@", "\t"):
            return f"'{cleaned}"
        return cleaned

    for prop, assessment, audit in rows:
        writer.writerow(
            [
                _safe_csv_text(prop.property_id),
                prop.ward_no if prop.ward_no is not None else "",
                _safe_csv_text(prop.property_type),
                _safe_csv_text(prop.construction_type),
                _safe_csv_text(prop.usage_type),
                prop.built_up_area_sqft if prop.built_up_area_sqft is not None else "",
                prop.building_age if prop.building_age is not None else "",
                prop.assessment_year if prop.assessment_year is not None else "",
                prop.recorded_tax if prop.recorded_tax is not None else "",
                assessment.tax_rate if assessment and assessment.tax_rate is not None else "",
                assessment.construction_multiplier
                if assessment and assessment.construction_multiplier is not None
                else "",
                assessment.depreciation_percentage
                if assessment and assessment.depreciation_percentage is not None
                else "",
                assessment.estimated_tax if assessment and assessment.estimated_tax is not None else "",
                audit.tax_difference if audit and audit.tax_difference is not None else "",
                audit.discrepancy_percentage
                if audit and audit.discrepancy_percentage is not None
                else "",
                _safe_csv_text(audit.audit_status if audit else "Missing data"),
                _safe_csv_text(audit.audit_priority if audit else "Needs Verification"),
                _safe_csv_text(audit.audit_reason if audit else ""),
                prop.gis_valid,
                _safe_csv_text(audit.verification_status if audit else "Unreviewed"),
                _safe_csv_text(audit.assessor_notes if audit else ""),
            ]
        )
    return output.getvalue()


def list_import_history(db: Session) -> list[DatasetImportRecord]:
    records = db.scalars(
        select(DatasetImportHistory).order_by(DatasetImportHistory.id.desc()).limit(25)
    ).all()
    return [
        DatasetImportRecord(
            id=rec.id,
            filename=rec.filename,
            source_type=rec.source_type,
            total_rows=rec.total_rows,
            accepted_rows=rec.accepted_rows,
            duplicate_rows_removed=rec.duplicate_rows_removed,
            invalid_gis_count=rec.invalid_gis_count,
            missing_data_count=rec.missing_data_count,
            status=rec.status,
            summary_note=rec.summary_note,
            is_demonstration_data=rec.is_demonstration_data,
            imported_at=rec.imported_at,
        )
        for rec in records
    ]
