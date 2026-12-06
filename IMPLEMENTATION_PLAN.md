# CIVIC ATLAS — Implementation Plan (3-Week Execution Roadmap)

**Project:** Municipal Property Tax GIS Assessment & Audit Tool  
**Gate:** Full application implementation starts **only after** user approval of the complete 9-screen Stitch design gallery and audit review.

---

## Completed: Design Phase
- Studied `Likely Story 2022`, `Istiak Ahmed GIS Dashboard`, and `Urbi` geospatial concepts.
- Established `CIVIC ATLAS` Design System (`assets/17368825077145231783`) in Stitch Project `2392713469003413504`.
- Refined the 3 core screens (`Welcome Page`, `Overview Dashboard`, `GIS Intelligence Workspace`) and generated the 6 remaining screens (`Staff Login`, `Property Records`, `Tax Assessment Studio`, `Audit Intelligence Centre`, `Data Management`, `Settings & Profile`).
- Exported all 9 PNG + HTML files to `.stitch/designs/`, verified them visually, and produced `DESIGN.md`, `BRAND_GUIDELINES.md`, `ARCHITECTURE.md`, `ASSET_MANIFEST.md`, `MOTION_GUIDELINES.md`, `COMPONENT_INVENTORY.md`, and `DESIGN_REVIEW.md`.

---

## Week 1 — Foundation, Auth, Backend Core & Welcome Experience
1. **Scaffold Monorepo Structure:**
   - `frontend/`: Vite + React + TypeScript + Tailwind CSS v4 + `shadcn/ui` components (from [COMPONENT_INVENTORY.md](./COMPONENT_INVENTORY.md)) + Google Fonts (`Unbounded`, `Syne`, `Plus Jakarta Sans`, `Space Mono`).
   - `backend/`: FastAPI + Uvicorn + SQLAlchemy + SQLite + Pandas + GeoPandas using `.venv`.
2. **Backend Core & Member 2 Hook:**
   - Implement SQLite schema (`wards`, `properties`, `tax_assessments`, `audit_findings`, `staff_users`, `import_jobs`).
   - Implement pluggable `assessment_engine.py` contract and clearly flagged `Synthetic Sample Dataset` seeder.
   - Implement `/api/v1/auth`, `/api/v1/dashboard`, `/api/v1/properties`, and `/api/v1/gis`.
3. **Public Welcome & Auth Shell:**
   - Build `/` Welcome Page with GSAP scroll choreography, borderless isometric SVG city sculpture, and reduced-motion support.
   - Build `/login` Staff Login & collapsible Hyper Indigo application shell.

## Week 2 — Flagship GIS Workspace, Dashboard & Property/Tax Modules
1. **GIS Intelligence Workspace (`/app/gis`):**
   - React Leaflet desaturated map with attribution, marker clusters, ward boundaries, parcel polygons (when geometry exists), dynamic heatmap layer from live assessment results, `Map Layers` popover, bottom Pill Dock, and Property Details Drawer.
2. **Overview Dashboard (`/app/overview`):**
   - Live API-driven Recharts (`Ward-Wise Tax Comparison`, `Property Category Distribution`, `Assessment Status Distribution`), 5 KPI cards, GIS Map Preview, and Recent Audit Findings feed.
3. **Property Records (`/app/properties`) & Tax Assessment Studio (`/app/assessments`):**
   - Searchable/filterable/sortable table with stacked `Recorded / Est.` column, pagination, CSV export, Tax Comparison cards, Member 2 engine breakdown table, and validation/error states.

## Week 3 — Audit Centre, Data Ingestion, Settings & End-to-End QA
1. **Audit Intelligence Centre (`/app/audit`):**
   - Ward-wise audit chart, priority/classification filters, `Potential Discrepancy` vs `Verified Violation` workflow, audit notes, timeline, and report export.
2. **Data Management (`/app/data`) & Settings (`/app/settings`):**
   - Drag-and-drop CSV/GeoJSON ingestion, Pandas/GeoPandas validation (duplicates, missing values, invalid coordinates), column mapper, import history, and compact Staff Profile / Accessibility preferences.
3. **Full Verification Suite:**
   - `pytest` + `httpx` backend API & spatial contract tests.
   - `Playwright` responsive & interactive E2E tests (`1440×900` desktop, `1280×800` laptop, `768×1024` tablet, `390×844` mobile).
   - `Chrome DevTools` LCP, accessibility, contrast, and zero-console-error audit.

---

## 3-Week Scope Management: Optional Features Safe to Postpone

To guarantee an extraordinary, rock-solid core product within the 3-week deadline, these optional enhancements can be postponed to post-MVP without affecting core grading or municipal usability:

1. **Full Dark Mode Theme Toggle (`Settings & Profile`):** Keep the Light Mode (`Electric Violet` + `Frost Grey` + `Pure White`) operational system 100% polished first; postpone a full dual-palette Dark Mode CSS token set across every Recharts/Leaflet tile layer.
2. **Heavy Three.js / React Three Fiber 3D WebGL City Model:** Use crisp layered SVG + GSAP parallax on the Welcome Page rather than building custom WebGL shaders/meshes unless spare time remains in Week 3.
3. **MapLibre GL JS 3D Building Extrusion:** Start with `React Leaflet` as planned; migrate to MapLibre only if large-scale vector tile 3D extrusion becomes a verified bottleneck.
4. **Custom Lasso / Freehand Polygon Drawing Tool (`GIS Pill Dock`):** Keep Zoom, Fullscreen, Re-center, Layer Switcher, and Parcel Click Inspection in MVP; defer freehand spatial lasso querying and multi-session remote token revocation UI (`Sign Out Other Sessions`).
5. **Interactive Column-Mapping Overrides for Arbitrary Exotic Schemas:** Support strict CSV/GeoJSON template matching + common header aliases in MVP; defer arbitrary drag-and-drop multi-file shapefile/projection re-mapping UI.
