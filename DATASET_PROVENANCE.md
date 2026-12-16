# CIVIC ATLAS — Dataset Provenance & Demonstration Disclosure

---

## 1. Active V2 Dataset vs Archived V1 Dataset
1. **Active Production Roll (`v2`, `500` parcels):** Tracked `member2_integration/final_reference/raw_properties.csv` (SHA-256 `7484A5485BC1E1BE8F469C90606C2B9920E696A7822E94D670A543874729173F`, matching extracted V2 `raw_properties.csv`) processed dynamically via `member2-v2.0` (`2026.2-tn-demo-v2`) into active [civic_atlas.db](file:///d:/PROJECTS/member%201%20seeemiii/backend/civic_atlas.db): `481` valid comparisons, `19` missing recorded tax, `Rs. 2,626,278.41` recorded tax, `Rs. 2,798,365.77` all valid estimated tax, `Rs. 2,700,943.53` comparable estimated tax, `Rs. 97,422.24` estimated tax on missing-roll parcels, `Rs. 74,665.12` net comparable difference, and `Rs. 159,560.45` potential additional tax.
2. **Archived Pre-Cutover V1 Roll (`v1`, `500` parcels):** [processed_properties.csv](file:///d:/PROJECTS/member%201%20seeemiii/member2_integration/extracted/processed_properties.csv) (`member2-v1.0`, `317` assessable, `183` missing recorded tax, `1,509,954.45` recorded, `1,550,076.13` estimated). Preserved for rollback in `data/private/civic_atlas_pre_v2_cutover.db` and `data/private/v1_archive_pre_cutover/`.

---

## 2. Coordinate & Boundary Disclosure
- **Geographic Spread:** Both synthetic rolls span coordinates in the Chennai / Tamil Nadu region (~`13.00°N–13.15°N`, `80.15°E–80.30°E`, `EPSG:4326`), grouped across `20` fictional numbered wards (`Ward 1`–`Ward 20`).
- **Non-Official Boundaries:** CIVIC ATLAS intentionally omits parcel polygons and official municipal ward boundaries. Optional GIS discrepancy halos and computed ward centroid rings are analytical cluster summaries strictly labelled as non-boundary visualizations.
- **Assessment Year & Billing Cycle:** `assessment_year = 2026`. Tax figures are comparative model outputs without an asserted half-yearly or annual municipal billing statutory cycle.
