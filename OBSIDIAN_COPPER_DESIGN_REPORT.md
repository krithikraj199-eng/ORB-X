# CIVIC ATLAS — Obsidian & Copper Visual Transformation Report

**Date:** 2026-12-16  
**Branch:** `member1-app` (Phase 7 commit `635f29a` preserved; `v0.1.0-integrated-mvp` through `v0.6.0-final-integrated` preserved)  
**Engine & Dataset:** `member2-v2.0` (`2026.2-tn-demo-v2`, `500` properties unmodified in `backend/civic_atlas.db`)

---

## 1. Approved Obsidian & Copper Palette Implementation

| Role | Name | Hex | Computed Accessibility Notes |
| :--- | :--- | :--- | :--- |
| **Primary / Hero** | Obsidian Black | `#18181B` | Primary display/hero backdrop (`--ca-brand-primary`, `--ca-hero-bg`) |
| **Sidebar / Dark Card** | Charcoal Surface | `#27272A` | Operational sidebar rail (`--ca-sidebar-bg`) and dark card surface |
| **Dark Elevated / Border** | Elevated Graphite | `#323236` | Dark mode card dividers & secondary containers |
| **Dark Page Backdrop** | Deep Black | `#09090B` | Dark mode page canvas and gradient endpoint |
| **Secondary / CTA Accent** | Metallic Copper | `#B87333` | Primary buttons & focus rings paired automatically with `#18181B` ink (`4.69:1` WCAG AA) |
| **Light-Mode Text Accent** | Aged Bronze Copper | `#8C4E19` | Auto-derived via `ensureAccessibleInk('#B87333', '#FFFFFF', 4.6)` (`5.56:1`–`6.1:1` AA on white/porcelain) |
| **Highlight** | Champagne Copper | `#E7B98D` | Hero headline contrast (`CITIES.`, `DECISIONS.` = `9.89:1` on `#18181B`) & hairline cadastral grid |
| **Neutral** | Warm Stone | `#D6D3D1` | Borders, table hairlines, and baseline comparison chart series |
| **Light Background** | Porcelain White | `#F5F5F4` | Default light-mode operational background (`--background`) |
| **Dark Text / Muted** | Ivory / Zinc Muted | `#FAFAF9` / `#A1A1AA` | High-contrast dark mode primary & muted typography |

Semantic audit status colors remain strictly independent of brand theme changes: `Matched` (`#0D9488`), `Under-assessed` (`#E11D48`), `Over-assessed` (`#D97706`), and `Missing data` (`#475569`) with tuned dark-mode badge surfaces.

---

## 2. Modified Modules & Original Assets
- **Theme Core & CSS Tokens:** [themes.ts](frontend/src/lib/themes.ts), [index.css](frontend/src/index.css), [index.html](frontend/index.html), [main.tsx](frontend/src/main.tsx), [usePreferences.ts](frontend/src/hooks/usePreferences.ts), [PreferencesProvider.tsx](frontend/src/hooks/PreferencesProvider.tsx).
- **Custom Artwork & Logo:** Added dedicated [civic-sculpture-obsidian.webp](frontend/src/assets/civic-sculpture-obsidian.webp) (`37.85 kB`, `1040×780`), kept `civic-sculpture-hero.webp` for optional `Electric Violet` preset, and converted [HeroIsometricCity.tsx](frontend/src/components/artwork/HeroIsometricCity.tsx), [LoginIsometricSculpture.tsx](frontend/src/components/artwork/LoginIsometricSculpture.tsx), [SpatialAuditPreviewCard.tsx](frontend/src/components/artwork/SpatialAuditPreviewCard.tsx), and [CivicAtlasLogo.tsx](frontend/src/components/brand/CivicAtlasLogo.tsx) to live CSS tokens.
- **Navigation & All 9 Screens:** Updated [App.tsx](frontend/src/App.tsx), [AppShell.tsx](frontend/src/components/layout/AppShell.tsx), [WelcomePage.tsx](frontend/src/pages/WelcomePage.tsx), [StaffLoginPage.tsx](frontend/src/pages/StaffLoginPage.tsx), [OverviewDashboardPage.tsx](frontend/src/pages/OverviewDashboardPage.tsx), [GISWorkspacePage.tsx](frontend/src/pages/GISWorkspacePage.tsx), [PropertyRecordsPage.tsx](frontend/src/pages/PropertyRecordsPage.tsx), [TaxAssessmentStudioPage.tsx](frontend/src/pages/TaxAssessmentStudioPage.tsx), [AuditCentrePage.tsx](frontend/src/pages/AuditCentrePage.tsx), [DataManagementPage.tsx](frontend/src/pages/DataManagementPage.tsx), [SettingsPage.tsx](frontend/src/pages/SettingsPage.tsx), and added [ThemeStudio.tsx](frontend/src/components/settings/ThemeStudio.tsx). Also refreshed all 3 inline Welcome WebPs (`gis-preview.webp`, `overview-preview.webp`, `properties-preview.webp`) and all 11 GitHub screenshots in [docs/screenshots/](docs/screenshots/) matching Obsidian & Copper (`bg-white` -> `bg-canvas` and `bg-slate-200` -> `bg-status-missing-bg` consistency fixes applied for dark mode).

---

## 3. Remaining Visual or Technical Limitations
- Dark mode keeps Leaflet basemap tiles (`OpenStreetMap` / `Light Canvas`) un-inverted by default to preserve street/geographic readability.
- Prior Electric Violet `docs/screenshots/*.png` assets are preserved in design-history backup (`history_electric_violet/`) outside tracked repository bloat and permanently in git tag `v0.6.0-final-integrated`.
