"""CSV Dataset Validation, Upload, and Import History API endpoints."""

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from sqlalchemy.orm import Session

from app.assessment_engine.adapter import (
    DEFAULT_TOLERANCE_PERCENTAGE,
    DatasetValidationError,
    read_member2_csv,
    run_member2_pipeline,
    validate_raw_dataframe,
)
from app.database.session import get_db
from app.schemas.analytics import (
    DataHistoryResponse,
    DataUploadResponse,
    DataValidationResponse,
    DatasetImportRecord,
)
from app.services.property_service import _serialize_run, get_dashboard_summary, list_import_history
from app.services.seed_data import persist_pipeline_dataset

data_router = APIRouter(prefix="/data", tags=["Dataset Management"])


def _read_uploaded_csv(content: bytes, filename: str):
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


@data_router.post("/validate", response_model=DataValidationResponse, summary="Validate CSV against Member 2 schema")
async def validate_dataset(
    file: UploadFile = File(...),
    tolerance_percentage: float = Query(default=DEFAULT_TOLERANCE_PERCENTAGE, ge=0.0, le=100.0),
) -> DataValidationResponse:
    content = await file.read()
    filename = file.filename or "uploaded.csv"
    df = _read_uploaded_csv(content, filename)
    report = validate_raw_dataframe(df, tolerance_percentage=tolerance_percentage)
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


@data_router.post("/upload", response_model=DataUploadResponse, summary="Validate, process via Member 2 engine, and persist CSV")
async def upload_dataset(
    file: UploadFile = File(...),
    tolerance_percentage: float = Query(default=DEFAULT_TOLERANCE_PERCENTAGE, ge=0.0, le=100.0),
    is_demonstration_data: bool = Query(default=False),
    db: Session = Depends(get_db),
) -> DataUploadResponse:
    content = await file.read()
    filename = file.filename or "uploaded.csv"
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
def data_history(db: Session = Depends(get_db)) -> DataHistoryResponse:
    return DataHistoryResponse(items=list_import_history(db))
