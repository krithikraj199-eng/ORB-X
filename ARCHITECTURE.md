# CIVIC ATLAS — System Architecture

**Project:** Municipal Property Tax GIS Assessment & Audit Tool  
**Stack:** React + Vite + TypeScript + Tailwind CSS + shadcn/ui + React Leaflet + Recharts + FastAPI + SQLAlchemy + SQLite + GeoPandas

---

## 1. High-Level System Topology

```text
+-------------------------------------------------------------------------+
|                       Frontend SPA (React + Vite + TS)                  |
|  - Welcome Page (Unbounded/Syne + GSAP + Isometric 3D Art)              |
|  - App Shell (Hyper Indigo Sidebar + Auth Gate + Responsive Drawer)     |
|  - Overview Dashboard (Recharts KPIs + Mini GIS Preview + Audit Feed)   |
|  - GIS Intelligence Workspace (React Leaflet + Clusters + Heatmaps)     |
|  - Property Records | Tax Assessment | Audit Centre | Data Mgmt | Prefs |
+-----------------------------------+-------------------------------------+
                                    | Axios (REST JSON / GeoJSON)
                                    v
+-------------------------------------------------------------------------+
|                       Backend API (Python + FastAPI)                    |
|  - /api/v1/auth        (Staff login/session endpoints)                  |
|  - /api/v1/properties  (Search, filter, pagination, parcel details)     |
|  - /api/v1/gis         (GeoJSON parcels, ward boundaries, heatmaps)     |
|  - /api/v1/dashboard   (Aggregated KPIs, ward comparisons, categories)  |
|  - /api/v1/assessments (Hooks into Member 2 tax & audit algorithms)     |
|  - /api/v1/data        (CSV/GeoJSON upload, validation, synthetic seed) |
+-------------------+-------------------------------+---------------------+
                    |                               |
                    v                               v
     +------------------------------+   +-------------------------------+
     | SQLAlchemy ORM + SQLite DB   |   | Spatial / Analytics Engine    |
     | - wards, parcels,            |   | - Pandas & GeoPandas          |
     |   assessments, audit_flags,  |   | - Member 2 Tax & Discrepancy  |
     |   staff_users, import_jobs   |   |   Detection Module (Pluggable)|
     +------------------------------+   +-------------------------------+
```

---

## 2. Frontend Architecture (`frontend/`)

- **Core:** React 19, Vite, TypeScript (strict mode), Tailwind CSS v4.
- **UI Primitives:** Customized `shadcn/ui` components (Button, Input, Select, Badge, Sheet/Drawer, Dialog, Table, Tabs, Skeleton, Tooltip) styled to CIVIC ATLAS tokens (`#5145F5`, `#F4F5FA`, `#FFFFFF`, `#E4E2F0`), plus `lucide-react` icons.
- **Routing & Views:**
  1. `/` — Public Cinematic Welcome Page (`civic.atlas`)
  2. `/login` — Staff Login Entry
  3. `/app/overview` — Overview Dashboard
  4. `/app/gis` — Flagship GIS Intelligence Workspace
  5. `/app/properties` — Property Records Explorer & Constraint Matrix
  6. `/app/assessments` — Tax Assessment Workspace
  7. `/app/audit` — Audit Intelligence Centre
  8. `/app/data` — Data Management & Ingestion Console
  9. `/app/settings` — Settings & Staff Profile
- **GIS Workspace Engine (`React Leaflet`):**
  - Desaturated light basemap tiles with required attribution.
  - Marker clustering (`leaflet.markercluster` / React wrapper) for dense parcel sets.
  - Dynamic assessment-value / discrepancy heatmap layer derived strictly from live API assessment results.
  - Ward boundary & verified parcel polygon GeoJSON layers with interactive hover/click state.
  - Floating HUD overlays: Top search/ward filter bar, right-hand Property Details Drawer, bottom-left multi-column Legend popover, bottom-center Pill Tool Dock.
  - MapLibre GL JS considered only if future 3D vector tile extrusion exceeds Leaflet's canvas/SVG performance.
- **Data Visualization (`Recharts`):**
  - All KPIs and charts read dynamically from `/api/v1/dashboard/summary` — zero hardcoded final stats.
  - Violet/lavender series palette (`#6200EE`, `#5145F5`, `#8B5CF6`, `#DDD6FE`) + semantic audit accents.
- **Motion (`Motion` + optional `GSAP` / `Three.js`):**
  - `GSAP` for Welcome Page scroll choreography & staggered headline reveals.
  - `Motion` for spring-physics drawers, tab transitions, and card reveals, guarded by `useReducedMotion()`.
- **HTTP Client:** Typed `Axios` service layer with request/response interceptors, auth token handling, and structured error states.

---

## 3. Backend Architecture (`backend/`)

- **API Framework:** FastAPI + Uvicorn ASGI server with OpenAPI schema generation and Pydantic v2 validation.
- **Database (`SQLAlchemy` + `SQLite`):**
  - `wards`: ward ID, code, name, GeoJSON boundary polygon (optional/verified only).
  - `properties`: parcel ID, ward ID, address, category (Residential, Commercial, Industrial, Mixed, Vacant), recorded area, latitude/longitude, optional verified polygon geometry, `is_synthetic` flag.
  - `tax_assessments`: property ID, fiscal year, recorded tax, estimated tax, tax gap (`estimated - recorded`), assessment status, algorithm version.
  - `audit_findings`: property ID, discrepancy type, severity, confidence/rule note, review status (`verified`, `pending`, `flagged`, `unmapped`), auditor notes.
  - `import_jobs` & `staff_users`: upload audit trail and role-based staff authentication.
- **Geospatial & Data Processing (`Pandas` + `GeoPandas`):**
  - Validates uploaded CSV/GeoJSON/Shapefile inputs, normalizes CRS (`EPSG:4326`), computes spatial joins with ward polygons when geometry exists.
- **Member 2 Integration Contract (No Invented Tax Rules):**
  - Assessment & discrepancy logic is isolated behind a clean service interface (`backend/services/assessment_engine.py`):
    - Input: standardized `DataFrame` / `GeoDataFrame` of property attributes and spatial context.
    - Output: `estimated_tax`, `tax_gap`, `discrepancy_flag`, `audit_reason_code`, and `status`.
  - Until Member 2 supplies the official formulas/models, a clearly marked **Synthetic Benchmark Stub** (`is_synthetic=True`) populates demo scenarios without inventing official municipal tax rules.

---

## 4. Security, Privacy & Attribution Rules

- Credentials, JWT secrets, and API keys reside solely in `.env` (excluded from Git via `.gitignore`).
- Public Welcome Page exposes no sensitive municipal taxpayer PII.
- All map layers preserve tile provider attribution; synthetic data carries explicit UI badges; artistic 3D graphics are clearly non-evidentiary.

---

## 5. Verification & Testing Architecture

- **Backend:** `pytest` + `httpx` (`TestClient`) for API contracts, GeoJSON serialization, SQLite persistence, and assessment engine boundary tests.
- **Frontend E2E & Responsive:** `Playwright` (`@playwright/test` + Playwright MCP) across desktop (`1440×900`) and mobile (`390×844`) viewports checking navigation, map interactions, filter flows, and zero console errors.
- **Visual & Performance Audit:** `Chrome DevTools` for LCP, layout shift, contrast, and accessibility checks.
