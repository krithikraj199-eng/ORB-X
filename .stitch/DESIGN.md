# Design System: CIVIC ATLAS

**Tagline:** Smarter cities. Clearer decisions.  
**Stitch Project ID:** `2392713469003413504` · **Design System Asset ID:** `17368825077145231783`  
**Domain:** Municipal Property Tax GIS Assessment & Audit Intelligence Platform

---

## 1. Visual Theme & Atmosphere

CIVIC ATLAS unites two calibrated moods under one cohesive system across all 9 screens:

1. **Welcome & Authentication Showcase (Editorial & Kinetic):**
   Full-bleed Electric Violet (`#6200EE`) canvas anchored by oversized, tightly leaded `Unbounded` & `Syne` display typography alternating Pure White (`#FFFFFF`) and Deep Violet Ink (`#140E2B`), borderless isometric 3D city sculptures with Solar Orange (`#FF783E`) beacons, subtle geographic contour lines, and hairline-divided numbered capability rows.
2. **Operational GIS & Audit Suite (Clinical, Map-First):**
   Collapsible Hyper Indigo (`#5145F5`) left navigation rail framing a Frost Grey (`#F4F5FA`) workspace canvas and desaturated vector basemap (`≥85%` viewport width in GIS Workspace) topped with Pure White (`#FFFFFF`) floating HUD drawers, `1px` Whisper Lavender (`#E4E2F0`) borders, `Space Mono` technical telemetry, and semantic audit badges.

---

## 2. Color Palette & Roles

### Core Brand & Surfaces
- **Electric Violet (`#6200EE`)** — Welcome Page hero backdrop, Staff Login showcase canvas, and bold brand statements.
- **Hyper Indigo (`#5145F5`)** — Left navigation rail, primary operational buttons, active map halos, and focus rings.
- **Soft Lavender (`#DDD6FE`)** — Subtle hover tints, active nav pill washes, parcel buffer rings, and secondary chart series.
- **Pure White (`#FFFFFF`)** — Elevated HUD drawers, KPI & analytics cards, tables, modals, and high-contrast ink on `#6200EE`.
- **Frost Grey (`#F4F5FA`)** — Operational dashboard canvas, secondary wells, and desaturated basemap backdrop.
- **Solar Orange (`#FF783E`)** — Selective artistic highlights on 3D city beacons and editorial badges (never used as generic error UI).

### Text & Structural Neutrals
- **Deep Violet Ink (`#140E2B`)** — Primary readable headings, table headers, and alternating editorial ink (never pure `#000000`).
- **Slate Violet (`#4E4766`)** — Body copy and drawer descriptions.
- **Muted Mist (`#7E7896`)** — Axis ticks, timestamps, and metadata captions.
- **Whisper Lavender (`#E4E2F0`)** — 1px hairline borders and table row dividers.

### Independent Semantic Audit & Assessment Statuses
- **Verified / Compliant:** `#0D9488` marker, `#115E59` text on `#CCFBF1` surface (`Verified Violation` in Audit Centre uses `#5145F5` / `#140E2B` assessor-confirmed badge distinction).
- **Pending Review / Under Audit:** `#D97706` marker, `#92400E` text on `#FEF3C7` surface.
- **Potential Discrepancy / Flagged:** `#E11D48` marker, `#9F1239` text on `#FFE4E6` surface.
- **Unverified / Missing Geometry:** `#475569` marker, `#1E293B` text on `#E2E8F0` surface.

---

## 3. Typography Rules

- **Display (`Unbounded` — 600, 700, 800):** Hero statement (`SMARTER CITIES. CLEARER DECISIONS.`) and major landing headings. *(Note: Stitch's built-in theme enum substitutes `Syne` in exported mockups; production Tailwind maps `font-display` directly to `Unbounded`.)*
- **Brand & Editorial (`Syne` — 600, 700, 800):** `civic.atlas` lowercase logotype, feature spotlight headings, and operational view titles.
- **Application UI (`Plus Jakarta Sans` — 400, 500, 600, 700):** Compact navigation, forms, tables, drawers, and tooltips (`13px–16px`).
- **Technical & GIS (`Space Mono` — 400, 700):** Parcel IDs (`PCL-04-8821`), coordinates, ward codes, currency & area telemetry (`tabular-nums`).

---

## 4. Screen Architecture & Responsive Strategy

### Covered Screens (All 9 Finalized in Stitch)
1. **Welcome Page** — Asymmetric Electric Violet hero + borderless 3D isometric city + tilted audit preview + tabbed capability strip.
2. **Staff Login** — 50/50 split-screen with inline vector SVG isometric city showcase and accessible sign-in form with visibility toggle & validation states.
3. **Overview Dashboard** — Compact 5-KPI strip, `Ward-Wise Tax Comparison` Recharts grouped bar with interactive tooltip, Category & Status distributions, `GIS Map Preview`, and `Recent Audit Findings`.
4. **GIS Intelligence Workspace** — Map-first layout (`≥85%` canvas), collapsed icon rail, top-left search & `Map Layers` popover, bottom-left multi-column Legend, bottom-center Pill Tool Dock, right floating Property Details Drawer, and visible map attribution.
5. **Property Records** — Global search, Ward/Category/Status filters, sortable hairline table with loading/empty-state controls, pagination, CSV export, and Property Details Drawer.
6. **Tax Assessment Studio** — Property selector, inline validation/warning banners, 3-card tax comparison, `Calculation Breakdown` table, and `Assessment Methodology` panel explicitly bound to Member 2's pluggable Python engine (`assessment_engine.py`).
7. **Audit Intelligence Centre** — Summary strip, `Ward-Wise Audit Analysis` chart, Priority/Classification filters, `Audit Results Table` clearly distinguishing `Potential Discrepancy` from `Verified Violation`, and `Manual Verification Workflow` drawer + timeline.
8. **Data Management** — Drag-and-drop CSV/GeoJSON upload, 4-step validation pipeline, `Column Mapping` grid, Duplicate/Missing/Invalid Coordinate diagnostics, inline cell-highlighted `Dataset Preview`, and `Import History`.
9. **Settings & Profile** — Compact two-column preferences (`Staff Profile`, `Appearance`, `Accessibility`, `Session Management`).

### Responsive Breakpoints
- **Large Desktop (`≥1440px`):** Full expanded/collapsible rail, multi-column analytical grids, persistent side drawers.
- **Standard Laptop (`1024px–1439px`):** Default collapsed `68px` icon rail on data-heavy views (`GIS Workspace`, `Property Records`, `Audit Centre`) so tables and maps fit with zero horizontal overflow.
- **Tablet (`768px–1023px`):** 2-column KPI/chart wrap; Property Details Drawer slides over as an overlay `Sheet`.
- **Mobile (`<768px`):** Single-column vertical stack, bottom/hamburger drawer nav, swipeable bottom-sheet drawers on GIS Workspace, `44px` minimum touch targets, zero horizontal page scroll.

---

## 5. Anti-Patterns & Guardrails

- No legacy red velvet, gold, ivory, navy, mint, or charcoal colors.
- No hardcoded official municipal tax formulas or fabricated statistics presented as verified civic facts.
- No dark card frames or nested UI screenshots inside 3D isometric city illustrations.
- No `Inter`, generic serifs, or pure `#000000`.
