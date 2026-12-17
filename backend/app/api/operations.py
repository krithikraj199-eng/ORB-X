"""Assessment Studio and Audit Intelligence Centre API endpoints."""

from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.api.deps import AuthContext, require_roles
from app.assessment_engine.adapter import DatasetValidationError
from app.database.session import get_db
from app.schemas.analytics import (
    AssessmentResultsResponse,
    AssessmentRunRequest,
    AuditResultsResponse,
    AuditVerificationPatchRequest,
)
from app.schemas.property import PropertySummary
from app.services.auth_service import record_activity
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


@assessment_router.post("/run", response_model=AssessmentResultsResponse, summary="Execute live Member 2 assessment engine (Admin/Assessor)")
def run_assessment(
    payload: AssessmentRunRequest,
    auth: AuthContext = Depends(require_roles("Administrator", "Municipal Assessor")),
    db: Session = Depends(get_db),
) -> AssessmentResultsResponse:
    override_dict = payload.config_override.model_dump(exclude_none=True) if payload.config_override else None
    try:
        run_record = recalculate_existing_dataset(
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

    record_activity(
        db,
        user_id=auth.user.id,
        username=auth.user.username,
        role=auth.user.role,
        action="assessment.run",
        result="success",
        resource_type="assessment_run",
        resource_id=run_record.run_id if hasattr(run_record, "run_id") else None,
        detail=f"Executed Member 2 assessment engine with tolerance={payload.tolerance_percentage}%.",
        ip_address=auth.client_ip,
    )
    return get_assessment_results(db, page=1, page_size=15)


@assessment_router.get("/results", response_model=AssessmentResultsResponse, summary="Retrieve latest assessment results")
def assessment_results(
    ward: str | None = Query(default="all", max_length=24),
    property_type: str | None = Query(default="all", max_length=48),
    audit_status: str | None = Query(default="all", max_length=48),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=15, ge=1, le=500),
    _auth: AuthContext = Depends(require_roles("Administrator", "Municipal Assessor", "Auditor / Viewer")),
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
    search: str | None = Query(default=None, max_length=120),
    ward: str | None = Query(default="all", max_length=24),
    audit_status: str | None = Query(default="all", max_length=48),
    audit_priority: str | None = Query(default="all", max_length=48),
    verification_status: str | None = Query(default="all", max_length=48),
    sort_by: SortField = Query(default="discrepancy_percentage"),
    sort_dir: Literal["asc", "desc"] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=15, ge=1, le=500),
    _auth: AuthContext = Depends(require_roles("Administrator", "Municipal Assessor", "Auditor / Viewer")),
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
    auth: AuthContext = Depends(require_roles("Administrator", "Municipal Assessor")),
    db: Session = Depends(get_db),
) -> PropertySummary:
    # Enforce server-side verified_by attribution from the authenticated staff identity.
    enforced_payload = AuditVerificationPatchRequest(
        verification_status=payload.verification_status,
        assessor_notes=payload.assessor_notes,
        verified_by=f"{auth.user.full_name} ({auth.user.username})",
    )
    updated = patch_audit_verification(db, audit_id, enforced_payload)
    if updated is None:
        raise HTTPException(
            status_code=404,
            detail={"code": "AUDIT_RECORD_NOT_FOUND", "message": f"Audit finding '{audit_id}' was not found."},
        )
    record_activity(
        db,
        user_id=auth.user.id,
        username=auth.user.username,
        role=auth.user.role,
        action="audit.verify",
        result="success",
        resource_type="audit_finding",
        resource_id=str(audit_id),
        detail=f"Property {updated.property_id} marked verification_status='{updated.verification_status}'.",
        ip_address=auth.client_ip,
    )
    return updated


@audit_router.get("/export", summary="Export filtered audit findings as CSV")
def export_audits(
    search: str | None = Query(default=None, max_length=120),
    ward: str | None = Query(default="all", max_length=24),
    audit_status: str | None = Query(default="all", max_length=48),
    audit_priority: str | None = Query(default="all", max_length=48),
    verification_status: str | None = Query(default="all", max_length=48),
    auth: AuthContext = Depends(require_roles("Administrator", "Municipal Assessor", "Auditor / Viewer")),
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
    record_activity(
        db,
        user_id=auth.user.id,
        username=auth.user.username,
        role=auth.user.role,
        action="audit.export",
        result="success",
        resource_type="audit_export",
        detail=f"Exported CSV report (audit_status={audit_status}, ward={ward}).",
        ip_address=auth.client_ip,
    )
    return Response(
        content=csv_text,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="civic_atlas_audit_export.csv"'},
    )
