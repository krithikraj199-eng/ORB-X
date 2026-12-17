# CIVIC ATLAS — Reusable Component Inventory

Built on **customized `shadcn/ui` primitives**, **Lucide React** icons, **Recharts**, and **React Leaflet**, wired strictly to centralized semantic CSS variables (`--ca-brand-primary`, `--ca-brand-secondary`, `--ca-brand-accent`, `--ca-brand-highlight`, `--ca-brand-neutral`, `--background`, `--card`, `--border`, and independent semantic audit tokens) with **Obsidian & Copper** (`#18181B` / `#B87333` / `#F5F5F4`) as default.

> **Customization Rule:** Never ship raw unstyled defaults or hardcode brand hexes inside components. Components consume `--ca-*` CSS variables and shadcn surface variables (`border-edge`, `bg-surface`, `bg-canvas`, `bg-brand-accent`, `text-ink`), updating seamlessly across all 6 Theme Studio presets, custom palettes, Light mode, and Dark mode (`#09090B` / `#27272A` / `#323236`).

---

| Category | Component Name | `shadcn/ui` Base / Library | CIVIC ATLAS Customization & Usage |
| :--- | :--- | :--- | :--- |
| **Navigation** | `AppSidebarRail` (`AppShell.tsx`) | Custom + `Sheet`, `Tooltip` | Collapsible Charcoal (`#27272A` / `--ca-sidebar-bg`) vertical rail (`72px` icon-only / `240px` expanded), active copper ring pill, bottom Settings & copper-badged staff avatar, mobile drawer fallback. |
| **Search** | `GlobalParcelSearch` | `Input` | Quick jump & typeahead parcel search filtering by Parcel ID (`Space Mono`), ward, or construction type across Dashboard, GIS, and Property Records. |
| **Metrics** | `KpiSummaryCard` | `Card` | Clean `surface` card (`#FFFFFF` light / `#27272A` dark) with `1px` `border-edge`, `Space Mono` tabular figures, and Aged Bronze / semantic status accents. |
| **Theme Studio** | `ThemeStudio` (`ThemeStudio.tsx`) | Custom + `Card`, `Button`, `Input` | 6 curated preset cards, Light/Dark/System toggles, live mini workspace preview, custom HEX color pickers, live WCAG AA contrast meter + one-click accessible recommendations, and strict `#RRGGBB` JSON import/export. |
| **Charts** | `AnalyticsChartCard` | `Card` + `Recharts` | Dynamic CSS token bar series (`--ca-chart-4` Warm Stone recorded vs `--ca-chart-2` Metallic Copper estimated), `var(--border)` dashed gridlines, and dark/light adaptive `Tooltip`. |
| **GIS Map** | `GISWorkspacePage` | `React Leaflet` + `Sheet` | Full-viewport map stage, Charcoal floating Pill Tool Dock (`bg-[#18181B]/95` + copper `Clusters`), `Layers` & `Heatmap` toggles, `--ca-brand-accent` parcel selection rings, OpenStreetMap + Light Canvas basemaps. |
| **Property UI** | `ParcelSummaryCard` | `shadcn/card`, `Badge` | Compact parcel preview block showing Ward tag, category, geometry status (`Verified Polygon` vs `Synthetic`), and recorded/estimated tax bar. |
| **Tables** | `CivicDataTable` | `shadcn/table` | Hairline-divided (`#E4E2F0`) sortable table with sticky header, `Space Mono` IDs/currency columns, active row Soft Lavender highlight, and pagination footer. |
| **Status** | `AuditStatusBadge` | `shadcn/badge` | Accessible semantic badges: Verified (`#0D9488`/`#CCFBF1`), Pending (`#D97706`/`#FEF3C7`), Flagged (`#E11D48`/`#FFE4E6`), Unmapped (`#475569`/`#E2E8F0`), plus `Potential Discrepancy` vs `Verified Violation` variants. |
| **GIS Map** | `MapToolDock` & `MapLayerPopover` | `shadcn/popover`, `Switch`, `Button` | Bottom-center floating pill dock (`Fullscreen`, `Select`, active `Measure`, `Zoom +/-`, `Re-center`) + compact `Map Layers` switch popover + bottom-left `MapLegendCard`. |
| **Drawer** | `PropertyDetailsDrawer` | `shadcn/sheet` / `Drawer` + `Motion` | Floating inset right panel on desktop (`340px–380px`) and bottom sheet on mobile (`<768px`) showing full parcel telemetry, mini tax bar, and audit actions. |
| **Filters** | `FilterControlBar` | `shadcn/select`, `Tabs`, `Input` | Horizontal pill bar + Ward dropdown + Category/Priority chips with instant `Reset Filters` affordance. |
| **Ingestion** | `DatasetDropzone` & `ColumnMapper` | Custom Dropzone + `shadcn/progress`, `Select` | Drag-and-drop CSV/GeoJSON staging zone, 4-step `Progress` pipeline, schema field mapper, and inline invalid-cell preview highlights. |
| **Modals** | `ConfirmActionDialog` | `shadcn/alert-dialog`, `Dialog` | Confirmation flows for `Confirm Verified Violation`, `Commit Validated Dataset`, and `Sign Out Other Sessions`. |
| **Actions** | `CivicButton` | `shadcn/button` | Tactile `-1px` hover/press variants: `primary` (`#5145F5`), `hero` (`#FFFFFF` / `#6200EE`), `secondary` (`#FFFFFF` + `#E4E2F0`), `destructive` (`#E11D48`). |
| **Forms** | `CivicFormField` & `PasswordInput` | `shadcn/input`, `Label`, `Checkbox`, `Switch`, `Textarea` | Label-above inputs with Hyper Indigo focus ring, eye-visibility password toggle (`Staff Login`), and inline field error slots. |
| **Loading** | `DimensionSkeleton` & `EmptyStatePanel` | `shadcn/skeleton` | Layout-matched shimmer skeletons for KPI cards, charts, map frame, and table rows; custom cadastral vector empty-state panels. |
| **Feedback** | `CivicAlertBanner` & `Toast` | `shadcn/alert`, `Sonner` | Inline validation/warning/error banners (`Tax Studio`, `Data Management`, `Staff Login`) plus non-blocking top-right toast notifications. |
