# CIVIC ATLAS — Asset Manifest

Tracks all visual assets, typography licenses, map attributions, design reference inspirations, original artwork files, and Stitch design exports used in **CIVIC ATLAS**.

> **Evidentiary Integrity Notice:** Conceptual isometric city sculptures and architectural SVG graphics are artistic brand storytelling only and must **not** be represented as verified property records, official cadastral surveys, or real satellite evidence. Application previews (`overview-preview.webp`, `gis-preview.webp`, `properties-preview.webp`) are real captures of the integrated demonstration platform (Assessment Year 2026).

---

## 1. Typography Assets

| Font Family | Role | Source | License |
| :--- | :--- | :--- | :--- |
| **Unbounded** (`700`, `800`) | Oversized Welcome Display Headings | Google Fonts | SIL Open Font License 1.1 |
| **Syne** (`700`, `800`) | Brand Wordmark (`civic.atlas`) & Section Titles | Google Fonts | SIL Open Font License 1.1 |
| **Plus Jakarta Sans** (`400`–`700`) | Application UI, Tables, Forms, Drawers | Google Fonts | SIL Open Font License 1.1 |
| **Space Mono** (`400`, `700`) | Parcel IDs, Coordinates, Tax Telemetry | Google Fonts | SIL Open Font License 1.1 |

---

## 2. Original Artistic & Application Preview Assets (Phase 2)

| Asset | File Path | Type / Size | Usage & Attribution |
| :--- | :--- | :--- | :--- |
| **Obsidian & Copper 3D Hero City** | [civic-sculpture-obsidian.webp](frontend/src/assets/civic-sculpture-obsidian.webp) | WebP (`37.85 kB`, `1040×780`) | Default Obsidian & Copper architectural city block: matte graphite towers, warm travertine blocks, smoked amber cadastral fins, metallic/champagne copper ribbons & pins on beveled dark obsidian plinth |
| **Electric Violet 3D Hero City (Legacy Preset)** | [civic-sculpture-hero.webp](frontend/src/assets/civic-sculpture-hero.webp) | WebP (`34.48 kB`, `1040×780`) | Preserved conceptual violet isometric city rendered cleanly when selecting the optional `Electric Violet` preset in Theme Studio |
| **Multi-Layer Isometric CAD SVG** | [HeroIsometricCity.tsx](frontend/src/components/artwork/HeroIsometricCity.tsx) | Layered Inline React SVG | Theme-reactive `VECTOR CAD` schematic using CSS tokens (`--ca-brand-primary`, `--ca-brand-accent`, `--ca-brand-highlight`, `--ca-brand-neutral`) |
| **Interactive Audit Blueprint Card** | [SpatialAuditPreviewCard.tsx](file:///d:/PROJECTS/member%201%20seeemiii/frontend/src/components/artwork/SpatialAuditPreviewCard.tsx) | Layered Inline React SVG | Tilted card synced dynamically to capabilities `01`–`04` |
| **Login Architectural Citadel SVG** | [LoginIsometricSculpture.tsx](file:///d:/PROJECTS/member%201%20seeemiii/frontend/src/components/artwork/LoginIsometricSculpture.tsx) | Layered Inline React SVG | Theme-reactive split-screen isometric tower illustration with Champagne/Metallic Copper beacon for `/login` |
| **ORB-X Full Logo & Variants (`SVG`)** | [OrbXLogo.tsx](file:///d:/PROJECTS/member%201%20seeemiii/frontend/src/components/brand/OrbXLogo.tsx) & `frontend/src/assets/brand/` | React + 5 Standalone SVGs | Approved central 3-building + curved globe + dual orbital ring identity (`orbx-logo-full.svg`, `orbx-icon.svg`, `orbx-logo-light.svg`, `orbx-logo-dark.svg`, `orbx-logo-mono.svg`) |
| **ORB-X Favicon & Social Preview** | `frontend/public/favicon.svg`, `orbx-icon-192.png`, `orbx-og-preview.png` | SVG & PNG (`192×192`, `1200×630`) | Browser tab emblem, Apple touch icon, and OpenGraph social card |
| **Genuine GIS Workspace Capture** | [gis-preview.webp](file:///d:/PROJECTS/member%201%20seeemiii/frontend/src/assets/previews/gis-preview.webp) | WebP (`135.01 kB` built, `1080×675`) | Refreshed ORB-X screenshot of `/app/gis` plotting 500 synthetic parcels on OpenStreetMap |
| **Genuine Overview Capture** | [overview-preview.webp](file:///d:/PROJECTS/member%201%20seeemiii/frontend/src/assets/previews/overview-preview.webp) | WebP (`67.40 kB` built, `1080×675`) | Refreshed ORB-X screenshot of `/app/overview` showing live Recharts analytics & Assessment Engine v2.0 KPIs |
| **Genuine Property Drawer Capture** | [properties-preview.webp](file:///d:/PROJECTS/member%201%20seeemiii/frontend/src/assets/previews/properties-preview.webp) | WebP (`25.57 kB` built, `1080×675`) | Refreshed ORB-X screenshot of `/app/properties` calculation breakdown drawer for `P0001` |

> **3D Tooling Note:** Blender MCP returned `Could not connect to Blender. Make sure the Blender addon is running` during Phase 2 asset generation, so all 3D visual concepts were realized cleanly via the `34.48 kB` WebP render and layered interactive React SVGs.

---

## 3. Design Reference Inspirations (Studied, Not Copied)

| Reference | Source URL | Usage Scope | Status |
| :--- | :--- | :--- | :--- |
| **Likely Story (2022 Awwwards SOTD)** | `https://www.awwwards.com/sites/likely-story-2022` | Welcome Page inspiration (electric purple canvas, oversized alternating display typography, asymmetric 3D compositions, hairline index) | Studied via browser inspection |
| **Geographic Information System Dashboard (Istiak Ahmed)** | `https://dribbble.com/shots/22337688-Geographic-Information-System-Dashboard` | Operational Dashboard & GIS Workspace inspiration (indigo sidebar rail, clean surfaces, floating HUD panels) | Studied via browser inspection |
| **Urbi Geospatial Intelligence** | `https://atlas.urbi.ae/` / `https://urbi.ae` | Spatial analytics inspiration (floating overlays, heatmaps, layered telemetry) | Referenced |

---

## 4. Stitch High-Fidelity Screen Exports (`projects/2392713469003413504`)

| Screen | Stitch Screen ID | Exported PNG | Exported HTML |
| :--- | :--- | :--- | :--- |
| **Welcome Page** | `bfaeb2f1520f44218ec7407fd28b9a15` | [.stitch/designs/welcome-page.png](file:///d:/PROJECTS/member%201%20seeemiii/.stitch/designs/welcome-page.png) | [.stitch/designs/welcome-page.html](file:///d:/PROJECTS/member%201%20seeemiii/.stitch/designs/welcome-page.html) |
| **Staff Login** | `a63c70e6351a4f59ad98ebab22281f31` | [.stitch/designs/staff-login.png](file:///d:/PROJECTS/member%201%20seeemiii/.stitch/designs/staff-login.png) | [.stitch/designs/staff-login.html](file:///d:/PROJECTS/member%201%20seeemiii/.stitch/designs/staff-login.html) |
| **Overview Dashboard** | `10059ba4fbb64b9f938218e964cbb709` | [.stitch/designs/overview-dashboard.png](file:///d:/PROJECTS/member%201%20seeemiii/.stitch/designs/overview-dashboard.png) | [.stitch/designs/overview-dashboard.html](file:///d:/PROJECTS/member%201%20seeemiii/.stitch/designs/overview-dashboard.html) |
| **GIS Intelligence Workspace** | `4a80615a95a74546984b105f263bd087` | [.stitch/designs/gis-workspace.png](file:///d:/PROJECTS/member%201%20seeemiii/.stitch/designs/gis-workspace.png) | [.stitch/designs/gis-workspace.html](file:///d:/PROJECTS/member%201%20seeemiii/.stitch/designs/gis-workspace.html) |
| **Property Records** | `1629b102729f46d896a9412dc05ca92a` | [.stitch/designs/property-records.png](file:///d:/PROJECTS/member%201%20seeemiii/.stitch/designs/property-records.png) | [.stitch/designs/property-records.html](file:///d:/PROJECTS/member%201%20seeemiii/.stitch/designs/property-records.html) |
| **Tax Assessment Studio** | `067fda9e694b4fec90cecfc8773e065c` | [.stitch/designs/tax-assessment-studio.png](file:///d:/PROJECTS/member%201%20seeemiii/.stitch/designs/tax-assessment-studio.png) | [.stitch/designs/tax-assessment-studio.html](file:///d:/PROJECTS/member%201%20seeemiii/.stitch/designs/tax-assessment-studio.html) |
| **Audit Intelligence Centre** | `169e1a3f10eb42a0911033b2c681c294` | [.stitch/designs/audit-intelligence-centre.png](file:///d:/PROJECTS/member%201%20seeemiii/.stitch/designs/audit-intelligence-centre.png) | [.stitch/designs/audit-intelligence-centre.html](file:///d:/PROJECTS/member%201%20seeemiii/.stitch/designs/audit-intelligence-centre.html) |
| **Data Management** | `74b3e16f92204007a865d6f11cc0fda7` | [.stitch/designs/data-management.png](file:///d:/PROJECTS/member%201%20seeemiii/.stitch/designs/data-management.png) | [.stitch/designs/data-management.html](file:///d:/PROJECTS/member%201%20seeemiii/.stitch/designs/data-management.html) |
| **Settings & Profile** | `7e9e161e8e984c1bb0d708daa72a45a6` | [.stitch/designs/settings-profile.png](file:///d:/PROJECTS/member%201%20seeemiii/.stitch/designs/settings-profile.png) | [.stitch/designs/settings-profile.html](file:///d:/PROJECTS/member%201%20seeemiii/.stitch/designs/settings-profile.html) |
