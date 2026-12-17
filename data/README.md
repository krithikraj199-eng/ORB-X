# CIVIC ATLAS — Data Directory & Synthetic Dataset Source

All datasets currently loaded in Phase 1 are **deterministic synthetic demonstration fixtures** (`is_synthetic = True`), generated programmatically by `backend/app/services/seed_data.py` (`build_synthetic_records`).

## Source & Guardrails
- **Origin:** Programmatically generated synthetic Tamil Nadu-style municipal parcel grid (24 records across Wards `W01`–`W06`, centered around synthetic coordinates near `10.78° N, 79.14° E`) created strictly for development and testing.
- **Tax Figures:** `recorded_tax_inr` and `estimated_tax_inr` are synthetic fixture values (`fixture-stub-0.1.0`) pending Member 2's Google Colab Tamil Nadu municipal tax assessment & discrepancy engine ZIP.
- **No Official Claims:** None of the Phase 1 coordinates, owner labels (`Synthetic Parcel Holder #01`, etc.), or tax amounts represent real taxpayers, real municipal tax rolls, or verified cadastral boundaries.
