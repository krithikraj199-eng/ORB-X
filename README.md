<p align="center">
  <img src="frontend/src/assets/brand/orbx-logo-dark.svg" alt="ORB-X Logo" width="360" />
</p>

# ORB-X — Municipal Property Tax GIS Assessment & Audit Tool

**Full Form:** *Optimized Revenue & Building Exploration*  
**Tagline:** *Beyond Maps. Beyond Data.*  
**Category:** *Urban Spatial Intelligence*

**ORB-X** is a full-stack urban spatial intelligence platform that connects municipal property rolls, interactive Leaflet GIS parcel telemetry, deterministic Python tax assessment (`Assessment Engine v2.0` / `member2-v2.0`), automated discrepancy auditing, and decoupled human assessor verification behind role-based staff authentication.

> **Live Free-Tier Deployment:** **<https://orb-x.onrender.com>** (Single-origin **Render Free** Docker service in Singapore + **Neon Free PostgreSQL 18** in AWS Singapore; spins down after `15` min idle with `~30–60 s` cold wakeup). Launch directly via [ORB-X.url](ORB-X.url) or see [RENDER_DEPLOYMENT_GUIDE.md](RENDER_DEPLOYMENT_GUIDE.md) and [PRODUCTION_QA_REPORT.md](PRODUCTION_QA_REPORT.md).
>
> **Academic Demonstration Disclosure:** All property rolls, coordinates (`EPSG:4326` across synthetic Wards `1`–`20` in the Chennai/TN region), and `TAX_CONFIG` rates/multipliers are synthetic academic demonstration inputs generated for verification (`assessment_year=2026`). ORB-X carries no official municipal affiliation and intentionally does **not** fabricate official parcel polygons or administrative boundaries.
>
> **Retained Internal Compatibility Identifiers:** Existing environment variables (`CIVIC_ATLAS_*`), session/CSRF cookie names (`civic_atlas_session`, `civic_atlas_csrf`), local database filename (`civic_atlas.db`), browser preference key (`civic_atlas_preferences_v1`), Theme Studio JSON schema (`civic-atlas-theme-v1`), and health service field (`civic-atlas-api`) remain unchanged internally to preserve API, session, and deployment backwards compatibility.

---

## 1. Problem Statement & Project Objectives
Municipal property rolls frequently contain under-assessed structures, inconsistent built-up-area records, missing tax entries, and invalid coordinates scattered across spreadsheets without spatial context.

**Objectives:**
1. Validate raw municipal CSV property rolls strictly (missing columns, duplicate IDs, non-finite numbers, invalid coordinates separated from tax validity).
2. Execute Member 2's Python tax calculation and signed discrepancy engine (`preprocess_data -> calculate_tax -> detect_discrepancies`) cleanly on the backend without duplicating business rules in the browser.
3. Visualize geospatial parcel distributions, discrepancy clusters, and ward-level comparisons in an interactive GIS intelligence workspace.
4. Separate automated engine audit classifications (`Matched`, `Under-assessed`, `Over-assessed`, `Missing data`) from human assessor reviews (`Verified`, notes) while securing workflows under server-side Argon2id authentication and RBAC.

---

## 2. Major Features & Application Screens
1. **Welcome Page (`/`):** Editorial Obsidian Charcoal (`#18181B`) & Metallic Copper (`#B87333`) landing showcase with oversized `Unbounded` typography (`#FAFAF9` & Champagne Copper `#E7B98D`), custom 3D Obsidian/Travertine city sculpture (`NON-EVIDENTIARY VISUAL`), interactive 4-stage platform showcase, and GSAP/Motion animations honoring `prefers-reduced-motion`.
2. **Staff Login (`/login`):** Split-screen authentication view backed by Argon2id password verification, `HttpOnly` server-side session cookies, CSRF tokens, same-origin login validation, and brute-force rate limiting.
3. **Overview Dashboard (`/app/overview`):** Dynamic KPIs, ward-wise comparisons, Recharts analytics, data-quality separation (`comparable` vs `missing recorded_tax` estimates), and live GIS preview.
4. **GIS Intelligence Workspace (`/app/gis`):** Full-viewport React Leaflet map with clustered markers, OpenStreetMap basemap toggle, discrepancy thermal halos (non-boundary), search-to-zoom, ward/category/status filters, and property inspector drawer.
5. **Property Records (`/app/properties`):** Searchable, sortable, paginated roll explorer with stacked Recorded vs Estimated tax cells and CSV export.
6. **Tax Assessment Studio (`/app/assessments`):** Transparent calculation breakdown (`Built-up Area × Base Rate × Construction Multiplier × (1 - Depreciation)`) and configurable tolerance execution (`±5%` default).
7. **Audit Intelligence Centre (`/app/audit`):** Prioritized discrepancy queue (`High`, `Medium`, `Low`, `Needs Verification`, `None`), ward discrepancy bar charts, decoupled human verification workflow, and RFC-4180 CSV export.
8. **Data Management (`/app/data`):** Drag-and-drop CSV dry-run validation, duplicate & coordinate reporting, transactional ingestion, and import history (`Administrator` only).
9. **Settings, Profile & Theme Studio (`/app/settings`):** Accessible preferences (`reduced motion`, compact density), **Theme Studio** (`Obsidian & Copper` default plus 5 alternative presets, Light/Dark/System modes, custom HEX pickers with live WCAG AA recommendations, and JSON import/export), active session management, password updates, and `Administrator` user/activity ledger controls.

---

## 3. Application Screenshots

All screenshots below reflect the **ORB-X** **Obsidian & Copper** visual identity (`Beyond Maps. Beyond Data.`) captured from the single-origin production build backed by `Assessment Engine v2.0` (`500` synthetic parcels).

| Welcome Page (`/`) | Staff Login (`/login`) | Overview Dashboard (`/app/overview`) |
| :---: | :---: | :---: |
| ![Welcome Page](docs/screenshots/welcome-page.png) | ![Staff Login](docs/screenshots/staff-login.png) | ![Overview Dashboard](docs/screenshots/overview-dashboard.png) |

| GIS Intelligence Workspace (`/app/gis`) | Property Records (`/app/properties`) | Tax Assessment Studio (`/app/assessments`) |
| :---: | :---: | :---: |
| ![GIS Workspace](docs/screenshots/gis-workspace.png) | ![Property Records](docs/screenshots/property-records.png) | ![Tax Assessment Studio](docs/screenshots/tax-assessment-studio.png) |

| Audit Intelligence Centre (`/app/audit`) | Data Management (`/app/data`) | Settings & Theme Studio (`/app/settings`) |
| :---: | :---: | :---: |
| ![Audit Centre](docs/screenshots/audit-intelligence-centre.png) | ![Data Management](docs/screenshots/data-management.png) | ![Settings & Theme Studio](docs/screenshots/settings-theme-studio.png) |

| Dark Mode Dashboard (`/app/overview`) | Mobile Interface (`390×844`) |
| :---: | :---: |
| ![Dark Mode Dashboard](docs/screenshots/dark-mode-dashboard.png) | ![Mobile Interface](docs/screenshots/mobile-interface.png) |

---

## 4. Team Contributions
- **Member 1 (Full-Stack Platform, GIS UI, Security & Integration):** React 19 + Vite + TypeScript UI/UX, ORB-X Obsidian & Copper design system & orbital building logo, React Leaflet GIS Workspace, Recharts analytics, FastAPI REST API, SQLAlchemy/SQLite persistence, Member 2 engine adapter & transactional V2 cutover (`migrate_v2.py`), Argon2id session auth + RBAC + CSRF, containerization (`Dockerfile`/`compose.yaml`), and automated Playwright/pytest suites.
- **Member 2 (Tax & Discrepancy Engine):** Python preprocessing, tax estimation (`TAX_CONFIG`), signed discrepancy & priority classification (`member2-v1.0` & corrected `member2-v2.0`), reproducible `500`-parcel dataset generation, and the `29`-test algorithmic `unittest` suite (`member2_integration/`).

---

## 5. Technology Stack & Licensing Summary
- **Frontend:** React (`MIT`), Vite (`MIT`), TypeScript (`Apache-2.0`), Tailwind CSS (`MIT`), shadcn/ui + Radix UI (`MIT`), Lucide React (`ISC`), Recharts (`MIT`), Leaflet (`BSD-2-Clause`), React Leaflet (`Hippocratic-2.1`), Axios (`MIT`), Motion (`MIT`), GSAP (`Standard 'no charge' license` — non-commercial/standard app use; Club plugins not used).
- **Backend:** FastAPI (`MIT`), Uvicorn (`BSD-3-Clause`), SQLAlchemy (`MIT`), Pydantic (`MIT`), Argon2-CFFI (`MIT`), Python-Multipart (`Apache-2.0`), Pandas (`BSD-3-Clause`), NumPy (`BSD-3-Clause`/`MIT`), GeoPandas (`BSD-3-Clause`), Shapely (`BSD-3-Clause`), PyProj (`MIT`), Pytest (`MIT`), HTTPX (`BSD-3-Clause`).
- **Fonts & Basemaps:** Google Fonts (`Unbounded`, `Syne`, `Plus Jakarta Sans`, `Space Mono` — `SIL OFL 1.1`), OpenStreetMap contributors basemap tiles (attribution preserved in map controls).
- **Full License & Redistribution Terms:** See [LICENSE](LICENSE) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
- **Member 2 Upload & PR Guide:** See [MEMBER2_CONTRIBUTION_GUIDE.md](MEMBER2_CONTRIBUTION_GUIDE.md).

---

## 6. Quick Start, Dataset Init & Administrator Setup
Detailed step-by-step setup and cloud deployment procedures are documented in:
- [INSTALLATION_GUIDE.md](INSTALLATION_GUIDE.md) — Clean clone setup (`pip install -r backend/requirements.txt`, `npm ci`, `npm run build`), CLI admin creation, and local startup.
- [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) — Single-origin FastAPI serving, `Dockerfile` / `compose.yaml`, persistent SQLite volume rules, TLS headers, and hot backups.
- [ARCHITECTURE.md](ARCHITECTURE.md) — Component boundaries, API surface, and security model.
- [TAX_METHODOLOGY.md](TAX_METHODOLOGY.md) & [DATASET_PROVENANCE.md](DATASET_PROVENANCE.md) — Active `member2-v2.0` formulas, financial aggregates (`Rs. 2,626,278.41` recorded / `Rs. 2,798,365.77` all estimated / `Rs. 159,560.45` potential additional tax), and synthetic data disclosures.
- [SECURITY_ARCHITECTURE.md](SECURITY_ARCHITECTURE.md) & [ROLE_PERMISSION_MATRIX.md](ROLE_PERMISSION_MATRIX.md) — Auth, CSRF, rate limiting, RBAC matrix, and honest MVP limitations (SQLite `--workers 1`, append-only local activity log is not cryptographically tamper-proof).

```bash
# Provision initial Administrator (interactive prompt or --password-env)
cd backend
python -m app.cli create-admin --username civic_admin --email admin@municipality.example --full-name "Municipal Administrator"

# Start API & auto-seed tracked 500-property Member 2 V2 synthetic roll if DB is empty
uvicorn app.main:app --host 127.0.0.1 --port 8000
```
