# CIVIC ATLAS — Reusable Component Inventory

Built on **customized `shadcn/ui` primitives**, **Lucide React** icons, **Recharts**, and **React Leaflet**, styled strictly to [DESIGN.md](./DESIGN.md) (`#6200EE`, `#5145F5`, `#DDD6FE`, `#FFFFFF`, `#F4F5FA`, `#FF783E`, and semantic audit tokens).

> **Customization Rule:** Never ship raw default `shadcn/ui` grey/black styles. Every component overrides radii (`12px–16px` cards, `9999px` toolbars/pills), borders (`#E4E2F0`), shadows (`0 12px 32px -8px rgba(20,14,43,0.12)`), and focus rings (`#5145F5`).

---

| Category | Component Name | `shadcn/ui` Base / Library | CIVIC ATLAS Customization & Usage |
| :--- | :--- | :--- | :--- |
| **Navigation** | `AppSidebarRail` | Custom + `shadcn/sidebar`, `Tooltip` | Collapsible Hyper Indigo (`#5145F5`) vertical rail (`68px` icon-only / `224px` expanded), Soft Lavender active pill, bottom Settings & staff avatar, mobile drawer fallback. |
| **Search** | `GlobalParcelSearch` | `shadcn/command`, `Input` | `Cmd/Ctrl+K` quick palette + inline search bar filtering by Parcel ID (`Space Mono`), address, or Ward across Dashboard, GIS, and Property Records. |
| **Metrics** | `KpiSummaryCard` | `shadcn/card` | Compact Pure White card with `1px` Whisper Lavender border, `Space Mono` tabular figures, and semantic delta pill (`Overview Dashboard`, `Audit Centre`, `Tax Studio`). |
| **Charts** | `AnalyticsChartCard` | `shadcn/card` + `Recharts` | Custom violet/lavender series (`#6200EE`, `#5145F5`, `#8B5CF6`, `#DDD6FE`), dashed gridlines, and custom floating dark/light tooltip with `Space Mono` alignment. |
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
