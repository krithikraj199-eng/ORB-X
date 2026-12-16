"""Adapter wrapping Member 2's unmodified tax assessment and audit engine."""

from __future__ import annotations

import copy
import io
import math
import os
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd

from app.assessment_engine.audit_engine import detect_discrepancies as v1_detect_discrepancies
from app.assessment_engine.data_preprocessing import preprocess_data as v1_preprocess_data
from app.assessment_engine.tax_engine import TAX_CONFIG as V1_TAX_CONFIG

TAX_CONFIG = V1_TAX_CONFIG
from app.assessment_engine.tax_engine import calculate_tax as v1_calculate_tax
from app.assessment_engine.v2 import (
    TAX_CONFIG as V2_TAX_CONFIG,
    calculate_tax as v2_calculate_tax,
    detect_discrepancies as v2_detect_discrepancies,
    preprocess_data as v2_preprocess_data,
)

ENGINE_VERSION = "member2-v1.0"
METHODOLOGY_VERSION = "2026.1-tn-demo"
ENGINE_VERSION_V2 = "member2-v2.0"
METHODOLOGY_VERSION_V2 = "2026.2-tn-demo-v2"
DEFAULT_TOLERANCE_PERCENTAGE = 5.0
BOUNDARY_EPSILON = 1e-9


def get_active_engine_version() -> str:
    """Resolve active engine version ('member2-v2.0' default; 'member2-v1.0' when rollback env var is set)."""
    configured = os.getenv("CIVIC_ATLAS_ENGINE_VERSION", ENGINE_VERSION_V2).strip()
    return ENGINE_VERSION if configured == ENGINE_VERSION else ENGINE_VERSION_V2


def get_engine_metadata(engine_version: str | None = None) -> tuple[str, str]:
    """Return (engine_version, methodology_version) pair for the selected engine."""
    ver = engine_version or get_active_engine_version()
    if ver == ENGINE_VERSION_V2:
        return ENGINE_VERSION_V2, METHODOLOGY_VERSION_V2
    return ENGINE_VERSION, METHODOLOGY_VERSION


def _get_engine_impl(engine_version: str | None = None):
    ver = engine_version or get_active_engine_version()
    if ver == ENGINE_VERSION_V2:
        return v2_preprocess_data, v2_calculate_tax, v2_detect_discrepancies, V2_TAX_CONFIG, ver
    return v1_preprocess_data, v1_calculate_tax, v1_detect_discrepancies, V1_TAX_CONFIG, ENGINE_VERSION

CSV_NA_VALUES = ["", "NA", "N/A", "null", "NaN", "nan", "NULL"]

REQUIRED_RAW_COLUMNS = [
    "property_id",
    "ward_no",
    "property_type",
    "latitude",
    "longitude",
    "built_up_area_sqft",
    "construction_type",
    "building_age",
    "recorded_tax",
]

OPTIONAL_RAW_COLUMNS = [
    "area_sqft",
    "land_area_sqft",
    "assessment_year",
    "usage_type",
]

RAW_INPUT_COLUMNS = [
    "property_id",
    "ward_no",
    "property_type",
    "latitude",
    "longitude",
    "area_sqft",
    "built_up_area_sqft",
    "land_area_sqft",
    "construction_type",
    "building_age",
    "assessment_year",
    "usage_type",
    "recorded_tax",
]

NUMERIC_COLUMNS = [
    "ward_no",
    "latitude",
    "longitude",
    "area_sqft",
    "built_up_area_sqft",
    "land_area_sqft",
    "building_age",
    "assessment_year",
    "recorded_tax",
]


class DatasetValidationError(ValueError):
    """Raised when an input dataset violates Member 2 structural requirements."""

    def __init__(self, message: str, diagnostics: dict[str, Any] | None = None) -> None:
        super().__init__(message)
        self.diagnostics = diagnostics or {}


@dataclass
class ValidationReport:
    """Structured dataset validation diagnostics prior to database persistence."""

    valid: bool
    total_rows: int
    unique_rows_after_dedup: int
    duplicate_rows_removed: int
    duplicate_property_ids: list[str] = field(default_factory=list)
    blank_property_id_count: int = 0
    missing_required_columns: list[str] = field(default_factory=list)
    missing_optional_columns: list[str] = field(default_factory=list)
    numeric_coercion_warnings: dict[str, int] = field(default_factory=dict)
    invalid_gis_count: int = 0
    missing_data_count: int = 0
    assessable_count: int = 0
    unknown_property_types: list[str] = field(default_factory=list)
    unknown_construction_types: list[str] = field(default_factory=list)
    errors: list[str] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)
    summary_preview: dict[str, Any] | None = None


@dataclass
class PipelineRunOutput:
    """Result container from executing Member 2's full three-stage pipeline."""

    dataframe: pd.DataFrame
    records: list[dict[str, Any]]
    summary: dict[str, Any]
    applied_config: dict[str, Any]
    tolerance_percentage: float
    duplicate_rows_removed: int
    duplicate_property_ids: list[str]
    blank_property_ids_removed: int


def get_tax_config(
    config_override: dict[str, Any] | None = None,
    engine_version: str | None = None,
) -> dict[str, Any]:
    """Return a deep copy of Member 2's TAX_CONFIG, optionally merged with overrides."""
    _, _, _, active_tax_config, _ = _get_engine_impl(engine_version)
    base = copy.deepcopy(active_tax_config)
    if not config_override:
        return base

    for key in ("base_rates", "construction_multipliers"):
        if key in config_override and isinstance(config_override[key], dict):
            base[key].update({str(k).strip().title(): float(v) for k, v in config_override[key].items()})

    for scalar_key in ("annual_depreciation", "maximum_depreciation"):
        if scalar_key in config_override and config_override[scalar_key] is not None:
            base[scalar_key] = float(config_override[scalar_key])

    return base


def read_member2_csv(source: Path | str | bytes) -> pd.DataFrame:
    """Read CSV safely while preserving literal 'None' tokens in audit_priority."""
    read_kwargs: dict[str, Any] = {
        "keep_default_na": False,
        "na_values": CSV_NA_VALUES,
    }
    if isinstance(source, bytes):
        return pd.read_csv(io.BytesIO(source), **read_kwargs)
    return pd.read_csv(source, **read_kwargs)


def to_json_safe(value: Any, *, integer: bool = False) -> Any:
    """Convert Pandas/NumPy scalars, NaN, and Infinity into strict JSON-safe Python values."""
    if value is None:
        return None
    if isinstance(value, (bool, np.bool_)):
        return bool(value)
    if isinstance(value, str):
        stripped = value.strip()
        return stripped if stripped else None
    try:
        if pd.isna(value):
            return None
    except (TypeError, ValueError):
        pass
    if isinstance(value, (int, np.integer)):
        return int(value)
    if isinstance(value, (float, np.floating)):
        float_val = float(value)
        if not math.isfinite(float_val):
            return None
        if float_val == 0.0:
            float_val = 0.0
        return int(round(float_val)) if integer else float_val
    return value


def _normalize_property_id_series(series: pd.Series) -> pd.Series:
    normalized = series.astype("string").str.strip()
    return normalized.mask(normalized == "", pd.NA)


def _compute_gis_valid_mask(df: pd.DataFrame) -> pd.Series:
    return (
        df["latitude"].notna()
        & df["longitude"].notna()
        & df["latitude"].between(-90, 90)
        & df["longitude"].between(-180, 180)
    )


def validate_raw_dataframe(
    df: pd.DataFrame,
    *,
    config_override: dict[str, Any] | None = None,
    tolerance_percentage: float = DEFAULT_TOLERANCE_PERCENTAGE,
) -> ValidationReport:
    """Inspect a raw dataset against Member 2 schema and return rich validation diagnostics."""
    errors: list[str] = []
    warnings: list[str] = []

    if df.empty or len(df.columns) == 0:
        return ValidationReport(
            valid=False,
            total_rows=0,
            unique_rows_after_dedup=0,
            duplicate_rows_removed=0,
            errors=["Uploaded dataset contains no rows."],
        )

    columns_set = set(df.columns)
    missing_required = [col for col in REQUIRED_RAW_COLUMNS if col not in columns_set]
    missing_optional = [col for col in OPTIONAL_RAW_COLUMNS if col not in columns_set]

    if missing_required:
        errors.append(
            f"Missing required column(s): {', '.join(missing_required)}."
        )
        return ValidationReport(
            valid=False,
            total_rows=len(df),
            unique_rows_after_dedup=len(df),
            duplicate_rows_removed=0,
            missing_required_columns=missing_required,
            missing_optional_columns=missing_optional,
            errors=errors,
        )

    if missing_optional:
        warnings.append(
            f"Optional column(s) absent and defaulted to null: {', '.join(missing_optional)}."
        )

    work = df.copy()
    work["property_id"] = _normalize_property_id_series(work["property_id"])
    blank_ids = int(work["property_id"].isna().sum())
    if blank_ids > 0:
        errors.append(f"Found {blank_ids} row(s) with blank or missing property_id.")

    non_blank = work[work["property_id"].notna()].copy()
    duplicated_mask = non_blank["property_id"].duplicated(keep="first")
    duplicate_ids = sorted(non_blank.loc[duplicated_mask, "property_id"].astype(str).unique().tolist())
    duplicate_count = int(duplicated_mask.sum())
    if duplicate_count > 0:
        warnings.append(
            f"Detected {duplicate_count} duplicate property_id row(s); Member 2 preprocess_data retains the first record ({len(duplicate_ids)} unique duplicate ID(s))."
        )

    numeric_warnings: dict[str, int] = {}
    for col in NUMERIC_COLUMNS:
        if col in non_blank.columns:
            raw_series = non_blank[col]
            raw_non_empty = raw_series.notna() & (raw_series.astype("string").str.strip() != "")
            coerced = pd.to_numeric(raw_series, errors="coerce")
            bad_count = int((raw_non_empty & coerced.isna()).sum())
            if bad_count > 0:
                numeric_warnings[col] = bad_count

    if numeric_warnings:
        formatted = ", ".join(f"{k}: {v}" for k, v in numeric_warnings.items())
        warnings.append(f"Non-numeric values coerced to NaN ({formatted}).")

    if errors:
        return ValidationReport(
            valid=False,
            total_rows=len(df),
            unique_rows_after_dedup=len(non_blank) - duplicate_count,
            duplicate_rows_removed=duplicate_count,
            duplicate_property_ids=duplicate_ids[:25],
            blank_property_id_count=blank_ids,
            missing_required_columns=missing_required,
            missing_optional_columns=missing_optional,
            numeric_coercion_warnings=numeric_warnings,
            errors=errors,
            warnings=warnings,
        )

    pipeline_out = run_member2_pipeline(
        df,
        config_override=config_override,
        tolerance_percentage=tolerance_percentage,
    )
    audited = pipeline_out.dataframe
    active_cfg = pipeline_out.applied_config

    known_prop_types = set(active_cfg["base_rates"].keys())
    known_const_types = set(active_cfg["construction_multipliers"].keys())
    observed_prop_types = {
        str(val) for val in audited["property_type"].dropna().unique().tolist()
    }
    observed_const_types = {
        str(val) for val in audited["construction_type"].dropna().unique().tolist()
    }
    unknown_prop_types = sorted(observed_prop_types - known_prop_types)
    unknown_const_types = sorted(observed_const_types - known_const_types)

    if unknown_prop_types:
        warnings.append(
            f"Unmapped property_type value(s) defaulted to Missing data: {', '.join(unknown_prop_types)}."
        )
    if unknown_const_types:
        warnings.append(
            f"Unmapped construction_type value(s) defaulted to Missing data: {', '.join(unknown_const_types)}."
        )

    invalid_gis = int((~audited["gis_valid"]).sum())
    if invalid_gis > 0:
        warnings.append(
            f"{invalid_gis} row(s) have missing or out-of-range coordinates and will be excluded from GIS map markers while retained in tabular assessment."
        )

    missing_data_count = int((audited["audit_status"] == "Missing data").sum())
    assessable_count = int((audited["audit_status"] != "Missing data").sum())

    return ValidationReport(
        valid=True,
        total_rows=len(df),
        unique_rows_after_dedup=len(audited),
        duplicate_rows_removed=duplicate_count,
        duplicate_property_ids=duplicate_ids[:25],
        blank_property_id_count=blank_ids,
        missing_required_columns=missing_required,
        missing_optional_columns=missing_optional,
        numeric_coercion_warnings=numeric_warnings,
        invalid_gis_count=invalid_gis,
        missing_data_count=missing_data_count,
        assessable_count=assessable_count,
        unknown_property_types=unknown_prop_types,
        unknown_construction_types=unknown_const_types,
        errors=[],
        warnings=warnings,
        summary_preview=pipeline_out.summary,
    )


def run_member2_pipeline(
    raw_df: pd.DataFrame,
    *,
    config_override: dict[str, Any] | None = None,
    tolerance_percentage: float = DEFAULT_TOLERANCE_PERCENTAGE,
    drop_blank_ids: bool = False,
    engine_version: str | None = None,
) -> PipelineRunOutput:
    """Execute Member 2's preprocess_data -> calculate_tax -> detect_discrepancies pipeline."""
    if not math.isfinite(tolerance_percentage) or tolerance_percentage < 0 or tolerance_percentage > 100:
        raise DatasetValidationError(
            "tolerance_percentage must be between 0 and 100.",
            {"tolerance_percentage": tolerance_percentage},
        )

    missing_required = [col for col in REQUIRED_RAW_COLUMNS if col not in raw_df.columns]
    if missing_required:
        raise DatasetValidationError(
            f"Missing required column(s): {', '.join(missing_required)}.",
            {"missing_required_columns": missing_required},
        )

    work = raw_df.copy()
    for col in OPTIONAL_RAW_COLUMNS:
        if col not in work.columns:
            work[col] = np.nan

    work["property_id"] = _normalize_property_id_series(work["property_id"])
    blank_mask = work["property_id"].isna()
    blank_count = int(blank_mask.sum())
    if blank_count > 0:
        if not drop_blank_ids:
            raise DatasetValidationError(
                f"Dataset contains {blank_count} row(s) with blank or missing property_id.",
                {"blank_property_id_count": blank_count},
            )
        work = work.loc[~blank_mask].copy()

    duplicated_mask = work["property_id"].duplicated(keep="first")
    duplicate_count = int(duplicated_mask.sum())
    duplicate_ids = sorted(work.loc[duplicated_mask, "property_id"].astype(str).unique().tolist())
    # Deduplicate identically on first occurrence so staged V2 uploads cannot emit duplicate property_id keys.
    if duplicate_count > 0:
        work = work.loc[~duplicated_mask].copy()

    preprocess_fn, calc_tax_fn, detect_disc_fn, _, resolved_version = _get_engine_impl(engine_version)
    active_config = get_tax_config(config_override, engine_version=resolved_version)

    # Execute Member 2's unmodified three-stage pipeline
    processed_df = preprocess_fn(work)
    assessed_df = calc_tax_fn(processed_df, config=active_config)
    audited_df = detect_disc_fn(assessed_df, tolerance_percentage=tolerance_percentage)

    # Guard 1: Separate GIS coordinate validity without tainting tax assessability
    audited_df["gis_valid"] = _compute_gis_valid_mask(audited_df)

    # Guard 2: Handle zero/non-positive/non-finite estimated_tax cleanly instead of NaN division leaving "Matched"
    est_series = pd.to_numeric(audited_df["estimated_tax"], errors="coerce")
    non_finite_or_zero_est = (
        ~audited_df["missing_data_flag"]
        & (~np.isfinite(est_series) | (est_series <= 0))
    )
    if non_finite_or_zero_est.any():
        audited_df.loc[non_finite_or_zero_est, "missing_data_flag"] = True
        audited_df.loc[non_finite_or_zero_est, "audit_status"] = "Missing data"
        audited_df.loc[non_finite_or_zero_est, "audit_reason"] = (
            "Estimated tax is invalid or non-positive; manual verification required"
        )
        audited_df.loc[non_finite_or_zero_est, "audit_priority"] = "Needs Verification"
        audited_df.loc[non_finite_or_zero_est, "tax_difference"] = np.nan
        audited_df.loc[non_finite_or_zero_est, "discrepancy_percentage"] = np.nan

    # Guard 3: IEEE-754 floating-point boundary threshold protection near tolerance, 10%, and 25%
    comparable_mask = ~audited_df["missing_data_flag"] & audited_df["discrepancy_percentage"].notna()
    if comparable_mask.any():
        pct = pd.to_numeric(audited_df.loc[comparable_mask, "discrepancy_percentage"], errors="coerce")
        abs_pct = pct.abs()
        tol_snap = abs_pct <= (tolerance_percentage + BOUNDARY_EPSILON)
        if tol_snap.any():
            snap_idx = pct.index[tol_snap]
            audited_df.loc[snap_idx, "audit_status"] = "Matched"
            audited_df.loc[snap_idx, "audit_priority"] = "None"
            if resolved_version == ENGINE_VERSION_V2:
                audited_df.loc[snap_idx, "audit_reason"] = "Within accepted tolerance"

        flagged_idx = pct.index[~tol_snap]
        if len(flagged_idx) > 0:
            sub_abs = abs_pct.loc[flagged_idx]
            audited_df.loc[flagged_idx, "audit_priority"] = "Low"
            med_idx = flagged_idx[sub_abs >= (10.0 - BOUNDARY_EPSILON)]
            if len(med_idx) > 0:
                audited_df.loc[med_idx, "audit_priority"] = "Medium"
            high_idx = flagged_idx[sub_abs >= (25.0 - BOUNDARY_EPSILON)]
            if len(high_idx) > 0:
                audited_df.loc[high_idx, "audit_priority"] = "High"

    # Guard 4: Keep priority coherent across Matched and Missing data states
    matched_mask = audited_df["audit_status"] == "Matched"
    if matched_mask.any():
        audited_df.loc[matched_mask, "audit_priority"] = "None"

    missing_mask = audited_df["audit_status"] == "Missing data"
    if missing_mask.any():
        audited_df.loc[missing_mask, "audit_priority"] = "Needs Verification"

    flagged_none_mask = (
        audited_df["audit_status"].isin(["Under-assessed", "Over-assessed"])
        & (audited_df["audit_priority"] == "None")
    )
    if flagged_none_mask.any():
        audited_df.loc[flagged_none_mask, "audit_priority"] = "Low"

    records = dataframe_to_json_records(audited_df)
    summary = compute_summary_metrics(audited_df)

    return PipelineRunOutput(
        dataframe=audited_df,
        records=records,
        summary=summary,
        applied_config=active_config,
        tolerance_percentage=float(tolerance_percentage),
        duplicate_rows_removed=duplicate_count,
        duplicate_property_ids=duplicate_ids,
        blank_property_ids_removed=blank_count if drop_blank_ids else 0,
    )


def dataframe_to_json_records(audited_df: pd.DataFrame) -> list[dict[str, Any]]:
    """Serialize post-audit DataFrame into strict JSON-safe dictionaries."""
    int_fields = {"ward_no", "building_age", "assessment_year"}
    bool_fields = {"missing_data_flag", "gis_valid"}

    records: list[dict[str, Any]] = []
    for row in audited_df.to_dict(orient="records"):
        clean: dict[str, Any] = {}
        for key, value in row.items():
            if key in int_fields:
                clean[key] = to_json_safe(value, integer=True)
            elif key in bool_fields:
                clean[key] = bool(value) if value is not None and not pd.isna(value) else False
            else:
                clean[key] = to_json_safe(value)
        records.append(clean)
    return records


def compute_summary_metrics(audited_df: pd.DataFrame) -> dict[str, Any]:
    """Compute canonical municipal KPIs directly from Member 2 pipeline output."""
    total_properties = int(len(audited_df))
    total_wards = int(audited_df["ward_no"].dropna().nunique())

    assessable_mask = audited_df["audit_status"] != "Missing data"
    under_mask = audited_df["audit_status"] == "Under-assessed"
    over_mask = audited_df["audit_status"] == "Over-assessed"
    matched_mask = audited_df["audit_status"] == "Matched"
    missing_mask = audited_df["audit_status"] == "Missing data"

    gis_valid_mask = (
        audited_df["gis_valid"]
        if "gis_valid" in audited_df.columns
        else _compute_gis_valid_mask(audited_df)
    )

    rec_series = pd.to_numeric(audited_df["recorded_tax"], errors="coerce")
    est_series = pd.to_numeric(audited_df["estimated_tax"], errors="coerce")

    recorded_tax_sum = round(float(rec_series[np.isfinite(rec_series)].sum()), 2)
    assessable_rec = rec_series[assessable_mask]
    assessable_recorded_tax_sum = round(
        float(assessable_rec[np.isfinite(assessable_rec)].sum()), 2
    )
    estimated_tax_sum = round(float(est_series[np.isfinite(est_series)].sum()), 2)
    comparable_est = est_series[assessable_mask]
    comparable_estimated_tax_sum = round(
        float(comparable_est[np.isfinite(comparable_est)].sum()), 2
    )
    missing_rec_est = est_series[rec_series.isna()]
    missing_recorded_estimated_tax_sum = round(
        float(missing_rec_est[np.isfinite(missing_rec_est)].sum()), 2
    )

    net_tax_difference = round(comparable_estimated_tax_sum - assessable_recorded_tax_sum, 2)
    assessable_net_tax_difference = net_tax_difference
    potential_additional_tax = round(
        float(audited_df.loc[under_mask, "tax_difference"].dropna().sum()), 2
    )
    over_assessed_excess_tax = round(
        float((-audited_df.loc[over_mask, "tax_difference"].dropna()).sum()), 2
    )

    status_counts = {
        status: int((audited_df["audit_status"] == status).sum())
        for status in ["Matched", "Under-assessed", "Over-assessed", "Missing data"]
    }
    priority_counts = {
        priority: int((audited_df["audit_priority"] == priority).sum())
        for priority in ["High", "Medium", "Low", "Needs Verification", "None"]
    }

    property_type_breakdown: list[dict[str, Any]] = []
    for prop_type, group in audited_df.groupby("property_type", dropna=True):
        property_type_breakdown.append(
            {
                "property_type": str(prop_type),
                "total": int(len(group)),
                "assessable": int((group["audit_status"] != "Missing data").sum()),
                "under_assessed": int((group["audit_status"] == "Under-assessed").sum()),
                "over_assessed": int((group["audit_status"] == "Over-assessed").sum()),
                "matched": int((group["audit_status"] == "Matched").sum()),
                "missing_data": int((group["audit_status"] == "Missing data").sum()),
                "recorded_tax_sum": round(float(group["recorded_tax"].dropna().sum()), 2),
                "estimated_tax_sum": round(float(group["estimated_tax"].dropna().sum()), 2),
                "potential_additional_tax": round(
                    float(
                        group.loc[group["audit_status"] == "Under-assessed", "tax_difference"]
                        .dropna()
                        .sum()
                    ),
                    2,
                ),
            }
        )
    property_type_breakdown.sort(key=lambda item: item["total"], reverse=True)

    ward_breakdown: list[dict[str, Any]] = []
    for ward_no, group in audited_df.dropna(subset=["ward_no"]).groupby("ward_no"):
        ward_int = int(round(float(ward_no)))
        ward_rec = round(float(group["recorded_tax"].dropna().sum()), 2)
        ward_est = round(float(group["estimated_tax"].dropna().sum()), 2)
        ward_breakdown.append(
            {
                "ward_no": ward_int,
                "total": int(len(group)),
                "assessable": int((group["audit_status"] != "Missing data").sum()),
                "under_assessed": int((group["audit_status"] == "Under-assessed").sum()),
                "over_assessed": int((group["audit_status"] == "Over-assessed").sum()),
                "matched": int((group["audit_status"] == "Matched").sum()),
                "missing_data": int((group["audit_status"] == "Missing data").sum()),
                "recorded_tax_sum": ward_rec,
                "estimated_tax_sum": ward_est,
                "potential_additional_tax": round(
                    float(
                        group.loc[group["audit_status"] == "Under-assessed", "tax_difference"]
                        .dropna()
                        .sum()
                    ),
                    2,
                ),
            }
        )
    ward_breakdown.sort(key=lambda item: item["ward_no"])

    return {
        "total_properties": total_properties,
        "total_wards": total_wards,
        "assessable_count": int(assessable_mask.sum()),
        "missing_data_count": int(missing_mask.sum()),
        "discrepancy_flag_count": int((under_mask | over_mask).sum()),
        "matched_count": int(matched_mask.sum()),
        "under_assessed_count": int(under_mask.sum()),
        "over_assessed_count": int(over_mask.sum()),
        "gis_valid_count": int(gis_valid_mask.sum()),
        "gis_invalid_count": int((~gis_valid_mask).sum()),
        "recorded_tax_sum": recorded_tax_sum,
        "assessable_recorded_tax_sum": assessable_recorded_tax_sum,
        "estimated_tax_sum": estimated_tax_sum,
        "comparable_estimated_tax_sum": comparable_estimated_tax_sum,
        "missing_recorded_estimated_tax_sum": missing_recorded_estimated_tax_sum,
        "net_tax_difference": net_tax_difference,
        "assessable_net_tax_difference": assessable_net_tax_difference,
        "potential_additional_tax": potential_additional_tax,
        "over_assessed_excess_tax": over_assessed_excess_tax,
        "status_counts": status_counts,
        "priority_counts": priority_counts,
        "property_type_breakdown": property_type_breakdown,
        "ward_breakdown": ward_breakdown,
    }
