"""Shared Pydantic schemas for API health and structured errors."""

from pydantic import BaseModel, Field


class ErrorDetail(BaseModel):
    code: str
    message: str
    details: dict | None = None


class ErrorResponse(BaseModel):
    error: ErrorDetail


class HealthResponse(BaseModel):
    status: str = Field(..., examples=["ok"])
    service: str
    version: str
    database_connected: bool
    property_count: int
    total_wards: int
    gis_valid_count: int
    is_demonstration_data: bool
    assessment_engine_mode: str
    engine_version: str
    methodology_version: str
    currency: str = "INR"
    assessment_year: int = 2026
