# ORB-X — Live Production Quality Assurance Report

**Official Website:** <https://orb-x.onrender.com>  
**GitHub Repository:** <https://github.com/krithikraj199-eng/ORB-X>  
**Deployed Commit (`main`):** `0bedc37dba7ecc58b4ad4c623c5a30f09b6c939b` (`0bedc37`)  
**Hotfix Branch (Unpushed Awaiting Approval):** `hotfix/production-qa`  
**Hosting Architecture:** Unified Single-Origin **Render Free** (`Docker`, Singapore, `512 MB` RAM, `0.1 CPU`, **\$0/₹0**) + **Neon Free PostgreSQL 18** (`AWS Singapore`, `br-late-wildflower-biapq5db` / `production`, pooled `-pooler` TLS `sslmode=require&channel_binding=require`, **\$0/₹0**)  
**Engine & Dataset Disclosure:** Live `member2-v2.0` (`2026.2-tn-demo-v2`) running `500` synthetic academic demonstration parcels across `20` synthetic wards (`assessment_year=2026`). Zero destructive production mutations were performed during QA.

---

## 1. Screen-by-Screen Live Production QA Matrix

All 9 screens were inspected live over HTTPS on <https://orb-x.onrender.com> in Chrome across desktop (`1440×900`), tablet (`768×1024`), and mobile (`390×844`) viewports with `0` app runtime console errors, `0` page errors (`error` / `unhandledrejection`), and `0 px` horizontal overflow (`scrollWidth <= innerWidth`).

| # | Screen & Route | Tested Role(s) | Live Checks & Observed Evidence | Status |
|---|---|---|---|---|
| 1 | Welcome Page (`/`) | Unauthenticated | Obsidian `#18181B` + Copper `#B87333` UI, `2/2` WebP images loaded (`1040×780`, `1080×675`), live `/api/health` (`500` parcels / `20` wards / Engine v2.0), GSAP reveals, `1440×900` / `768×1024` / `390×844` responsive, unauth `/app/overview` redirect → `/login?next=%2Fapp%2Foverview` | **Passed** |
| 2 | Staff Login (`/login`) | Unauthenticated | Split-screen isometric illustration (`420×367.5`), responsive `1440` / `768` / `390`, interactive private logins verified for both `orbx_admin` and `orbx_viewer` (`200 OK`) | **Passed** |
| 3 | Overview Dashboard (`/app/overview`) | `orbx_admin`, `orbx_viewer` | Live `/api/dashboard/summary` (`200`), `6` Recharts cards rendered, exact V2 totals verified, desktop & mobile responsive | **Passed** |
| 4 | GIS Intelligence Workspace (`/app/gis`) | `orbx_admin`, `orbx_viewer` | `500` GIS markers loaded, `54/54` OpenStreetMap tiles (`200 OK`, `0` CSP errors), `Heatmap` layer toggle (`Layers (2)` → `Layers (3)`), Ward `20` filter (`20 PLOTTED`), `P0004` inspector (`₹4,267.20` vs `₹6,096.00`, `+30.00%`), mobile responsive | **Passed** |
| 5 | Property Records (`/app/properties`) | `orbx_admin`, `orbx_viewer` | Pagination (`Page 1` → `Page 2 of 42`), `Commercial` filter (`118` rows), sorting (`TAX GAP`), search `P0004` (`2,540 sqft × ₹2.00 × 1.20× × 0.0% = ₹6,096.00`), full CSV export (`200 OK`, `501` lines) | **Passed** |
| 6 | Tax Assessment Studio (`/app/assessments`) | `orbx_admin`, `orbx_viewer` | Run ID `run-d3ef1a28a72a`, methodology `2026.2-tn-demo-v2`, `TAX_CONFIG` verified (`±5%`, `0.5%/25.0%`), `Run Assessment` NOT clicked on prod (non-destructive); disabled **`Read-Only Role`** control verified for `orbx_viewer` | **Passed** |
| 7 | Audit Intelligence Centre (`/app/audit`) | `orbx_admin`, `orbx_viewer` | Summary counts (`90` Under-assessed / `50` Over-assessed / `19` Missing data / `341` Matched), filtering, pagination (`Page 2 of 9`), `P0004` modal inspected and cancelled cleanly (`0` DB writes), filtered CSV export (`91` lines, `200`), `Inspect` read-only modal verified for `orbx_viewer` | **Passed** |
| 8 | Data Management (`/app/data`) | `orbx_admin`, `orbx_viewer` | `orbx_admin`: `raw_properties.csv` (`500/500`, `19` Missing, `0` Invalid GIS), schema panel, `Refresh History` (`200`). `orbx_viewer`: hidden from sidebar; direct `/app/data` shows **`HTTP 403 · ROLE RESTRICTED`** UI guard | **Passed** |
| 9 | Settings & Theme Studio (`/app/settings`) | `orbx_admin`, `orbx_viewer` | Engine `v2.0` metadata verified; all **6 presets** (`Obsidian & Copper`, `Electric Violet`, `Midnight Emerald`, `Urban Blue`, `Forest & Ivory`, `Midnight Cyan`) + **Light / Dark / System** tested; Dark persistence & `HttpOnly` session verified across browser reload | **Passed** |

---

## 2. Live Security, Auth & RBAC Verification

| Control | Check Performed on `https://orb-x.onrender.com` | Observed Result | Status |
|---|---|---|---|
| **TLS & Security Headers** | `GET /` & `GET /api/health` HTTPS response headers | `Strict-Transport-Security` (`max-age=31536000; includeSubDomains`), `CSP`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` present | **Passed** |
| **Unauthenticated Protection** | Direct unauth `GET/POST/PATCH` to `/api/dashboard/summary`, `/api/gis/properties`, `/api/properties`, `/api/assessment/run`, `/api/audit/1/verification`, `/api/data/history`, `/api/admin/users`, `/api/admin/activity-logs` | All returned **`HTTP 401`** (`AUTHENTICATION_REQUIRED`) | **Passed** |
| **Cookie Privacy (`HttpOnly`)** | `document.cookie` check in authenticated Chrome sessions | `civic_atlas_session` hidden from JS (`HttpOnly; Secure; SameSite=Lax`); only `civic_atlas_csrf` visible | **Passed** |
| **CSRF Protection** | `PATCH /api/audit/1/verification` as `orbx_admin` omitting `X-CSRF-Token` | Rejected with **`HTTP 403`** (`CSRF_VALIDATION_FAILED`), logged as `security.csrf_rejected` | **Passed** |
| **Cross-Site Login & CORS** | `POST /api/auth/login` with `Origin: https://evil.example.com` or `Sec-Fetch-Site: cross-site`; `OPTIONS /api/properties` with untrusted `Origin` | **`HTTP 403`** (`CROSS_SITE_LOGIN_BLOCKED`) and **`HTTP 400`** (`Disallowed CORS origin`), `access-control-allow-origin: None` | **Passed** |
| **Server-Side RBAC (`orbx_viewer`)** | With valid `X-CSRF-Token`: `GET /api/admin/users`, `POST /api/assessment/run`, `PATCH /api/audit/1/verification` vs. read endpoints (`/api/dashboard/summary`, `/api/gis/properties`, `/api/properties/P0004`, `/api/audit/export`, `/api/data/history`) | Privileged endpoints rejected with **`HTTP 403`** (`FORBIDDEN_ROLE`); authorized read/export & documented `GET /api/data/history` audit-trail provenance returned **`200 OK`** per [ROLE_PERMISSION_MATRIX.md](ROLE_PERMISSION_MATRIX.md) | **Passed** |
| **Logout Invalidation** | `Sign Out` (`POST /api/auth/logout` → `200`) then revisit `/app/overview` | Redirected to `/login?next=%2Fapp%2Foverview` for both `orbx_admin` and `orbx_viewer` | **Passed** |
| **Controlled Concurrency** | `4` simultaneous authenticated API fetches (`Promise.all`) against Render + Neon `-pooler` | All `4/4` returned **`HTTP 200 OK`** | **Passed** |
| **XFF Spoofing & Rate Limit** | Not hammered on live `production` to avoid writing `login_attempts` / locking live IPs | Verified earlier on `pytest` + Neon `test-verify` `[6/7]` (`429 RATE_LIMIT_EXCEEDED`) | **Not Run Live on Prod (Tested in Isolation)** |
| **Neon DB Password Rotation** | Owner rotated Neon `production` database password & updated Render pooled connection string, verified live post-restart via `/api/health`, `orbx_admin`, and `orbx_viewer` (`0` DB errors) | Confirmed completed; pooled TLS queries succeed cleanly | **Passed** |
| **Post-Restart Auth & Parity** | Post-restart checks on `/`, `/api/health`, `orbx_admin` (`80/80` `200`/`304`), `orbx_viewer` (`200` reads / `403` mutations), all `500` parcels, `20` wards & V2 totals | Passed cleanly with `0` DB or console errors | **Passed** |
| **Cross-Restart Session Survival** | Checked `GET /api/auth/me` immediately after Render restart | Returned `401` because the previous session signed out prior to restart; no pre-restart session cookie existed | **Unverified** |

---

## 3. Member 2 V2 Live Production Data Verification

Verified directly from live `/api/dashboard/summary` and UI KPIs on `https://orb-x.onrender.com`:

- **Total Properties / Wards / GIS:** `500` parcels across `20` wards (`500` valid GIS coordinates, `0` excluded)
- **Audit Classifications:** `Matched: 341`, `Under-assessed: 90`, `Over-assessed: 50`, `Missing data: 19`, `Valid comparisons: 481`
- **Audit Priorities:** `High: 140`, `Needs Verification: 19`, `None: 341`
- **Financial Totals:**
  - Recorded Tax: **Rs. 2,626,278.41**
  - Estimated Tax (all valid): **Rs. 2,798,365.77**
  - Comparable Estimated Tax: **Rs. 2,700,943.53**
  - Missing-Recorded Estimated Tax: **Rs. 97,422.24**
  - Net Comparable Tax Difference: **Rs. 74,665.12**
  - Potential Additional Tax (`Under-assessed`): **Rs. 159,560.45**

---

## 4. Confirmed Findings, Fixes & Pending Operational Checks

### Confirmed Application Defect Fixed on `hotfix/production-qa`
- **Issue (`HEAD /` and `HEAD /api/health` → `HTTP 405 Method Not Allowed`):** Observed live on `https://orb-x.onrender.com`. FastAPI's `@app.get("/{full_path:path}")` ([main.py](backend/app/main.py)) and `@router.get("/health")` ([health.py](backend/app/api/health.py)) did not accept HTTP `HEAD` probes used by external monitors and uptime checks.
- **Correction (Local `hotfix/production-qa`, Unpushed Awaiting Approval):** Updated both routes to `@app.api_route(..., methods=["GET", "HEAD"])` and added regression tests in [test_foundation.py](backend/tests/test_foundation.py) and [test_release_production_config.py](backend/tests/test_release_production_config.py).
- **Local Verification Status After Fix:** `29/29` Member 2 tests passing, `35/35` backend tests passing, `vite build` `1.49 s` (`0` errors, `0` chunk warnings), `oxlint` `0` errors. Live production still runs `0bedc37` until PR/merge/redeploy approval.

### Investigated Non-Defect Logs
- **`GET /` / `400` in earlier Render logs:** Live `GET /` and `GET /app/gis` return `200 OK`; `HTTP 400 Bad Request` (`Disallowed CORS origin` or malformed HTTP header) occurs only when Starlette/Uvicorn rejects untrusted CORS preflights or malformed scanner probes.
- **DevTools Best-Practice Notice on `/`:** Chromium reported 1 advisory notice (`Lazy-loaded images should have explicit dimensions`), while both WebP hero/preview images loaded `2/2` (`1040×780`, `1080×675`) cleanly with `0` layout shifts.

### Render Free Service Metrics (Owner-Observed Dashboard Readings)
The following metrics are approximate values observed by the project owner directly from the **Render Service Metrics** dashboard under normal QA operations (not stress-test measurements):

- **Allocated RAM:** `512 MB`
- **Peak Observed RAM:** `~138 MB` (`~27%` memory utilization; `~374 MB` available headroom)
- **Allocated CPU:** `0.1 CPU`
- **Peak Observed CPU:** `~0.078 CPU` (`~0.002–0.02 CPU` typical)
- **Peak Plotted Outbound Bandwidth:** `~1.75 MB`

### Post-Restart & Free-Tier Operational Summary
- **Neon `production` Password Rotation:** Completed by project owner and updated in Render's private `CIVIC_ATLAS_DATABASE_URL` pooled configuration; verified live with `0` DB connection errors after Render service replacement.
- **Post-Restart Verification Results:** Public `/` and `/api/health` (`200 OK`, `database_connected: true`, `500` properties, `20` wards, `500` valid GIS markers), `orbx_admin` authentication (`200`), all Member 2 V2 financial totals (`Rs. 2,626,278.41` recorded / `Rs. 2,798,365.77` estimated / `Rs. 2,700,943.53` comparable / `+Rs. 74,665.12` net diff / `Rs. 159,560.45` potential additional tax), `orbx_viewer` authentication (`200` reads, `403 FORBIDDEN_ROLE` on `/api/admin/users`, `/api/assessment/run`, `/api/audit/1/verification`), and logout (`200`) all passed cleanly.
- **Cross-Restart Session Cookie Survival:** **Unverified** on live Render (no authenticated session cookie was active prior to the Render restart because the preceding `orbx_viewer` QA session had signed out before the restart; session reload persistence within an active session and simulated restart persistence on SQLite/Neon test branches passed).
- **Render Free Operational Constraints:** Service spins down after `15` minutes idle (`~30–60 s` cold wakeup); Neon Free scales compute to zero after `5` minutes idle (`1 GB` storage limit, AWS Singapore).

---

## 5. Final Release Readiness Verdict

**Ready for Approval (`hotfix/production-qa` Merge → `v1.0.0`):**
All live production QA, post-restart & rotated-Neon checks, RBAC enforcement, Render Free telemetry (`~138 MB` peak RAM < `512 MB`), Member 2 V2 parity, and persistent launch configurations passed cleanly. Only one non-functional local hotfix awaits approval before tagging `v1.0.0`:
1. Approve pushing/merging `hotfix/production-qa` (`HEAD /` & `HEAD /api/health` `405` → `200` fix, launch rules, `ORB-X.url`, and QA docs) onto `main` so Render redeploys it cleanly.
2. *(Optional note: Pre-restart active cookie survival across a Render restart remains recorded as Unverified because no active session existed before the restart.)*
