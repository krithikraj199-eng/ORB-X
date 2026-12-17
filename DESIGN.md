# Design System: ORB-X (Optimized Revenue & Building Exploration)

**Tagline:** Beyond Maps. Beyond Data. *(Hero Headline: Smarter cities. Clearer decisions.)*  
**Stitch Reference Project ID:** `2392713469003413504` · **Design System Asset ID:** `17368825077145231783`  
**Category:** Urban Spatial Intelligence · Municipal Property Tax GIS Assessment & Audit Tool

---

## 1. Visual Theme & Atmosphere

ORB-X unites two calibrated moods under one cohesive system across all 9 screens:

1. **Welcome & Authentication Showcase (Editorial & Architectural — Default Obsidian & Copper):**
   Full-bleed Obsidian Charcoal (`#18181B` -> `#09090B`) canvas anchored by oversized `Unbounded` & `Syne` display typography alternating Ivory (`#FAFAF9`) and Champagne Copper (`#E7B98D`), borderless isometric 3D Obsidian & Copper architectural city sculpture (`37.85 kB` WebP + dynamic CSS-token `HeroIsometricCity` SVG), warm hairline copper cadastral grid lines, Metallic Copper (`#B87333`) call-to-action buttons with WCAG AA `#18181B` ink, and hairline-divided numbered capability rows. *(Original Electric Violet theme preserved cleanly as an optional preset in Theme Studio.)*
2. **Operational GIS & Audit Suite (Porcelain Light Default + Charcoal Dark Mode):**
   Collapsible Charcoal (`#27272A`) left navigation rail framing a Porcelain White (`#F5F5F4`) light workspace (or Deep Black `#09090B` / Charcoal `#27272A` full dark mode) and OpenStreetMap / Light Gray Canvas vector basemaps (`≥85%` viewport width in GIS Workspace) topped with elevated floating HUD drawers, `1px` Warm Stone (`#D6D3D1`) borders, `Space Mono` technical telemetry, and semantic audit badges.

---

## 2. Color Palette & Roles

### Core Brand & Surfaces (Obsidian & Copper Default)
- **Obsidian Black (`#18181B`):** Primary hero backdrop, architectural typography ink, and structural headers (`--ca-brand-primary`, `--ca-hero-bg`).
- **Charcoal Surface (`#27272A`) / Deep Black (`#09090B`) / Elevated (`#323236`):** Operational navigation rail, dark-mode card surfaces, GIS floating control dock, and dark page backdrop.
- **Metallic Copper (`#B87333`):** Primary CTA buttons, active focus outlines, GIS parcel selection rings, and selective chart/brand emphasis (`--ca-brand-accent`, button foreground `#18181B` at `4.69:1` WCAG AA; small light-surface accent ink uses Aged Bronze `#8C4E19` at `5.56:1` WCAG AA).
- **Champagne Copper (`#E7B98D`):** Welcome hero headline accents (`CITIES.`, `DECISIONS.`), dark-surface accent highlights, and warm cadastral grid lines.
- **Porcelain White (`#F5F5F4`) & Pure White (`#FFFFFF`):** Operational light page canvas and elevated KPI/table cards.
- **Warm Stone (`#D6D3D1`):** 1px hairline borders, table dividers, and neutral baseline chart series.
- **Multi-Theme System (`ThemeStudio`):** Users may switch between 6 presets (`Obsidian & Copper`, `Electric Violet`, `Midnight Emerald`, `Urban Blue`, `Forest & Ivory`, `Midnight Cyan`) or custom `#RRGGBB` tokens across Light, Dark, and System appearances with live WCAG AA checks.

### Independent Semantic Audit & Assessment Statuses
- **Verified / Compliant:** `#0D9488` marker, `#115E59` text on `#CCFBF1` surface (`Verified Violation` in Audit Centre uses `#5145F5` / `#140E2B` assessor-confirmed badge distinction).
- **Pending Review / Under Audit:** `#D97706` marker, `#92400E` text on `#FEF3C7` surface.
- **Potential Discrepancy / Flagged:** `#E11D48` marker, `#9F1239` text on `#FFE4E6` surface.
- **Unverified / Missing Geometry:** `#475569` marker, `#1E293B` text on `#E2E8F0` surface.

---

## 3. Typography Rules

- **Display (`Unbounded` — 600, 700, 800):** Hero statement (`SMARTER CITIES. CLEARER DECISIONS.`) and major landing headings. *(Note: Stitch's built-in theme enum substitutes `Syne` in exported mockups; production Tailwind maps `font-display` directly to `Unbounded`.)*
- **Brand & Editorial (`Syne` — 600, 700, 800):** `ORB-X` metallic wordmark, feature spotlight headings, and operational view titles.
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

- No crude global CSS hue-rotation filters on photographic or architectural artwork.
- No hardcoded official municipal tax formulas or fabricated statistics presented as verified civic facts.
- No dark card frames or nested UI screenshots inside 3D isometric city illustrations.
- No unvalidated arbitrary CSS/HTML/script strings in Theme Studio JSON imports (`#RRGGBB` whitelist only).
