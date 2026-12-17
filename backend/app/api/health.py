"""Health-check endpoint verifying API, SQLite database, and Member 2 engine status."""

from fastapi import APIRouter, Depends
from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

from app.assessment_engine.adapter import get_engine_metadata
from app.database.session import get_db
from app.models.property import DatasetImportHistory, Property
from app.schemas.common import HealthResponse

router = APIRouter(tags=["Health"])


@router.api_route("/health", methods=["GET", "HEAD"], response_model=HealthResponse, summary="Check API and database readiness")
def health_check(db: Session = Depends(get_db)) -> HealthResponse:
    db.execute(text("SELECT 1"))
    prop_count = db.scalar(select(func.count(Property.id))) or 0
    total_wards = db.scalar(select(func.count(func.distinct(Property.ward_no)))) or 0
    gis_valid_count = (
        db.scalar(select(func.count(Property.id)).where(Property.gis_valid.is_(True))) or 0
    )
    latest_import = db.scalar(
        select(DatasetImportHistory).order_by(DatasetImportHistory.id.desc()).limit(1)
    )
    is_demo = latest_import.is_demonstration_data if latest_import is not None else True

    engine_ver, method_ver = get_engine_metadata()
    return HealthResponse(
        status="ok",
        service="civic-atlas-api",
        version="1.0.0",
        database_connected=True,
        property_count=int(prop_count),
        total_wards=int(total_wards),
        gis_valid_count=int(gis_valid_count),
        is_demonstration_data=bool(is_demo),
        assessment_engine_mode="member2_live",
        engine_version=engine_ver,
        methodology_version=method_ver,
    )
