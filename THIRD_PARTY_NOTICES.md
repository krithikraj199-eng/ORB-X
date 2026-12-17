# ORB-X — Third-Party Software, Asset & Map Notices

**Product:** ORB-X (*Optimized Revenue & Building Exploration*)  
**Repository:** `https://github.com/krithikraj199-eng/ORB-X`

ORB-X redistributes or bundles open-source libraries, web fonts, and basemap integrations strictly in accordance with their upstream licenses.

---

## 1. Frontend Dependencies (`frontend/package.json`)

| Package | Version | License | Conditions / Redistribution Notes |
| :--- | :--- | :--- | :--- |
| `react`, `react-dom`, `react-router-dom` | `19.3.1`, `7.18.7` | `MIT` | Retain copyright & permission notice |
| `vite`, `tailwindcss`, `@tailwindcss/vite`, `tw-animate-css` | `8.4.1`, `4.3.5`, `1.4.0` | `MIT` | Retain copyright & permission notice |
| `radix-ui`, `shadcn`, `recharts`, `motion`, `axios`, `cn`, `@types/leaflet` | `1.8.2`..`3.11.3` | `MIT` | Retain copyright & permission notice |
| `lucide-react` | `1.88.0` | `ISC` | Retain ISC permission notice |
| `class-variance-authority` | `0.7.1` | `Apache-2.0` | Retain Apache-2.0 notice |
| `leaflet` | `1.9.4` | `BSD-2-Clause` | Retain BSD-2-Clause copyright & disclaimer |
| `react-leaflet` | `5.0.0` | **`Hippocratic-2.1`** | Ethical open-source license (`firstdonoharm.dev`); prohibits use violating human rights / harmful surveillance |
| `gsap` | `3.15.1` | **GSAP Standard "No Charge" License** | Free for non-commercial, academic, and standard websites/apps (`https://gsap.com/standard-license/`). No paid Club GSAP plugins are used; resale of commercial end-products charging multiple paying users requires reviewing GSAP's commercial Club license |
| `@fontsource-variable/geist` | `5.3.0` | `SIL OFL 1.1` | Open Font License; no standalone font resale |

---

## 2. Backend Dependencies (`backend/requirements.txt`)

| Package | Version | License |
| :--- | :--- | :--- |
| `fastapi` | `0.165.2` | `MIT` |
| `uvicorn` | `0.55.0` | `BSD-3-Clause` |
| `python-multipart` | `0.0.34` | `Apache-2.0` |
| `argon2-cffi` | `25.1.0` | `MIT` |
| `sqlalchemy` | `2.1.10` | `MIT` |
| `pydantic` | `2.14.4` | `MIT` |
| `pandas`, `geopandas`, `shapely`, `httpx` | `3.1.2`, `1.2.1`, `2.2.0`, `0.29.0` | `BSD-3-Clause` |
| `numpy` | `2.5.5` | `BSD-3-Clause AND 0BSD AND MIT AND Zlib AND CC0-1.0` |
| `pyproj`, `pytest` | `3.8.0`, `9.2.0` | `MIT` |

---

## 3. Typography, Basemaps & Brand Visuals

- **Web Fonts (`Unbounded`, `Syne`, `Plus Jakarta Sans`, `Space Mono`):** Served from Google Fonts under the **SIL Open Font License 1.1 (OFL-1.1)**.
- **OpenStreetMap Street Tiles:** Attribution (`© OpenStreetMap contributors`) is rendered inside React Leaflet map controls (`GISWorkspacePage.tsx`) and Welcome Footer (`WelcomePage.tsx`) per **Open Database License (ODbL 1.0)** attribution rules. Light Gray Canvas reference layer uses Esri/ArcGIS attribution inside Leaflet.
- **Custom Vector Logos & Isometric Sculptures:** Original ORB-X orbital building emblem variants (`frontend/src/assets/brand/`, `OrbXLogo.tsx`), vector schematics (`HeroIsometricCity.tsx`, `LoginIsometricSculpture.tsx`, `SpatialAuditPreviewCard.tsx`), and architectural renders (`civic-sculpture-obsidian.webp`, `civic-sculpture-hero.webp`) are project artwork created for ORB-X demonstration and non-evidentiary editorial storytelling.
