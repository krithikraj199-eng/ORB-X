"""CSV Dataset Validation, Upload, and Import History API endpoints."""

from pathlib import PurePath

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from sqlalchemy.orm import Session

from app.api.deps import AuthContext, require_roles
from app.assessment_engine.adapter import (
    DEFAULT_TOLERANCE_PERCENTAGE,
    DatasetValidationError,
    read_member2_csv,
    run_member2_pipeline,
    validate_raw_dataframe,
)
from app.core.config import get_settings
from app.database.session import get_db
from app.schemas.analytics import (
    DataHistoryResponse,
    DataUploadResponse,
    DataValidationResponse,
    DatasetImportRecord,
)
from app.services.auth_service import record_activity
from app.services.property_service import _serialize_run, get_dashboard_summary, list_import_history
from app.services.seed_data import persist_pipeline_dataset

data_router = APIRouter(prefix="/data", tags=["Dataset Management"])


def _sanitize_csv_filename(raw_filename: str | None) -> str:
    candidate = PurePath(raw_filename or "uploaded.csv").name.strip()
    if not candidate or "\x00" in candidate:
        return "uploaded.csv"
    return candidate[:180]


def _read_uploaded_csv(content: bytes, filename: str):
    max_bytes = get_settings().max_upload_bytes
    if len(content) > max_bytes:
        raise HTTPException(
            status_code=413,
            detail={
                "code": "FILE_TOO_LARGE",
                "message": f"CSV upload exceeds maximum limit of {max_bytes // (1024 * 1024)} MB.",
            },
        )
    if not content.strip():
        raise HTTPException(
            status_code=400,
            detail={"code": "EMPTY_FILE", "message": "Uploaded CSV file is empty."},
        )
    if not filename.lower().endswith(".csv"):
        raise HTTPException(
            status_code=400,
            detail={"code": "UNSUPPORTED_FILE_TYPE", "message": "Only .csv dataset files are supported."},
        )
    try:
        return read_member2_csv(content)
    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail={"code": "CSV_PARSE_ERROR", "message": f"Unable to parse CSV file: {exc}"},
        ) from exc


@data_router.post("/validate", response_model=DataValidationResponse, summary="Validate CSV against Member 2 schema (Admin only)")
async def validate_dataset(
    file: UploadFile = File(...),
    tolerance_percentage: float = Query(default=DEFAULT_TOLERANCE_PERCENTAGE, ge=0.0, le=100.0),
    auth: AuthContext = Depends(require_roles("Administrator")),
    db: Session = Depends(get_db),
) -> DataValidationResponse:
    content = await file.read()
    filename = _sanitize_csv_filename(file.filename)
    df = _read_uploaded_csv(content, filename)
    report = validate_raw_dataframe(df, tolerance_percentage=tolerance_percentage)
    record_activity(
        db,
        user_id=auth.user.id,
        username=auth.user.username,
        role=auth.user.role,
        action="dataset.validate",
        result="success" if report.valid else "failure",
        resource_type="dataset",
        resource_id=filename,
        detail=f"Dry-run validation ({report.total_rows} rows, valid={report.valid}).",
        ip_address=auth.client_ip,
    )
    return DataValidationResponse(
        valid=report.valid,
        filename=filename,
        total_rows=report.total_rows,
        unique_rows_after_dedup=report.unique_rows_after_dedup,
        duplicate_rows_removed=report.duplicate_rows_removed,
        duplicate_property_ids=report.duplicate_property_ids,
        blank_property_id_count=report.blank_property_id_count,
        missing_required_columns=report.missing_required_columns,
        missing_optional_columns=report.missing_optional_columns,
        numeric_coercion_warnings=report.numeric_coercion_warnings,
        invalid_gis_count=report.invalid_gis_count,
        missing_data_count=report.missing_data_count,
        assessable_count=report.assessable_count,
        unknown_property_types=report.unknown_property_types,
        unknown_construction_types=report.unknown_construction_types,
        errors=report.errors,
        warnings=report.warnings,
        summary_preview=report.summary_preview,
    )


@data_router.post("/upload", response_model=DataUploadResponse, summary="Validate, process via Member 2 engine, and persist CSV (Admin only)")
async def upload_dataset(
    file: UploadFile = File(...),
    tolerance_percentage: float = Query(default=DEFAULT_TOLERANCE_PERCENTAGE, ge=0.0, le=100.0),
    is_demonstration_data: bool = Query(default=False),
    auth: AuthContext = Depends(require_roles("Administrator")),
    db: Session = Depends(get_db),
) -> DataUploadResponse:
    content = await file.read()
    filename = _sanitize_csv_filename(file.filename)
    df = _read_uploaded_csv(content, filename)
    report = validate_raw_dataframe(df, tolerance_percentage=tolerance_percentage)

    validation_payload = DataValidationResponse(
        valid=report.valid,
        filename=filename,
        total_rows=report.total_rows,
        unique_rows_after_dedup=report.unique_rows_after_dedup,
        duplicate_rows_removed=report.duplicate_rows_removed,
        duplicate_property_ids=report.duplicate_property_ids,
        blank_property_id_count=report.blank_property_id_count,
        missing_required_columns=report.missing_required_columns,
        missing_optional_columns=report.missing_optional_columns,
        numeric_coercion_warnings=report.numeric_coercion_warnings,
        invalid_gis_count=report.invalid_gis_count,
        missing_data_count=report.missing_data_count,
        assessable_count=report.assessable_count,
        unknown_property_types=report.unknown_property_types,
        unknown_construction_types=report.unknown_construction_types,
        errors=report.errors,
        warnings=report.warnings,
        summary_preview=report.summary_preview,
    )

    if not report.valid:
        record_activity(
            db,
            user_id=auth.user.id,
            username=auth.user.username,
            role=auth.user.role,
            action="dataset.upload",
            result="failure",
            resource_type="dataset",
            resource_id=filename,
            detail="; ".join(report.errors) or "Validation failed.",
            ip_address=auth.client_ip,
        )
        raise HTTPException(
            status_code=422,
            detail={
                "code": "DATASET_VALIDATION_FAILED",
                "message": "; ".join(report.errors) or "Dataset failed Member 2 schema validation.",
                "details": validation_payload.model_dump(),
            },
        )

    try:
        pipeline_out = run_member2_pipeline(df, tolerance_percentage=tolerance_percentage)
    except DatasetValidationError as exc:
        raise HTTPException(
            status_code=422,
            detail={"code": "DATASET_PIPELINE_REJECTED", "message": str(exc), "details": exc.diagnostics},
        ) from exc

    import_record, run_record = persist_pipeline_dataset(
        db,
        pipeline_out,
        filename=filename,
        source_type="uploaded_csv",
        total_rows_in_source=len(df),
        is_demonstration_data=is_demonstration_data,
        replace_existing=True,
    )

    record_activity(
        db,
        user_id=auth.user.id,
        username=auth.user.username,
        role=auth.user.role,
        action="dataset.upload",
        result="success",
        resource_type="dataset",
        resource_id=filename,
        detail=f"Imported {import_record.accepted_rows}/{import_record.total_rows} parcels into database.",
        ip_address=auth.client_ip,
    )

    return DataUploadResponse(
        success=True,
        import_record=DatasetImportRecord(
            id=import_record.id,
            filename=import_record.filename,
            source_type=import_record.source_type,
            total_rows=import_record.total_rows,
            accepted_rows=import_record.accepted_rows,
            duplicate_rows_removed=import_record.duplicate_rows_removed,
            invalid_gis_count=import_record.invalid_gis_count,
            missing_data_count=import_record.missing_data_count,
            status=import_record.status,
            summary_note=import_record.summary_note,
            is_demonstration_data=import_record.is_demonstration_data,
            imported_at=import_record.imported_at,
        ),
        validation=validation_payload,
        latest_run=_serialize_run(run_record),
        summary=get_dashboard_summary(db),
    )


@data_router.get("/history", response_model=DataHistoryResponse, summary="List dataset upload and seed import history")
def data_history(
    _auth: AuthContext = Depends(require_roles("Administrator", "Municipal Assessor", "Auditor / Viewer")),
    db: Session = Depends(get_db),
) -> DataHistoryResponse:
    return DataHistoryResponse(items=list_import_history(db))
