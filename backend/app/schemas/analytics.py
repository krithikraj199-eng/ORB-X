"""Pydantic schemas for Dashboard, GIS, Assessment Studio, Audit Centre, and Data Upload."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.property import PropertySummary


class PropertyTypeBreakdown(BaseModel):
    property_type: str
    total: int
    assessable: int
    under_assessed: int
    over_assessed: int
    matched: int
    missing_data: int
    recorded_tax_sum: float
    estimated_tax_sum: float
    potential_additional_tax: float


class WardBreakdown(BaseModel):
    ward_no: int
    total: int
    assessable: int
    under_assessed: int
    over_assessed: int
    matched: int
    missing_data: int
    recorded_tax_sum: float
    estimated_tax_sum: float
    potential_additional_tax: float


class AssessmentRunMetadata(BaseModel):
    run_id: str
    assessment_year: int | None = None
    applied_config: dict
    tolerance_percentage: float
    engine_version: str
    methodology_version: str
    total_properties: int
    assessable_count: int
    missing_data_count: int
    recorded_tax_sum: float
    estimated_tax_sum: float
    net_tax_difference: float
    potential_additional_tax: float
    run_timestamp: datetime


class DashboardSummaryResponse(BaseModel):
    total_properties: int
    total_wards: int
    assessable_count: int
    missing_data_count: int
    discrepancy_flag_count: int
    matched_count: int
    under_assessed_count: int
    over_assessed_count: int
    gis_valid_count: int
    gis_invalid_count: int
    recorded_tax_sum: float
    assessable_recorded_tax_sum: float
    estimated_tax_sum: float
    comparable_estimated_tax_sum: float = 0.0
    missing_recorded_estimated_tax_sum: float = 0.0
    net_tax_difference: float
    assessable_net_tax_difference: float
    potential_additional_tax: float
    over_assessed_excess_tax: float
    status_counts: dict[str, int]
    priority_counts: dict[str, int]
    property_type_breakdown: list[PropertyTypeBreakdown]
    ward_breakdown: list[WardBreakdown]
    latest_run: AssessmentRunMetadata | None = None
    currency: str = "INR"
    demonstration_notice: str


class GisPropertyMarker(BaseModel):
    property_id: str
    ward_no: int | None = None
    property_type: str | None = None
    construction_type: str | None = None
    usage_type: str | None = None
    latitude: float
    longitude: float
    built_up_area_sqft: float | None = None
    building_age: int | None = None
    recorded_tax: float | None = None
    estimated_tax: float | None = None
    tax_difference: float | None = None
    discrepancy_percentage: float | None = None
    audit_status: str
    audit_priority: str
    audit_reason: str
    verification_status: str


class GisPropertiesResponse(BaseModel):
    items: list[GisPropertyMarker]
    total_valid_markers: int
    excluded_invalid_gis_count: int
    wards: list[int]
    property_types: list[str]
    bounds: dict[str, float] | None = None
    demonstration_notice: str


class TaxConfigOverride(BaseModel):
    base_rates: dict[str, float] | None = None
    construction_multipliers: dict[str, float] | None = None
    annual_depreciation: float | None = Field(default=None, ge=0.0, le=0.2)
    maximum_depreciation: float | None = Field(default=None, ge=0.0, le=0.9)


class AssessmentRunRequest(BaseModel):
    tolerance_percentage: float = Field(default=5.0, ge=0.0, le=100.0)
    config_override: TaxConfigOverride | None = None


class AssessmentResultsResponse(BaseModel):
    latest_run: AssessmentRunMetadata | None = None
    tax_config: dict
    items: list[PropertySummary]
    total: int
    page: int
    page_size: int
    total_pages: int


class AuditResultsResponse(BaseModel):
    items: list[PropertySummary]
    total: int
    page: int
    page_size: int
    total_pages: int
    status_counts: dict[str, int]
    priority_counts: dict[str, int]
    verification_counts: dict[str, int]


class AuditVerificationPatchRequest(BaseModel):
    verification_status: Literal["Unreviewed", "Verified", "Disputed", "Resolved"]
    assessor_notes: str | None = Field(default=None, max_length=2000)
    verified_by: str | None = Field(default="Municipal Assessor", max_length=120)


class DataValidationResponse(BaseModel):
    valid: bool
    filename: str
    total_rows: int
    unique_rows_after_dedup: int
    duplicate_rows_removed: int
    duplicate_property_ids: list[str]
    blank_property_id_count: int
    missing_required_columns: list[str]
    missing_optional_columns: list[str]
    numeric_coercion_warnings: dict[str, int]
    invalid_gis_count: int
    missing_data_count: int
    assessable_count: int
    unknown_property_types: list[str]
    unknown_construction_types: list[str]
    errors: list[str]
    warnings: list[str]
    summary_preview: dict | None = None


class DatasetImportRecord(BaseModel):
    id: int
    filename: str
    source_type: str
    total_rows: int
    accepted_rows: int
    duplicate_rows_removed: int
    invalid_gis_count: int
    missing_data_count: int
    status: str
    summary_note: str | None = None
    is_demonstration_data: bool
    imported_at: datetime


class DataUploadResponse(BaseModel):
    success: bool
    import_record: DatasetImportRecord
    validation: DataValidationResponse
    latest_run: AssessmentRunMetadata
    summary: DashboardSummaryResponse


class DataHistoryResponse(BaseModel):
    items: list[DatasetImportRecord]
