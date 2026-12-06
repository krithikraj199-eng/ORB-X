"""Assessment Studio and Audit Intelligence Centre API endpoints."""

from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.assessment_engine.adapter import DatasetValidationError
from app.database.session import get_db
from app.schemas.analytics import (
    AssessmentResultsResponse,
    AssessmentRunRequest,
    AuditResultsResponse,
    AuditVerificationPatchRequest,
)
from app.schemas.property import PropertySummary
from app.services.property_service import (
    SortField,
    export_audit_csv,
    get_assessment_results,
    list_audit_results,
    patch_audit_verification,
)
from app.services.seed_data import recalculate_existing_dataset

assessment_router = APIRouter(prefix="/assessment", tags=["Tax Assessment Engine"])
audit_router = APIRouter(prefix="/audit", tags=["Audit Intelligence"])


@assessment_router.post("/run", response_model=AssessmentResultsResponse, summary="Execute live Member 2 assessment engine")
def run_assessment(
    payload: AssessmentRunRequest,
    db: Session = Depends(get_db),
) -> AssessmentResultsResponse:
    override_dict = payload.config_override.model_dump(exclude_none=True) if payload.config_override else None
    try:
        recalculate_existing_dataset(
            db,
            config_override=override_dict,
            tolerance_percentage=payload.tolerance_percentage,
        )
    except DatasetValidationError as exc:
        raise HTTPException(
            status_code=422,
            detail={"code": "INVALID_ASSESSMENT_CONFIG", "message": str(exc), "details": exc.diagnostics},
        ) from exc
    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail={"code": "ASSESSMENT_FAILED", "message": str(exc)},
        ) from exc

    return get_assessment_results(db, page=1, page_size=15)


@assessment_router.get("/results", response_model=AssessmentResultsResponse, summary="Retrieve latest assessment results")
def assessment_results(
    ward: str | None = Query(default="all"),
    property_type: str | None = Query(default="all"),
    audit_status: str | None = Query(default="all"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=15, ge=1, le=500),
    db: Session = Depends(get_db),
) -> AssessmentResultsResponse:
    return get_assessment_results(
        db,
        ward=ward,
        property_type=property_type,
        audit_status=audit_status,
        page=page,
        page_size=page_size,
    )


@audit_router.get("/results", response_model=AuditResultsResponse, summary="List discrepancy and audit findings")
def audit_results(
    search: str | None = Query(default=None),
    ward: str | None = Query(default="all"),
    audit_status: str | None = Query(default="all"),
    audit_priority: str | None = Query(default="all"),
    verification_status: str | None = Query(default="all"),
    sort_by: SortField = Query(default="discrepancy_percentage"),
    sort_dir: Literal["asc", "desc"] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=15, ge=1, le=500),
    db: Session = Depends(get_db),
) -> AuditResultsResponse:
    return list_audit_results(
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


@audit_router.patch(
    "/{audit_id}/verification",
    response_model=PropertySummary,
    summary="Update human assessor verification status without overwriting engine audit_status",
)
def update_audit_verification(
    audit_id: int,
    payload: AuditVerificationPatchRequest,
    db: Session = Depends(get_db),
) -> PropertySummary:
    updated = patch_audit_verification(db, audit_id, payload)
    if updated is None:
        raise HTTPException(
            status_code=404,
            detail={"code": "AUDIT_RECORD_NOT_FOUND", "message": f"Audit finding '{audit_id}' was not found."},
        )
    return updated


@audit_router.get("/export", summary="Export filtered audit findings as CSV")
def export_audits(
    search: str | None = Query(default=None),
    ward: str | None = Query(default="all"),
    audit_status: str | None = Query(default="all"),
    audit_priority: str | None = Query(default="all"),
    verification_status: str | None = Query(default="all"),
    db: Session = Depends(get_db),
) -> Response:
    csv_text = export_audit_csv(
        db,
        search=search,
        ward=ward,
        audit_status=audit_status,
        audit_priority=audit_priority,
        verification_status=verification_status,
    )
    return Response(
        content=csv_text,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="civic_atlas_audit_export.csv"'},
    )
