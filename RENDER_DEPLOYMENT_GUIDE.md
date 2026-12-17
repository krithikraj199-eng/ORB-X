# ORB-X — Free Cloud Deployment Guide (Render Free + Neon Free PostgreSQL)

> **Budget:** Strictly **₹0 / \$0**  
> **Architecture:** One unified Docker Web Service on **Render Free** (serving React SPA + FastAPI API from one HTTPS origin) connected over TLS (`sslmode=require`) to **Neon Free PostgreSQL 18** (`AWS Singapore`).  
> **Target Release Candidate:** `v1.0.0-rc.1` (`deployment/render-free` branch → ready for PR into `main`)  
> **Academic & Synthetic Data Notice:** The database initializes with **500 synthetic properties** across **20 synthetic wards** computed by Member 2's live `member2-v2.0` (`2026.2-tn-demo-v2`) engine. Local SQLite development passwords and sessions are never copied to Neon.

---

## 1. Exact Render Web Service Form Configuration

Enter these values directly in your open **Render → New Web Service** form:

| Render Form Field | Exact Value to Enter |
|---|---|
| **Source Code / Repository** | `https://github.com/krithikraj199-eng/ORB-X` |
| **Branch** | `deployment/render-free` *(until merged; switch/redeploy to `main` after merge)* |
| **Service Name** | `orb-x` *(or any available unique name; your URL becomes `https://<service-name>.onrender.com`)* |
| **Region** | **Singapore** *(matches Neon AWS Singapore for minimal latency)* |
| **Language / Runtime** | **Docker** |
| **Root Directory** | *(leave blank / repo root)* |
| **Dockerfile Path** | `Dockerfile` |
| **Docker Build Context Directory** | `.` *(dot — repository root)* |
| **Instance Type** | **Free** (`512 MB` RAM, `0.1 CPU`, `\$0/month`, spins down after `15` min idle) |
| **Health Check Path** | `/api/health` |
| **Auto-Deploy** | **On Commit** *(or `After Checks Pass` if preferred)* |

### Environment Variables Table (Enter in Render → Environment Variables)

> **Never commit `CIVIC_ATLAS_DATABASE_URL` or any password into Git.** Mark secret values appropriately in Render.

| Key | Value | Secret? | Notes |
|---|---|---|---|
| `CIVIC_ATLAS_ENV` | `production` | No | Enables production HSTS + strict CORS/cookie flags |
| `CIVIC_ATLAS_SERVE_FRONTEND` | `true` | No | Serves built React SPA + `/assets` + `/api` from one origin |
| `CIVIC_ATLAS_COOKIE_SECURE` | `true` | No | Requires HTTPS cookies |
| `CIVIC_ATLAS_COOKIE_SAMESITE` | `lax` | No | Works cleanly with same-origin HTTPS requests |
| `CIVIC_ATLAS_ENGINE_VERSION` | `member2-v2.0` | No | Activates Member 2's V2 pipeline |
| `CIVIC_ATLAS_FRONTEND_DIST_DIR` | `/app/frontend/dist` | No | Path inside `Dockerfile` runtime stage |
| `CIVIC_ATLAS_SESSION_TTL_MINUTES` | `480` | No | 8-hour staff session lifetime |
| `CIVIC_ATLAS_LOGIN_MAX_ATTEMPTS` | `5` | No | Failed-login throttling threshold |
| `CIVIC_ATLAS_LOGIN_WINDOW_SECONDS` | `300` | No | 5-minute throttling window |
| `CIVIC_ATLAS_MAX_UPLOAD_BYTES` | `10485760` | No | 10 MB CSV upload cap |
| `FORWARDED_ALLOW_IPS` | `10.0.0.0/8,100.64.0.0/10,172.16.0.0/12,127.0.0.1` | No | Trusts only Render internal reverse-proxy CIDRs & loopback |
| `CIVIC_ATLAS_CORS_ORIGINS` | `https://orb-x.onrender.com` *(match your actual Render URL, no trailing `/`)* | No | Must match browser `Origin` header |
| `CIVIC_ATLAS_DATABASE_URL` | **Your Neon Pooled Connection String** (`-pooler...ap-southeast-1.aws.neon.tech/neondb?sslmode=require`) | **YES (Private)** | Copy from Neon → **Connect** → toggle **Connection pooling ON** |

*(Do **not** manually set `PORT` unless overriding; Render automatically injects `PORT=10000`, which [Dockerfile](Dockerfile) reads via `--port "${PORT:-8000}"`.)*

---

## 2. Database Schema & Safe Idempotent Neon Initialization

ORB-X uses its existing 9 SQLAlchemy tables ([auth.py](backend/app/models/auth.py) and [property.py](backend/app/models/property.py)):
1. `staff_users`, `user_sessions`, `login_attempts`, `activity_logs`
2. `dataset_import_history`, `assessment_runs`, `properties`, `assessment_results`, `audit_findings`

**Important:** Render Free web services **do not include dashboard shell/SSH access**. Complete Step 2.0 (isolated test branch verification), Step 2.1 (one-time production schema initialization), and Section 3 (account provisioning) from your local Windows PowerShell:

### Step 2.0 — Optional Isolated Neon Test Branch Verification (Zero Risk to `production`)
In Neon Console → Project `holy-rain-15640204` → **Branches → Create branch** (choose parent `production` / `br-late-wildflower-biapq5db`, name e.g. `test-verify`, strictly ₹0 within Neon Free's branch allowance):

```powershell
# Ensure dependencies (including psycopg[binary]) are installed in .venv
& ".\.venv\Scripts\python.exe" -m pip install -r backend\requirements.txt

# Enter your temporary TEST branch URLs privately (never printed or saved to disk)
$env:ORBX_TEST_DIRECT_URL = [System.Net.NetworkCredential]::new('', (Read-Host -Prompt "Paste Neon TEST branch DIRECT URL" -AsSecureString)).Password
$env:ORBX_TEST_POOLED_URL = [System.Net.NetworkCredential]::new('', (Read-Host -Prompt "Paste Neon TEST branch POOLED URL" -AsSecureString)).Password

Push-Location backend
& "..\.venv\Scripts\python.exe" -m app.verify_live_postgres
Pop-Location
Remove-Item Env:ORBX_TEST_DIRECT_URL
Remove-Item Env:ORBX_TEST_POOLED_URL
```

Once `[7/7]` passes, delete the temporary `test-verify` branch in Neon Console.

### Step 2.1 — Initialize Schema & Seed 500 Synthetic Properties on `production` (Wait for Approval Before Running)
Open Windows PowerShell inside `d:\PROJECTS\member 1 seeemiii`:

```powershell
# Paste your Neon production DIRECT connection URL (with pooling OFF in Neon Connect dialog) when prompted:
$env:CIVIC_ATLAS_DATABASE_URL = [System.Net.NetworkCredential]::new('', (Read-Host -Prompt "Paste Neon DIRECT PostgreSQL URL" -AsSecureString)).Password

Push-Location backend
& "..\.venv\Scripts\python.exe" -m app.postgres_init
& "..\.venv\Scripts\python.exe" -m app.postgres_init --verify-only
Pop-Location
Remove-Item Env:CIVIC_ATLAS_DATABASE_URL
```

Expected output confirms:
- `dialect: postgresql`, `tls_active: True`
- `properties_after: 500`, `total_wards: 20`
- `matched: 341`, `under_assessed: 90`, `over_assessed: 50`, `missing_data: 19`, `valid_comparisons: 481`
- `high_priority: 140`, `needs_verification: 19`
- `recorded_tax_sum: 2626278.41`, `estimated_tax_sum: 2798365.77`, `comparable_estimated_tax_sum: 2700943.53`, `net_tax_difference: 74665.12`, `potential_additional_tax: 159560.45`

`app.postgres_init` acquires a PostgreSQL transaction advisory lock (`pg_advisory_xact_lock(48291042)`) and only inserts rows if `properties` is empty — it will **never** duplicate records or overwrite an existing populated database.

---

## 3. Provision Administrator & Viewer Accounts (Works Without Render Shell)

Run from your local PowerShell against Neon (interactive password prompt — never stored in Git, shell history, or Render environment variables):

```powershell
$env:CIVIC_ATLAS_DATABASE_URL = [System.Net.NetworkCredential]::new('', (Read-Host -Prompt "Paste Neon DIRECT PostgreSQL URL" -AsSecureString)).Password

Push-Location backend

# 1. Administrator account (passwords prompted silently; minimum 10 characters)
& "..\.venv\Scripts\python.exe" -m app.cli create-admin `
  --username orbx_admin `
  --email admin@orbx-municipality.local `
  --full-name "ORB-X Administrator" `
  --if-missing

# 2. Restricted Auditor / Viewer account (read-only role for live demonstration)
& "..\.venv\Scripts\python.exe" -m app.cli create-staff `
  --username orbx_viewer `
  --email viewer@orbx-municipality.local `
  --full-name "ORB-X Audit Viewer" `
  --role "Auditor / Viewer" `
  --if-missing

Pop-Location
Remove-Item Env:CIVIC_ATLAS_DATABASE_URL
```

---

## 4. Memory Compatibility Analysis (Render `512 MB` Limit)

Actual memory was measured locally on Windows Python `3.14.2` across the complete request lifecycle ([backend/requirements-prod.txt](backend/requirements-prod.txt)):
- **Observed Memory (Windows Process Working Set & Private Commit after Optimization):**
  - Startup + 500-row batched seed: **`138.4 MB` RSS** (`113.0 MB` Private)
  - Steady-state Dashboard / GIS / Tax Assessment / 500-row CSV Validation: **`138.7 – 143.3 MB` RSS** (`113.1 – 117.5 MB` Private)
  - Peak RSS during `Argon2id` (`64 MiB` buffer) login verification: **`202.6 MB` Peak RSS** (immediately settles back to **`138.7 MB` RSS**)
  - *Impact of BLAS thread cap (`OMP_NUM_THREADS=1`, `OPENBLAS_NUM_THREADS=1`, `MKL_NUM_THREADS=1`): reduced committed Private memory from `471.2 MB` down to **`117.5 MB`** (~75% reduction).*
- **Optimizations Applied for Linux `512 MB` Cgroups:**
  - Switched `Dockerfile` to [backend/requirements-prod.txt](backend/requirements-prod.txt), removing unused `geopandas`, `shapely`, `pyproj` (`pyogrio` GDAL/PROJ) and test-only `pytest`/`httpx`.
  - Pinned `OMP_NUM_THREADS=1`, `OPENBLAS_NUM_THREADS=1`, `MKL_NUM_THREADS=1` in [Dockerfile](Dockerfile) to prevent NumPy/OpenBLAS multi-thread virtual memory arenas.
  - Added `_ARGON2_SEMAPHORE = threading.BoundedSemaphore(2)` in [security.py](backend/app/core/security.py) to bound concurrent `64 MiB` Argon2id allocations cleanly below `512 MB` under parallel login traffic.
  - Batch-inserted ORM seeding in [seed_data.py](backend/app/services/seed_data.py) (`4` DB round-trips instead of `1,500`) and constrained PostgreSQL SQLAlchemy pool (`pool_size=3, max_overflow=2, pool_pre_ping=True, pool_recycle=300, prepare_threshold=None`) for Neon `-pooler` compatibility.
- **Note on Measurements vs. Linux Runtime:** Windows RSS (`199.2 MB` peak) measures real Python + Pandas + NumPy + Argon2id allocations, while actual Linux container RSS under Render Free (`512 MB` hard cgroup limit) will be verified only once the first Render deploy starts (`Render Dashboard → Metrics`).

---

## 5. Free-Tier Behavior & Fallback Evaluation (Vercel Hobby + Neon)

- **Render Free Operational Reality:** Render Free web services automatically **spin down after 15 minutes** with no HTTP traffic (~30–60s cold start to wake FastAPI + Neon Free 5-minute scale-to-zero). All persistent data lives safely in Neon PostgreSQL 18 (`1 GB` free storage, AWS Singapore).
- **Fallback Option if `512 MB` Limit Were Exceeded (Not Needed Expectedly, Evaluated Strictly Without Paid Plans):** Splitting React static assets onto **Vercel Hobby (`$0`)** + serverless Python API (`fastapi`) + Neon PostgreSQL avoids persistent idle memory, but introduces split-origin CORS/cookie trade-offs unless Vercel rewrites proxy `/api/*` onto the same `vercel.app` origin. Our unified **Render Free + Neon Free PostgreSQL** stack preserves single-origin cookies cleanly and sits well inside `512 MB` (`~199 MB` measured peak RSS).

---

## 6. Live Production Status & Post-Deploy QA Checklist Before Official `v1.0.0`

**Live Official URL:** <https://orb-x.onrender.com> (deployed from `main` @ `0bedc37` on Render Free Singapore + Neon PostgreSQL 18 AWS Singapore).

1. **Completed Live QA ([PRODUCTION_QA_REPORT.md](PRODUCTION_QA_REPORT.md)):** Verified `GET /api/health` (`200 OK`, `database_connected: true`, `500` parcels, `20` wards, `member2-v2.0`), all `9` screens, HTTPS headers (`HSTS`, `CSP`, `X-Frame-Options: DENY`), `HttpOnly` cookies, `CSRF`, `CORS`, both `orbx_admin` and restricted `orbx_viewer` (`403` RBAC), `54/54` OSM map tiles, `6` Theme Studio presets, and desktop/tablet/mobile responsiveness.
2. **Confirmed Hotfix Ready (`hotfix/production-qa`):** Fixed `HEAD /` and `HEAD /api/health` (`405` → `200`) with regression tests in `test_foundation.py` and `test_release_production_config.py` (awaiting approval to push/merge/redeploy).
3. **Remaining Before `v1.0.0`:** Confirm Neon `production` password rotation in Neon Console, inspect **Render Dashboard → Metrics** (`< 512 MB` RAM), and perform one controlled Render manual restart verification.
