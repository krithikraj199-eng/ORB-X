# CIVIC ATLAS — Final Release & Deployment Readiness Report (Phase 7)

**Date:** 2026-12-16  
**Branch:** `member1-app`  
**Prior Stable Baseline:** `v0.6.0-final-integrated` (`e30f97880c77a16ac775aa993ab1ae89d6baae93`)  
**Recommended Release Version:** `v1.0.0-rc.1` (promote to `v1.0.0` once pushed to `main` and HTTPS environment secrets/domain are configured)

---

## 1. Repository & Git History Release Audit
- **Preserved Git Tags (`6` total):** `v0.1.0-integrated-mvp`, `v0.2.0-creative-frontend`, `v0.3.0-operational-intelligence`, `v0.4.0-secure-platform`, `v0.5.0-qa-verified`, `v0.6.0-final-integrated`.
- **Full History Object Scan (`git rev-list --objects --all`):** **`0`** `.db`, `.zip`, `.env`, `.venv`, `node_modules`, or `CIVIC_ATLAS_MEMBER2_FINAL_V2 (1)` objects anywhere in repository history.
- **Hardcoded Path & Secret Scan (`backend/app/`, `frontend/src/`):** **`0`** absolute Windows paths (`C:\`, `D:\`), **`0`** hardcoded `localhost:8000` endpoints, and **`0`** production credentials/tokens (`test_*` files contain ephemeral test passwords only).
- **License Verification:** All backend Python dependencies (`MIT`, `BSD-3-Clause`, `Apache-2.0`, `0BSD`/`CC0-1.0`) and fonts (`SIL OFL 1.1`) are permissive; frontend uses `MIT`/`BSD-2-Clause`/`ISC`/`Apache-2.0` packages plus `react-leaflet@5.0.0` (`Hippocratic-2.1`) and `gsap@3.15.1` (`Standard 'no charge' license` — no Club plugins used).

---

## 2. Clean-Directory Fresh Installation Verification
Executed cleanly on `%USERPROFILE%\AppData\Local\Temp\civic_atlas_fresh_release_test` copied strictly from repository source files (`186` files — zero `.db`, `.env`, `.venv`, `node_modules`, or untracked extracted V2 directory):
- `python -m venv .venv` + `pip install -r backend/requirements.txt`: **PASS**
- `npm ci` + `npm run build`: **PASS**
- `python -m app.cli create-admin ... --password-env`: **PASS** (SQLite DB initialized outside code directory)
- Single-origin production startup (`CIVIC_ATLAS_ENV=production`, `CIVIC_ATLAS_SERVE_FRONTEND=true`, `uvicorn app.main:app --workers 1`): **PASS** (`GET /api/health` -> `500` properties auto-seeded from tracked `member2_integration/final_reference/raw_properties.csv`, `member2-v2.0`, `2026.2-tn-demo-v2`)
- Security headers & SPA fallback verified (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Content-Security-Policy` including OpenStreetMap + ArcGIS basemap tiles, React Router routes returning `index.html`, unknown `/api/*` returning `404` JSON): **PASS**
- Playwright headless Chrome across all 9 routes on single origin (`http://127.0.0.1:8011`): **`0` page errors, `0` console/CSP errors, `0` unexpected HTTP errors**
- Server restart persistence check: stopped Uvicorn, booted fresh Uvicorn on the same persistent SQLite DB, signed in as `fresh_admin`, and confirmed `P0307` retained `"Verified"` + `"Persisted across fresh install restart check"`: **PASS** (`Duration: 3m 56s`).

---

## 3. Recommended Deployment Architecture & Cost Assumptions
- **Recommended Architecture:** **Single-Service Single-Origin Hosting** — FastAPI (`uvicorn --workers 1 --proxy-headers`) serving both `frontend/dist/` (`CIVIC_ATLAS_SERVE_FRONTEND=true`) and `/api/*` behind TLS termination (or packaged via [Dockerfile](Dockerfile) + [compose.yaml](compose.yaml)).
- **Why Best for Academic MVP:** Keeps `HttpOnly` + `SameSite=Lax` session cookies and CSRF tokens strictly first-party, eliminates cross-origin cookie rejection and CORS preflight complexity, and requires only one compute instance + one persistent disk.
- **Containerization Note:** Docker CLI (`docker`) is not installed on this Windows machine (`NO_DOCKER`), so `Dockerfile`, `.dockerignore`, and `compose.yaml` were authored and statically reviewed against verified base images/commands without running a local `docker build`; all runtime behavior of the single-origin architecture was verified natively via Python + Node + Playwright.
- **Storage & Cost Assumptions (Estimates):**
  - App + built SPA bundle + V2 SQLite roll uses `< 5 MB` (plus container OS/wheels ~`600–900 MB` if Dockerized); a **`1 GB` persistent volume** is ample.
  - College demo / localhost: **`$0/mo`**. Public PaaS with persistent volume (`1 GB`) behind TLS (Fly.io / Railway / Render Starter + Disk): estimated **`~$5–$10/mo`** (ephemeral free container tiers reset SQLite on redeploy/sleep and must not be used for live persistent edits).

---

## 4. Final Verification Matrix (2026-12-16)

| Check | Result | Timing / Scope |
| :--- | :---: | :--- |
| `pytest -v` (`backend/tests`) | **`30 passed, 0 failed`** | `23.12 s` (`1` Starlette `httpx2` warning) |
| Member 2 V2 unit tests (`unittest`) | **`29 passed, 0 failed`** | `0.219 s` (`final_reference` `7/7` also passed) |
| `tsc -b && vite build` | **`0` errors, `0` chunk warnings** | `1.37 s` (`index-BP2lnazP.js` = `362.23 kB` / `119.64 kB` gzip) |
| `oxlint` (`npm run lint`) | **`0` errors** (`2` shadcn warnings) | `42` files in `120 ms` |
| `pip-audit --local` | **`0` vulnerabilities** | Active `.venv` packages |
| `npm audit --json` | **`0` vulnerabilities** | `393` prod, `42` dev, `86` optional |
| Fresh Clean-Directory Install & Restart | **PASS (`0` errors)** | `3m 56s` (`fresh_install_verify.py`) |
| Active V2 Server (`127.0.0.1:8000`) | **HEALTHY (`500` parcels)** | `member2-v2.0` / `2026.2-tn-demo-v2` |

---

## 5. Outstanding Blockers & Manual Steps Before Public Go-Live
1. Provision HTTPS/TLS and set `CIVIC_ATLAS_COOKIE_SECURE=true` + exact `CIVIC_ATLAS_CORS_ORIGINS=https://<your-domain>`.
2. Mount persistent volume at `/data` (`CIVIC_ATLAS_DATABASE_URL=sqlite:////data/civic_atlas.db`) — never use ephemeral container storage or multi-worker Uvicorn with SQLite (switch to PostgreSQL before `--workers > 1`).
3. Verify `docker build` / `docker compose up --build` in an environment with Docker Engine installed before pushing images to a registry.
4. *(Visual Approval Gate)* All 11 Obsidian & Copper `docs/screenshots/*.png`, 3 Welcome WebP previews, and 2 high-resolution visual review contact sheets are generated and awaiting user approval before committing theme polish changes and tagging `v1.0.0-rc.1` / `v1.0.0`.
5. *(Academic/Governance Note)* Dataset and `TAX_CONFIG` rates remain synthetic demonstration inputs without official parcel polygons; local `activity_logs` are not cryptographically signed.

---

## 6. Next Steps (Awaiting User Approval — Not Executed)
1. **Commit Phase 7 release deliverables on `member1-app`** (after inspecting `git status` & `git diff --cached --name-only`).
2. **Tag & Push to GitHub:**
   ```bash
   git push -u origin member1-app
   git push origin --tags
   # Optionally after PR/review merge to main:
   git tag -a v1.0.0-rc.1 -m "CIVIC ATLAS Release Candidate 1"
   git push origin v1.0.0-rc.1
   ```
3. **Deploy to Target Host:** Configure production environment variables ([DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md)), boot container or single-origin Uvicorn behind HTTPS, and run `python -m app.cli create-admin`.
