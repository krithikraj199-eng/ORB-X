# CIVIC ATLAS — Final Visual Verification & Comparison Report

**Date:** 2026-12-16  
**Verification Target:** Single-origin FastAPI production server (`CIVIC_ATLAS_ENV=production`, `CIVIC_ATLAS_SERVE_FRONTEND=true`, `127.0.0.1:8012`) backed by isolated hot clone of active `civic_atlas.db` (`member2-v2.0`, `500` properties).

---

## 1. Automated & Browser Verification Summary
- **Backend `pytest -v`:** **`30 passed, 0 failed`** (`23.12 s`, `1` Starlette `httpx2` deprecation warning).
- **Member 2 V2 Unit Tests (`unittest`):** **`29 passed, 0 failed`** (`0.219 s`).
- **Frontend Production Build (`npm run build`):** **`0` errors, `0` chunk warnings** (`1.37 s`, `index-BP2lnazP.js` = `362.23 kB` / `119.64 kB` gzip vs `351.22 kB` prior; refreshed previews `gis-preview.webp` `134.76 kB`, `overview-preview.webp` `66.54 kB`, `properties-preview.webp` `25.41 kB`).
- **Frontend Lint (`oxlint`):** **`0` errors**, `2` pre-existing shadcn export warnings (`42` files in `120 ms`).
- **Playwright Obsidian & Copper Matrix (`1m 02s`):**
  - **Viewports Tested (`0 px` horizontal overflow across all 9 routes):** `1920×1080`, `1440×900`, `1366×768`, `768×1024`, `390×844`.
  - **Console / Page / CSP / Local HTTP Errors:** **`0`** across Welcome, Staff Login, all 7 operational routes, Dark Mode, WCAG custom warnings, JSON import/export, 5 alternative presets, logout, and reduced motion.
  - **Theme Persistence Verified Across:** Page reload (`Dark` mode maintained), route navigation, logout (`/login` renders `obsidian-copper`), and fresh Playwright browser context (`localStorage` + session restoration).
  - **Hero Navigation Performance (`/` @ `1440×900`):** `domContentLoadedMs = 862 ms`, `loadEventMs = 863 ms`, `fcpMs = 1,148 ms`.
  - **Contact Sheets & GitHub Screenshots Generated:** All 11 Obsidian & Copper screenshots in `docs/screenshots/*.png` plus high-resolution gallery sheets `obsidian_preview/contact_sheet_9_screens.png` and `obsidian_preview/contact_sheet_themes_modes_mobile.png` verified cleanly with `0` console/page/HTTP errors.

---

## 2. Screenshot Inventory (Kept Separate in Artifact Folder Pending Approval)

| Category | Before (Electric Violet) | After (Obsidian & Copper / Themes) |
| :--- | :--- | :--- |
| Welcome Page (Desktop) | `final_v2_welcome_1440.png` | `obsidian_preview/obs_01_welcome_1440.png` |
| Welcome Page (Mobile) | `final_v2_welcome_390.png` | `obsidian_preview/obs_02_welcome_mobile_390.png` |
| Staff Login | `final_v2_login_1440.png` | `obsidian_preview/obs_03_login_1440.png` |
| Overview Dashboard (Light & Dark) | `final_v2_overview_1440.png` | `obsidian_preview/obs_04_overview_1440.png`, `obs_14_dark_overview_1440.png`, `obs_12_overview_mobile_390.png` |
| GIS Workspace (Light & Dark) | `final_v2_gis_1440.png` | `obsidian_preview/obs_05_gis_1440.png`, `obs_15_dark_gis_1440.png`, `obs_13_gis_mobile_390.png` |
| Property Records / Studio / Audit / Data / Settings | `final_v2_*_1440.png` | `obsidian_preview/obs_06_properties_1440.png` through `obs_10_settings_1440.png`, `obs_11_theme_studio_1440.png` |
| Alternative Presets (Overview) | — | `alt_electric_violet_1440.png`, `alt_midnight_emerald_1440.png`, `alt_urban_blue_1440.png`, `alt_forest_ivory_1440.png`, `alt_midnight_cyan_1440.png` |

---

## 3. Visual Audit Catch Resolved During Verification
Initial screenshot inspection (`obs_01_welcome_1440.png`, `obs_03_login_1440.png`) exposed a CSS cascade where `.bg-cadastral-grid`'s `background-size: 48px 48px` repeated `.hero-gradient`'s radial spotlight into subtle 48 px tiles. Moving `.bg-cadastral-grid` into a dedicated background overlay layer inside `WelcomePage.tsx` and `StaffLoginPage.tsx` and tightening `.sculpture-feather-mask` eliminated the tiling cleanly (`obs_01_welcome_1440.png` & `obs_03_login_1440.png` re-captured and verified).
