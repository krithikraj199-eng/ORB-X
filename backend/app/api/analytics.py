"""Dashboard summary and GIS intelligence API endpoints."""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.schemas.analytics import DashboardSummaryResponse, GisPropertiesResponse
from app.services.property_service import get_dashboard_summary, get_gis_properties

dashboard_router = APIRouter(prefix="/dashboard", tags=["Dashboard"])
gis_router = APIRouter(prefix="/gis", tags=["GIS Intelligence"])


@dashboard_router.get("/summary", response_model=DashboardSummaryResponse, summary="Get aggregated dashboard summary")
def dashboard_summary(db: Session = Depends(get_db)) -> DashboardSummaryResponse:
    return get_dashboard_summary(db)


@gis_router.get("/properties", response_model=GisPropertiesResponse, summary="Get valid GIS property markers")
def gis_properties(
    search: str | None = Query(default=None),
    ward: str | None = Query(default="all"),
    property_type: str | None = Query(default="all"),
    audit_status: str | None = Query(default="all"),
    audit_priority: str | None = Query(default="all"),
    db: Session = Depends(get_db),
) -> GisPropertiesResponse:
    return get_gis_properties(
        db,
        search=search,
        ward=ward,
        property_type=property_type,
        audit_status=audit_status,
        audit_priority=audit_priority,
    )
