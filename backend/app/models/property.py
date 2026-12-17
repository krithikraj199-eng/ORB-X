"""SQLAlchemy ORM models aligned with Member 2's property tax assessment & audit contract."""

from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Index, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.session import Base


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


class DatasetImportHistory(Base):
    """Audit trail of CSV dataset validations and database ingestions."""

    __tablename__ = "dataset_import_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    filename: Mapped[str] = mapped_column(String(240), nullable=False)
    source_type: Mapped[str] = mapped_column(String(32), nullable=False, default="member2_seed")
    total_rows: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    accepted_rows: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    duplicate_rows_removed: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    invalid_gis_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    missing_data_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="completed")
    summary_note: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_demonstration_data: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    imported_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=_utc_now)


class AssessmentRun(Base):
    """Run metadata capturing applied TAX_CONFIG, tolerance, and summary totals."""

    __tablename__ = "assessment_runs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    run_id: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)
    dataset_id: Mapped[int | None] = mapped_column(
        ForeignKey("dataset_import_history.id", ondelete="SET NULL"), nullable=True
    )
    assessment_year: Mapped[int | None] = mapped_column(Integer, nullable=True)
    applied_config_json: Mapped[str] = mapped_column(Text, nullable=False)
    tolerance_percentage: Mapped[float] = mapped_column(Float, nullable=False, default=5.0)
    engine_version: Mapped[str] = mapped_column(String(64), nullable=False)
    methodology_version: Mapped[str] = mapped_column(String(64), nullable=False)
    total_properties: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    assessable_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    missing_data_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    recorded_tax_sum: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    estimated_tax_sum: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    net_tax_difference: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    potential_additional_tax: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    run_timestamp: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=_utc_now)


class Property(Base):
    """Municipal property record containing Member 2's 13 input fields + missing_data_flag."""

    __tablename__ = "properties"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    property_id: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)
    ward_no: Mapped[int | None] = mapped_column(Integer, nullable=True, index=True)
    property_type: Mapped[str | None] = mapped_column(String(64), nullable=True, index=True)
    latitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    longitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    gis_valid: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, index=True)
    area_sqft: Mapped[float | None] = mapped_column(Float, nullable=True)
    built_up_area_sqft: Mapped[float | None] = mapped_column(Float, nullable=True)
    land_area_sqft: Mapped[float | None] = mapped_column(Float, nullable=True)
    construction_type: Mapped[str | None] = mapped_column(String(64), nullable=True)
    building_age: Mapped[int | None] = mapped_column(Integer, nullable=True)
    assessment_year: Mapped[int | None] = mapped_column(Integer, nullable=True)
    usage_type: Mapped[str | None] = mapped_column(String(64), nullable=True)
    recorded_tax: Mapped[float | None] = mapped_column(Float, nullable=True)
    missing_data_flag: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=_utc_now)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utc_now, onupdate=_utc_now
    )

    assessments: Mapped[list["AssessmentResult"]] = relationship(
        back_populates="property", cascade="all, delete-orphan"
    )
    audit_findings: Mapped[list["AuditFinding"]] = relationship(
        back_populates="property", cascade="all, delete-orphan"
    )


class AssessmentResult(Base):
    """Persisted tax assessment metrics computed strictly by Member 2's calculate_tax."""

    __tablename__ = "assessment_results"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    property_ref_id: Mapped[int] = mapped_column(
        ForeignKey("properties.id", ondelete="CASCADE"), nullable=False, index=True
    )
    run_ref_id: Mapped[int | None] = mapped_column(
        ForeignKey("assessment_runs.id", ondelete="SET NULL"), nullable=True, index=True
    )
    tax_rate: Mapped[float | None] = mapped_column(Float, nullable=True)
    construction_multiplier: Mapped[float | None] = mapped_column(Float, nullable=True)
    depreciation_percentage: Mapped[float | None] = mapped_column(Float, nullable=True)
    estimated_tax: Mapped[float | None] = mapped_column(Float, nullable=True)
    engine_version: Mapped[str] = mapped_column(String(64), nullable=False)
    computed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=_utc_now)

    property: Mapped["Property"] = relationship(back_populates="assessments")


class AuditFinding(Base):
    """Persisted engine discrepancy outputs plus separate human assessor verification."""

    __tablename__ = "audit_findings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    property_ref_id: Mapped[int] = mapped_column(
        ForeignKey("properties.id", ondelete="CASCADE"), nullable=False, index=True
    )
    run_ref_id: Mapped[int | None] = mapped_column(
        ForeignKey("assessment_runs.id", ondelete="SET NULL"), nullable=True, index=True
    )
    tax_difference: Mapped[float | None] = mapped_column(Float, nullable=True)
    discrepancy_percentage: Mapped[float | None] = mapped_column(Float, nullable=True)
    audit_status: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    audit_reason: Mapped[str] = mapped_column(String(240), nullable=False)
    audit_priority: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    # Human verification is explicitly decoupled from engine-generated audit_status.
    verification_status: Mapped[str] = mapped_column(
        String(32), nullable=False, default="Unreviewed", index=True
    )
    assessor_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    verified_by: Mapped[str | None] = mapped_column(String(120), nullable=True)
    verified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=_utc_now)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utc_now, onupdate=_utc_now
    )

    property: Mapped["Property"] = relationship(back_populates="audit_findings")

    __table_args__ = (
        Index("ix_audit_findings_status_priority", "audit_status", "audit_priority"),
    )
