"""Pydantic schemas aligned with Member 2's 23-column assessment and audit contract."""

from datetime import datetime

from pydantic import BaseModel


class PropertySummary(BaseModel):
    id: int
    audit_id: int | None = None
    property_id: str
    ward_no: int | None = None
    property_type: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    gis_valid: bool
    area_sqft: float | None = None
    built_up_area_sqft: float | None = None
    land_area_sqft: float | None = None
    construction_type: str | None = None
    building_age: int | None = None
    assessment_year: int | None = None
    usage_type: str | None = None
    recorded_tax: float | None = None
    missing_data_flag: bool
    tax_rate: float | None = None
    construction_multiplier: float | None = None
    depreciation_percentage: float | None = None
    estimated_tax: float | None = None
    tax_difference: float | None = None
    discrepancy_percentage: float | None = None
    audit_status: str
    audit_reason: str
    audit_priority: str
    verification_status: str = "Unreviewed"
    assessor_notes: str | None = None


class PropertyDetail(PropertySummary):
    verified_by: str | None = None
    verified_at: datetime | None = None
    engine_version: str | None = None
    computed_at: datetime | None = None


class PropertyListResponse(BaseModel):
    items: list[PropertySummary]
    total: int
    page: int
    page_size: int
    total_pages: int
    wards: list[int]
    property_types: list[str]
    audit_statuses: list[str]
    audit_priorities: list[str]
    currency: str = "INR"
    assessment_year: int = 2026
