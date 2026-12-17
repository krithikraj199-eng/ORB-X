# CIVIC ATLAS — Frontend Performance & Bundle Optimization Report

**Date:** 2026-12-06  
**Branch:** `member1-app`  
**Build Tooling:** TypeScript `~7.0.2`, Vite `8.4.1` (Rolldown bundler), Tailwind CSS `v4.3.5`

---

## 1. Optimization Techniques Applied
1. **Route-Level Code Splitting (`React.lazy` + `Suspense`):** Split `WelcomePage`, `StaffLoginPage`, `OverviewDashboardPage`, `GISWorkspacePage`, `PropertyRecordsPage`, `TaxAssessmentStudioPage`, `AuditCentrePage`, `DataManagementPage`, and `SettingsPage` into separate async route chunks in [App.tsx](file:///d:/PROJECTS/member%201%20seeemiii/frontend/src/App.tsx).
2. **Chart & GIS Isolation:** Kept `Recharts` strictly isolated inside `OverviewDashboardPage` and `Leaflet` / `React-Leaflet` strictly isolated inside `GISWorkspacePage` so neither library downloads on `/` or `/login`.
3. **CSS Isolation (`leaflet.css`):** Moved `import 'leaflet/dist/leaflet.css'` out of global [main.tsx](file:///d:/PROJECTS/member%201%20seeemiii/frontend/src/main.tsx) directly into [GISWorkspacePage.tsx](file:///d:/PROJECTS/member%201%20seeemiii/frontend/src/pages/GISWorkspacePage.tsx).
4. **Scoped Radix Tooltip Provider:** Moved `<TooltipProvider>` out of root `App.tsx` into [AppShell.tsx](file:///d:/PROJECTS/member%201%20seeemiii/frontend/src/components/layout/AppShell.tsx), keeping tooltip primitives out of `/` and `/login`.
5. **Lightweight Motion Runtime (`LazyMotion`):** Switched root `App.tsx` to `<LazyMotion features={domAnimation}>` alongside `<MotionConfig reducedMotion="user">`.
6. **WebP Asset Compression:** Converted the hero 3D sculpture and all 3 genuine application preview captures from PNG/JPEG into resized WebP assets (`83.0%`–`93.5%` byte reduction) with explicit width/height attributes and `loading="lazy"` on below-the-fold previews.
7. **Google Fonts Weight Pruning:** Trimmed unused weight `600` from display families (`Syne`, `Unbounded`) in [index.html](file:///d:/PROJECTS/member%201%20seeemiii/frontend/index.html) while retaining `display=swap`.

---

## 2. Before vs After Production Bundle Measurements

| Metric | Baseline (`v0.1.0-integrated-mvp`) | Optimized (Phase 2) | Change |
| :--- | :--- | :--- | :--- |
| **Vite Chunk Warning (> 500 kB)** | `1` warning (`1,172.87 kB` JS) | **`0` warnings** | **Eliminated** |
| **Main Entry JS (`index-[hash].js`)** | `1,172.87 kB` (`349.28 kB` gzip) | **`345.96 kB` (`114.10 kB` gzip)** | **−70.5% raw / −67.3% gzip** |
| **Global CSS (`index-[hash].css`)** | `88.60 kB` (`19.38 kB` gzip) | **`80.33 kB` (`14.09 kB` gzip)** | **−9.3% raw / −27.3% gzip** |
| **Leaflet CSS (`GISWorkspacePage.css`)** | Bundled globally | **`15.09 kB` (`6.36 kB` gzip)** | Loaded on `/app/gis` only |
| **Welcome Route (`WelcomePage.js` + `gsap.js`)** | Coupled in main bundle | `82.46 kB` + `69.97 kB` (`55.31 kB` gzip total) | Isolated from `/app/*` |
| **Login Route (`StaffLoginPage.js`)** | Coupled in main bundle | **`12.57 kB` (`4.18 kB` gzip)** | Isolated |
| **Overview Dashboard (`OverviewDashboardPage.js`)** | Coupled in main bundle | **`466.22 kB` (`130.64 kB` gzip)** | Recharts loaded on `/app/overview` only |
| **GIS Workspace (`GISWorkspacePage.js`)** | Coupled in main bundle | **`164.75 kB` (`48.20 kB` gzip)** | Leaflet loaded on `/app/gis` only |
| **Production Build Time** | `2.46 s` | **`1.01 s`** | **−58.9%** |

### WebP Asset Compression Results
- `civic-sculpture-hero.webp`: `531,592 B` → **`34,482 B`** (`−93.5%`)
- `gis-preview.webp`: `1,535,740 B` → **`100,806 B`** (`−93.4%`)
- `overview-preview.webp`: `276,392 B` → **`46,942 B`** (`−83.0%`)
- `properties-preview.webp`: `322,287 B` → **`21,966 B`** (`−93.2%`)

---

## 3. Phase 3 Production Build Breakdown (`v0.3.0-operational-intelligence`)
Latest `npm run build` (`tsc -b && vite build`, **`1.33 s`**) after clean `oxlint` and `usePreferences` / `statusColors` module splitting:
- **Vite Chunk Warnings (> 500 kB):** **`0` warnings**
- **Main Entry JS (`index-BK1FTrVz.js`):** **`348.00 kB`** (`114.89 kB` gzip)
- **Global CSS (`index-7PSYDyhb.css`):** **`84.04 kB`** (`14.68 kB` gzip)
- **Lazy Operational Chunks:**
  - `BarChart-C4cWcTDD.js` (Recharts shared chunk): **`434.25 kB`** (`122.93 kB` gzip)
  - `GISWorkspacePage-Dv4ZVOIJ.js`: **`181.56 kB`** (`52.47 kB` gzip) + `GISWorkspacePage-vh-t_kPv.css`: **`15.09 kB`** (`6.36 kB` gzip)
  - `AppShell-B3jL3qeS.js`: **`84.67 kB`** (`28.96 kB` gzip)
  - `WelcomePage-DVEXNUbU.js`: **`82.46 kB`** (`27.87 kB` gzip) + `gsap-Dm7UF3sG.js`: **`69.97 kB`** (`27.44 kB` gzip)
  - `OverviewDashboardPage-BvgLn-CD.js`: **`35.55 kB`** (`10.57 kB` gzip)
  - `PropertyRecordsPage-HV10dATT.js`: **`17.65 kB`** (`4.43 kB` gzip)
  - `TaxAssessmentStudioPage-RXqWzpc1.js`: **`15.83 kB`** (`3.95 kB` gzip)
  - `AuditCentrePage-Dv1eMdaQ.js`: **`15.82 kB`** (`4.72 kB` gzip)
  - `DataManagementPage-B0vzQJ_U.js`: **`13.46 kB`** (`4.12 kB` gzip)
  - `StaffLoginPage-M5CiEOlO.js`: **`12.58 kB`** (`4.18 kB` gzip)
  - `SettingsPage-C-8jYJuW.js`: **`8.47 kB`** (`2.37 kB` gzip)

---

## 4. Phase 4 Authentication Bundle Optimization (`v0.4.0-secure-platform`)
Adding eager API imports to root `AuthProvider` initially pulled `axios` into the main entry chunk (`348.00 kB` -> `412.66 kB`). Switching `AuthProvider.tsx` to lazy-load `@/services/api` via dynamic `import('@/services/api')` only when an active `civic_atlas_csrf` session hint exists or when `login()` / `logout()` is invoked restored the lean main bundle while keeping full CSRF, session-expiry, and Recharts/Leaflet code splitting intact:
- **Optimized Main Entry JS (`index-DRxTO0i1.js`):** **`351.10 kB`** (`115.83 kB` gzip) — **`−61.56 kB` (`−14.9%`)** vs unoptimized Phase 4 build (`412.66 kB`)
- **Deferred API/HTTP Client Chunks (`axios-CeBWbrF9.js` + `api-MgPfcWuj.js`):** **`58.53 kB` + `3.40 kB`** loaded cleanly on demand
- **Production Build Time:** **`1.57 s`** (`0` chunk warnings)

---

## 5. Measured Production Runtime Metrics (`vite preview` @ `1440 × 900`)
Measured cleanly via headless Google Chrome Playwright PerformanceObserver against Phase 2 production `dist/` served on `http://127.0.0.1:4173/`:
- **Total JS Transferred on `/`:** **`204.78 kB`** (`rechartsLoadedOnWelcome: false`, `leafletLoadedOnWelcome: false`)
- **Total CSS Transferred on `/`:** **`13.98 kB`**
- **Total Image Bytes Transferred on Hero Load:** **`33.97 kB`**
- **First Paint (FP):** **`428 ms`**
- **First Contentful Paint (FCP):** **`580 ms`**
- **Largest Contentful Paint (LCP):** **`1,088 ms`** (Good threshold: `< 2,500 ms`)
- **Cumulative Layout Shift (CLS):** **`0.0039`** (Good threshold: `< 0.1`)
- **Console Errors:** **`0`**

---

## 6. Obsidian & Copper Transformation Build & Load Comparison
Adding the centralized semantic CSS token engine ([themes.ts](frontend/src/lib/themes.ts)), synchronous anti-FOUC init ([main.tsx](frontend/src/main.tsx)), 6 theme presets, WCAG AA contrast analyzer, and custom WebP hero sculpture (`37.85 kB`) while keeping `ThemeStudio` lazy-loaded strictly inside `SettingsPage`:
- **Main Entry JS (`index-C4fdiHzp.js`):** **`362.23 kB`** (`119.63 kB` gzip) vs `351.22 kB` baseline (`+11.01 kB` raw / `+3.77 kB` gzip)
- **Settings + Theme Studio Lazy Chunk (`SettingsPage-B8cMlUfG.js`):** **`31.91 kB`** (`8.50 kB` gzip)
- **Recharts (`BarChart-DHonjxJX.js` = `434.25 kB`) & Leaflet (`GISWorkspacePage-BPvqJ6RL.js` = `182.32 kB`):** Strictly lazy-loaded on route navigation (`0` Vite chunk warnings)
- **Global CSS (`index-DAXvnp_O.css`):** **`90.61 kB`** (`15.78 kB` gzip)
- **Production Build Time:** **`1.28 s`** (`3521` modules transformed)
- **Single-Origin Production FastAPI `/` Navigation Timing (`1440×900` Chromium):** `domContentLoadedMs = 930 ms`, `loadEventMs = 935 ms`, `FCP = 1,232 ms`, `0` CSP/console/page errors.
