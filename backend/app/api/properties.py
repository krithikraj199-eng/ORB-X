"""Property records API endpoints backed by Member 2 engine calculations."""

from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.api.deps import AuthContext, require_roles
from app.database.session import get_db
from app.schemas.property import PropertyDetail, PropertyListResponse
from app.services.property_service import SortField, get_property_detail, list_properties

router = APIRouter(prefix="/properties", tags=["Properties"])


@router.get("", response_model=PropertyListResponse, summary="List municipal properties")
def get_properties(
    search: str | None = Query(
        default=None,
        max_length=120,
        description="Search by property_id, ward_no, property_type, construction_type, or usage_type",
    ),
    ward: str | None = Query(default="all", max_length=24, description="Filter by ward number (e.g., 1..20 or W01)"),
    property_type: str | None = Query(default="all", max_length=48, description="Filter by property_type"),
    audit_status: str | None = Query(default="all", max_length=48, description="Filter by audit_status"),
    audit_priority: str | None = Query(default="all", max_length=48, description="Filter by audit_priority"),
    verification_status: str | None = Query(default="all", max_length=48, description="Filter by verification_status"),
    gis_valid: bool | None = Query(default=None, description="Filter by GIS coordinate validity"),
    sort_by: SortField = Query(default="property_id"),
    sort_dir: Literal["asc", "desc"] = Query(default="asc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=15, ge=1, le=500),
    _auth: AuthContext = Depends(require_roles("Administrator", "Municipal Assessor", "Auditor / Viewer")),
    db: Session = Depends(get_db),
) -> PropertyListResponse:
    return list_properties(
        db,
        search=search,
        ward=ward,
        property_type=property_type,
        audit_status=audit_status,
        audit_priority=audit_priority,
        verification_status=verification_status,
        gis_valid=gis_valid,
        sort_by=sort_by,
        sort_dir=sort_dir,
        page=page,
        page_size=page_size,
    )


@router.get("/{property_id}", response_model=PropertyDetail, summary="Retrieve single property details")
def get_property(
    property_id: str,
    _auth: AuthContext = Depends(require_roles("Administrator", "Municipal Assessor", "Auditor / Viewer")),
    db: Session = Depends(get_db),
) -> PropertyDetail:
    detail = get_property_detail(db, property_id)
    if detail is None:
        raise HTTPException(
            status_code=404,
            detail={"code": "PROPERTY_NOT_FOUND", "message": f"Property '{property_id}' was not found."},
        )
    return detail
