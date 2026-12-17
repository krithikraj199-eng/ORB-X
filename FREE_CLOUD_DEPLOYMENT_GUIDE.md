# ORB-X — Free Cloud Deployment Guide (Oracle Cloud Always Free + Caddy + DuckDNS)

> **Release Candidate:** `v1.0.0-rc.1` (`main` commit `0b49f92851b8d009f4c29d5ca2125380069496b7`)  
> **Repository:** <https://github.com/krithikraj199-eng/ORB-X>  
> **Budget:** Strictly **\$0** (Oracle Cloud Always Free + DuckDNS free subdomain + Let's Encrypt / ZeroSSL via Caddy)  
> **Dataset & Period Notice:** This guide initializes a clean production SQLite database containing **500 synthetic demonstration parcels** across **20 synthetic wards** (`engine_version: member2-v2.0`, `methodology_version: 2026.2-tn-demo-v2`). Development sessions and login attempts are never copied.

---

## 0. Deployment Readiness & Linux ARM64 Compatibility Audit

Before provisioning any cloud VM, every runtime layer of **ORB-X** was audited for `linux/arm64` (`aarch64`) and single-origin HTTPS readiness:

| Layer / File | Audit Status | Verified Findings |
|---|---|---|
| **Frontend Build (`Dockerfile`, `node:24-slim`)** | Ready for ARM64 | `node:24-slim` publishes official `linux/arm64` images. [frontend/package-lock.json](frontend/package-lock.json) already includes all 9 native `linux-arm64` bindings (`@rolldown/binding-linux-arm64-gnu`, `lightningcss-linux-arm64-gnu`, `@tailwindcss/oxide-linux-arm64-gnu`, `@oxlint/binding-linux-arm64-gnu`, `@typescript/typescript-linux-arm64`). |
| **Backend Runtime (`Dockerfile`, `python:3.14-slim`)** | Ready for ARM64 | Verified against PyPI JSON metadata: all 13 pinned packages in [backend/requirements.txt](backend/requirements.txt) (`fastapi==0.165.2`, `uvicorn[standard]==0.55.0`, `argon2-cffi==25.1.0`, `sqlalchemy==2.1.10`, `pydantic==2.14.4`, `pandas==3.1.2`, `numpy==2.5.5`, `geopandas==1.2.1`, `shapely==2.2.0`, `pyproj==3.8.0`, `python-multipart==0.0.34`, `pytest==9.2.0`, `httpx==0.29.0`) and transitive C extensions (`argon2-cffi-bindings==26.2.0`, `pyogrio==0.13.0`, `pydantic-core==2.50.5`, `cffi==2.1.1`, `uvloop==0.24.0`, `httptools==0.9.0`, `watchfiles==1.3.0`, `websockets==17.4`) publish `py3-none-any` or `cp314`/`abi3` `manylinux_*_aarch64` wheels. |
| **Runtime Geospatial Imports** | Safe (Zero Breakage) | `geopandas`, `shapely`, and `pyproj` are installed via prebuilt ARM64 wheels cleanly without requiring manual `libproj-dev` / `libgeos-dev` compilation headers. Current runtime modules in `backend/app/` and `member2_integration/v2_submission/` do not import them directly at runtime. |
| **Database Seeding & `.dockerignore`** | Clean Seed Verified | [.dockerignore](.dockerignore) excludes `.env*`, `.venv`, `node_modules`, `**/*.db`, `**/*.sqlite`, `data/private`, and `*.zip`. On initial container boot, `backend/app/main.py` creates `/data/civic_atlas.db` and `seed_member2_dataset()` runs the live V2 pipeline over `member2_integration/final_reference/raw_properties.csv` (`500` parcels, `0` dev sessions, `0` login attempts). |
| **Single-Worker SQLite & Proxy Trust Boundary (`Dockerfile`)** | **Hardened** | `pip install --prefer-binary` locks ARM64 builds to prebuilt wheels; container starts `uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 1 --proxy-headers` (single SQLite writer, without `--forwarded-allow-ips=*`). Forwarded headers are trusted **only** from `$FORWARDED_ALLOW_IPS` (`172.28.0.10,127.0.0.1`, Caddy's pinned IP on `orb_x_internal` plus loopback). |
| **Port `8000` Exposure (`compose.yaml` vs `deploy/compose.oracle.yaml`)** | **Fixed via Oracle Compose** | Base [compose.yaml](compose.yaml) publishes `"8000:8000"` for local convenience. Because Docker `iptables` rules can bypass `ufw`, public deployment uses [deploy/compose.oracle.yaml](deploy/compose.oracle.yaml), where `civic-atlas` uses `expose: ["8000"]` on a private bridge network (`orb_x_internal`) and **never** binds port `8000` to the host. Only Caddy exposes `80` and `443`. |
| **Fallback DB Driver (`Render Free + Neon`)** | Requires 2 Small Edits | Currently `backend/requirements.txt` omits `psycopg[binary]` and `backend/app/database/session.py` needs `postgresql+psycopg://` normalization + `pool_pre_ping=True` for Neon scale-to-zero. See **Section 11** for exact tested migration guidance. |

---

## 1. Oracle Cloud Always Free Account & Eligibility Verification

### Current Always Free Limits (Verify During Signup)
As of current Oracle Cloud Infrastructure (OCI) Free Tier policies:
- **Compute (`VM.Standard.A1.Flex`, Ampere ARM64):** **2 OCPUs and 12 GB RAM** total per Always Free tenancy (older 4 OCPU / 24 GB quotas were tightened for pure Free Tier accounts—stay at or below **2 OCPUs / 12 GB RAM** so usage remains strictly Always Free).
- **Block / Boot Storage:** Up to **200 GB** total across all boot and block volumes per Always Free tenancy.
- **Outbound Network Egress:** 10 TB/month Always Free.
- **Strict Zero-Budget Rules:**
  - Do **not** upgrade to Pay As You Go (PAYG).
  - Do **not** attach paid load balancers, commercial SSL, or extra block volumes beyond 200 GB.
  - Note on **Always Free Idle Reclamation Policy:** Pure Free Tier instances whose CPU, network, and (for Ampere A1) memory utilization all stay below Oracle's 95th-percentile threshold for 7 consecutive days may be automatically **stopped** by Oracle (boot volumes are preserved; you can start the instance again from the OCI Console when needed). Do not install artificial CPU/network busy-loops to bypass provider policies.

### Step 1.1 — Create Oracle Cloud Free Tier Account & Choose Home Region
1. Open <https://www.oracle.com/cloud/free/> and register an account (Oracle requires a debit/credit card for identity anti-abuse verification; it is not charged as long as you remain on Free Tier and choose only **Always Free-eligible** shapes).
2. **Choose your Home Region carefully:** You cannot change your Home Region later without creating a new tenancy. Pick a region physically near you with multiple Availability Domains (for example, `ap-mumbai-1`, `ap-hyderabad-1`, `eu-frankfurt-1`, or `us-ashburn-1`).
3. Verify the OCI top banner shows **Free Tier** / Always Free resources clearly marked with **`Always Free-eligible`**.

---

## 2. Generate SSH Key & Launch Always Free Ampere A1 VM

### Step 2.1 — Generate an Ed25519 SSH Key on Windows PowerShell
Run on your local Windows PC in PowerShell (never copy the private key to GitHub or any server):

```powershell
ssh-keygen -t ed25519 -C "orb-x-oci-admin" -f "$HOME\.ssh\orbx_oci_ed25519"
type "$HOME\.ssh\orbx_oci_ed25519.pub"
```

Keep `$HOME\.ssh\orbx_oci_ed25519` strictly private. Copy the single-line output ending in `orb-x-oci-admin` (your **public** key).

### Step 2.2 — Create the Compute Instance (`VM.Standard.A1.Flex`)
In Oracle Cloud Console → **Menu (`≡`) → Compute → Instances → Create instance**:
1. **Name:** `orb-x-prod`
2. **Placement:** Select an Availability Domain (AD1/AD2/AD3).
3. **Image and Shape:**
   - Click **Change image** → Choose **Canonical Ubuntu** → **Ubuntu 24.04 Minimal aarch64** (or standard Ubuntu 24.04 aarch64). Confirm **`Always Free-eligible`** badge is shown.
   - Click **Change shape** → **Ampere** → **`VM.Standard.A1.Flex`**:
     - **OCPUs:** `2`
     - **Memory (GB):** `12` *(or `1` OCPU / `6` GB if AD capacity is tight)*
4. **Networking:**
   - Create/select a VCN + **Public subnet**.
   - Select **Assign a public IPv4 address**.
5. **Add SSH keys:**
   - Select **Paste public keys** and paste the output from `$HOME\.ssh\orbx_oci_ed25519.pub`.
6. **Boot volume:**
   - Leave default (`~47 GB`, well inside the `200 GB` Always Free limit) — do not increase above 200 GB total.
7. Click **Create**. Wait until status becomes **Running** and note the **Public IPv4 address** (hereafter `<VM_PUBLIC_IP>`).

*(If Oracle reports **"Out of host capacity"**: switch Availability Domain AD1/AD2/AD3, try `1 OCPU / 6 GB`, or use the **Render Free + Neon Free PostgreSQL** fallback in Section 11.)*

---

## 3. Oracle Cloud VCN Network Rules, Restricted SSH & DuckDNS

### Step 3.1 — Find Your Current Windows Public IP
In PowerShell:

```powershell
(Invoke-RestMethod -Uri "https://api.ipify.org")
```

Note this IPv4 address (hereafter `<MY_PC_IP>`).

### Step 3.2 — Configure Oracle VCN Security List (Never Open Port `8000`)
In OCI Console → **Instance Details → Primary VNIC → Subnet → Default Security List → Ingress Rules**:
1. **Restrict SSH (Port 22):**
   - Edit the existing `0.0.0.0/0` TCP Port `22` rule (or replace it) so **Source CIDR** is **`<MY_PC_IP>/32`** (only your PC can attempt SSH; update if your ISP IP changes).
2. **Allow Public HTTP (Port 80)** *(required for DuckDNS / Let's Encrypt ACME HTTP-01 challenge + HTTP→HTTPS redirect)*:
   - Source Type: `CIDR` | Source CIDR: `0.0.0.0/0` | IP Protocol: `TCP` | Destination Port Range: `80`
3. **Allow Public HTTPS (Port 443):**
   - Source Type: `CIDR` | Source CIDR: `0.0.0.0/0` | IP Protocol: `TCP` | Destination Port Range: `443`
4. **Verify Port `8000` is Absent:** Confirm **NO** ingress rule exists for TCP `8000`.

### Step 3.3 — Register Free Hostname on DuckDNS
1. Visit <https://www.duckdns.org/> and sign in with GitHub or Google.
2. Under **subdomains**, choose an unused name (e.g., `orbx-municipal-demo`) and click **add domain**.
3. Set **current ip** to `<VM_PUBLIC_IP>` and click **update ip**.
4. Verify DNS resolves from your Windows PowerShell:

```powershell
Resolve-DnsName "<your-subdomain>.duckdns.org" -Type A
```

*(Treat your DuckDNS account **Token** like a password — never commit it to Git or include it in repository files. Oracle Cloud VM public IPs are static while the VNIC exists, so a cron updater is normally unnecessary; if you ever stop/recreate the VM and receive a new IP, update it cleanly in the DuckDNS dashboard or via a root-owned cron script stored outside `/home/ubuntu/ORB-X`.)*

---

## 4. Connect via PowerShell SSH & Harden Ubuntu Firewall

### Step 4.1 — Connect from Windows PowerShell

```powershell
ssh -i "$HOME\.ssh\orbx_oci_ed25519" ubuntu@<VM_PUBLIC_IP>
```

Accept the host key fingerprint (`yes`) when prompted.

### Step 4.2 — Update System & Fix Oracle Ubuntu `iptables` Blocking 80/443
> **Critical Oracle Ubuntu Detail:** Oracle's Ubuntu images include default `/etc/iptables/rules.v4` `REJECT` rules that drop TCP ports `80` and `443` before `ufw` sees them. Open `80` and `443` in `iptables` (preserving SSH port `22`), install updates, and persist safely:

```bash
sudo apt-get update && sudo apt-get upgrade -y

# Allow HTTP (80) and HTTPS (443) before Oracle's default REJECT rule in INPUT
sudo iptables -I INPUT 5 -m state --state NEW -p tcp --dport 80 -j ACCEPT
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT

# Persist updated iptables rules across VM reboots
sudo apt-get install -y netfilter-persistent iptables-persistent curl git sqlite3 ca-certificates
sudo netfilter-persistent save

# Verify port 22, 80, and 443 are accepted and port 8000 is NOT open
sudo iptables -L INPUT -n --line-numbers
```

Verify SSH still works in a **second** PowerShell tab before disconnecting your current session. Keep `unattended-upgrades` enabled (`sudo dpkg-reconfigure -plow unattended-upgrades` if disabled).

---

## 5. Install Docker Engine & Docker Compose on Ubuntu ARM64

Install official Docker Engine and the `docker compose` v2 plugin for Ubuntu `arm64`:

```bash
# Add Docker's official GPG key and APT repository (automatically selects arm64)
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc

echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu \
  $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | \
  sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

# Run docker as ubuntu user without sudo
sudo usermod -aG docker "$USER"
newgrp docker

# Verify ARM64 Docker + Compose plugin
uname -m
docker --version
docker compose version
```

Expected architecture output: `aarch64`.

---

## 6. Clone ORB-X, Configure Production `.env.oracle` & Start Stack

### Step 6.1 — Clone Repository & Check Out Deployment Configuration
Clone from GitHub and check out `main` (once PR merged) or `deployment/oracle-free` during pre-merge verification:

```bash
git clone https://github.com/krithikraj199-eng/ORB-X.git ~/ORB-X
cd ~/ORB-X
git checkout deployment/oracle-free   # or `main` once the deployment PR is merged
```

### Step 6.2 — Create Non-Tracked `.env.oracle`
Copy [deploy/oracle.env.example](deploy/oracle.env.example) to `.env.oracle` in the repository root (`~/ORB-X/.env.oracle` — ignored automatically by `.gitignore`):

```bash
cp deploy/oracle.env.example .env.oracle
nano .env.oracle
```

Replace the two domain values with your actual DuckDNS subdomain (all other required production flags are already preconfigured):

```dotenv
ORB_X_DOMAIN=<your-subdomain>.duckdns.org
CIVIC_ATLAS_CORS_ORIGINS=https://<your-subdomain>.duckdns.org

CIVIC_ATLAS_ENV=production
CIVIC_ATLAS_SERVE_FRONTEND=true
CIVIC_ATLAS_COOKIE_SECURE=true
CIVIC_ATLAS_COOKIE_SAMESITE=lax
CIVIC_ATLAS_DATABASE_URL=sqlite:////data/civic_atlas.db
CIVIC_ATLAS_ENGINE_VERSION=member2-v2.0

CIVIC_ATLAS_SESSION_TTL_MINUTES=480
CIVIC_ATLAS_LOGIN_MAX_ATTEMPTS=5
CIVIC_ATLAS_LOGIN_WINDOW_SECONDS=300
CIVIC_ATLAS_MAX_UPLOAD_BYTES=10485760
FORWARDED_ALLOW_IPS=172.28.0.10,127.0.0.1
```

Protect permissions on `.env.oracle`:

```bash
chmod 600 .env.oracle
```

### Step 6.3 — Build & Start Containers (Zero Port `8000` Exposure)

```bash
docker compose -f deploy/compose.oracle.yaml --env-file .env.oracle up -d --build
```

Monitor startup logs and confirm health + Caddy ACME TLS certificate issuance:

```bash
docker compose -f deploy/compose.oracle.yaml --env-file .env.oracle logs -f
```

Press `Ctrl+C` once Caddy logs `"certificate obtained successfully"` and Uvicorn shows `Application startup complete`.

### Step 6.4 — Verify Clean Database Seeding & Zero Exposure of Port `8000`

```bash
# Confirm ONLY ports 80 and 443 are published on host; civic-atlas has NO host port binding
docker compose -f deploy/compose.oracle.yaml --env-file .env.oracle ps
ss -tulpn | grep -E ':(80|443|8000)\b'

# Verify /api/health via public HTTPS
curl -fsS "https://<your-subdomain>.duckdns.org/api/health"

# Verify DB contains 500 synthetic parcels and ZERO dev sessions / login attempts
docker compose -f deploy/compose.oracle.yaml --env-file .env.oracle exec civic-atlas python -c "
import sqlite3
conn = sqlite3.connect('/data/civic_atlas.db')
print('integrity:', conn.execute('PRAGMA integrity_check').fetchone()[0])
print('properties:', conn.execute('SELECT COUNT(*) FROM properties').fetchone()[0])
print('staff_users:', conn.execute('SELECT COUNT(*) FROM staff_users').fetchone()[0])
print('sessions:', conn.execute('SELECT COUNT(*) FROM user_sessions').fetchone()[0])
print('login_attempts:', conn.execute('SELECT COUNT(*) FROM login_attempts').fetchone()[0])
"
```

Expected counts: `integrity: ok`, `properties: 500`, `staff_users: 0`, `sessions: 0`, `login_attempts: 0`. Also confirm port `8000` does **not** appear in `ss -tulpn`.

---

## 7. Provision Administrator & Viewer Accounts Securely

Create accounts interactively inside the live `/data` volume (passwords are read via `getpass` without terminal echo or shell history):

### Step 7.1 — Create Initial Administrator

```bash
docker compose -f deploy/compose.oracle.yaml --env-file .env.oracle exec -it civic-atlas \
  python -m app.cli create-admin \
  --username orbx_admin \
  --email admin@orbx-demo.local \
  --full-name "ORB-X Administrator"
```

### Step 7.2 — Create Restricted Auditor / Viewer Account (Read-Only)

```bash
docker compose -f deploy/compose.oracle.yaml --env-file .env.oracle exec -it civic-atlas \
  python -m app.cli create-staff \
  --username orbx_viewer \
  --email viewer@orbx-demo.local \
  --full-name "ORB-X Public Reviewer" \
  --role "Auditor / Viewer"
```

*(Optional: Use `--role "Municipal Assessor"` for a third operational role without admin user-management privileges.)*

---

## 8. Persistent SQLite Hot Backups & Recovery Procedure

Because `civic_atlas_data` is a named Docker volume mounted at `/data` (preserving non-root `civicatlas:civicatlas` ownership), data persists across container restarts, image rebuilds, and VM reboots. **Never copy `/data/civic_atlas.db` using plain `cp` while running**—always use SQLite's online `Connection.backup()` API.

### Step 8.1 — Create a Verified Hot Backup

```bash
mkdir -p ~/orbx-backups
chmod 700 ~/orbx-backups

BACKUP_FILE="civic_atlas_$(date -u +%Y%m%dT%H%M%SZ).db"

docker compose -f deploy/compose.oracle.yaml --env-file .env.oracle exec -T civic-atlas python -c "
import sqlite3
src = sqlite3.connect('/data/civic_atlas.db')
dst = sqlite3.connect('/tmp/${BACKUP_FILE}')
with dst:
    src.backup(dst)
assert dst.execute('PRAGMA integrity_check').fetchone()[0] == 'ok'
print('Hot backup verified OK:', dst.execute('SELECT COUNT(*) FROM properties').fetchone()[0], 'properties')
dst.close()
src.close()
"

docker cp "orb-x-app:/tmp/${BACKUP_FILE}" "$HOME/orbx-backups/${BACKUP_FILE}"
docker compose -f deploy/compose.oracle.yaml --env-file .env.oracle exec -T civic-atlas rm -f "/tmp/${BACKUP_FILE}"
ls -lh "$HOME/orbx-backups/${BACKUP_FILE}"
```

### Step 8.2 — Restore from a Verified Backup

```bash
RESTORE_FILE="$HOME/orbx-backups/<backup-filename>.db"
sqlite3 "$RESTORE_FILE" "PRAGMA integrity_check;"

# Stop web traffic briefly while swapping database file
docker compose -f deploy/compose.oracle.yaml --env-file .env.oracle stop civic-atlas

# Copy verified DB back into the named volume as root, then restore civicatlas:civicatlas ownership
docker compose -f deploy/compose.oracle.yaml --env-file .env.oracle run --rm --no-deps --user root --entrypoint "" \
  -v "$RESTORE_FILE:/tmp/restore.db:ro" \
  civic-atlas sh -c "cp /tmp/restore.db /data/civic_atlas.db && chown civicatlas:civicatlas /data/civic_atlas.db && chmod 640 /data/civic_atlas.db"

docker compose -f deploy/compose.oracle.yaml --env-file .env.oracle up -d civic-atlas
```

---

## 9. HTTPS, Security Headers & Persistence Checklist

1. **Automatic HTTPS & Renewal:** Caddy obtains a publicly trusted certificate automatically for `{$ORB_X_DOMAIN}` via ACME and renews it in the background using persistent `caddy_data:/data`.
2. **Cookies & CSRF:** FastAPI sets `HttpOnly`, `Secure` (`CIVIC_ATLAS_COOKIE_SECURE=true`), and `SameSite=lax` on `civic_atlas_session` and enforces `X-CSRF-Token` + `Sec-Fetch-Site` + `Origin` verification (`_enforce_same_origin_login` using Caddy's `X-Forwarded-Proto: https`).
3. **Security Headers:** FastAPI emits `Strict-Transport-Security`, `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, and `Referrer-Policy`.
4. **Restart Policy:** Both services use `restart: unless-stopped`, bringing **ORB-X** back online automatically after VM reboots or Docker daemon updates.

---

## 10. Complete Production Verification Checklist

Run every check below **before** promoting `v1.0.0-rc.1` to official `v1.0.0`:

| # | Check | Command / Verification Method | Expected Outcome |
|---|---|---|---|
| 1 | Member 2 Unit Tests | Run inside container/repo: `python -m unittest discover -s ../member2_integration/v2_submission -p "test_*.py" -v` | `29` tests pass |
| 2 | Backend Test Suite | Run `pytest -v` in `backend/` (isolated temp DBs) | `30` tests pass |
| 3 | Frontend Build | Run `npm run build` inside `frontend/` | `0` TS/Vite errors, `0` chunk warnings |
| 4 | Docker ARM64 Build & Health | `docker compose -f deploy/compose.oracle.yaml --env-file .env.oracle up -d --build` & `curl https://<domain>/api/health` | `healthy`, `engine_version: member2-v2.0`, `500` properties |
| 5 | Port `8000` Isolation | `ss -tulpn` + external port scan on `<VM_PUBLIC_IP>:8000` | Timeout / refused from internet |
| 6 | HTTPS & Security Headers | `curl -I https://<domain>/` | HTTP `200`, valid TLS cert, `Strict-Transport-Security`, CSP, `X-Frame-Options: DENY` |
| 7 | All 9 ORB-X Screens | Open `https://<domain>/` and navigate all 9 routes | Clean rendering, Obsidian & Copper assets & fonts loaded, `0` console/CSP errors |
| 8 | Auth & RBAC Enforcement | Log in as `orbx_viewer` vs `orbx_admin` | Cookies have `HttpOnly; Secure; SameSite=Lax`; viewer receives `403` on assessment/admin actions |
| 9 | GIS Maps & Attribution | Open GIS Intelligence Workspace | Leaflet map, OSM tiles allowed by CSP, `500` clusters/parcels, ward metrics accurate |
| 10 | Tax Assessment & Audit Flow | Run assessment / verify audit finding note as `orbx_admin` | V2 financial totals match (`Rs. 2,626,278.41` recorded, `Rs. 74,665.12` net comparable diff), note persists |
| 11 | Container & VM Restart Persistence | `docker compose -f deploy/compose.oracle.yaml --env-file .env.oracle restart` & `sudo reboot` | Staff accounts, activity logs, and assessor verification note survive reboot |
| 12 | Mobile Data Access Test | Open `https://<domain>/` on phone **over cellular data (Wi-Fi off)** | Loads cleanly over public HTTPS, mobile layout responsive |
| 13 | Backup Restoration | Run Section 8.1 backup → modify/add note → Section 8.2 restore | DB restores cleanly with `PRAGMA integrity_check == ok` |
| 14 | CPU & Memory Telemetry | `docker stats --no-stream` | Steady-state memory ~`250–450 MB` (`<< 12 GB` A1 RAM) |

---

## 11. Zero-Cost Fallback Plan (Render Free + Neon Free PostgreSQL)

Use this **only** if Oracle Cloud Always Free Ampere A1 capacity remains unavailable in your region.

### Verified Free Tier Constraints
- **Render Free Web Service:** **\$0/mo**, `750` free instance hours/month, **spins down after 15 minutes of inactivity** (`~1 minute` cold-start wakeup on first visit), and **wipes its local container filesystem on spin-down/redeploy** (SQLite inside the container cannot persist).
- **Neon Free PostgreSQL:** **\$0/mo**, **1 GB storage per project**, `100` CU-hours/month compute, **scales to zero after 5 minutes of inactivity** (wakes automatically on query).

### Codebase Compatibility Audit for PostgreSQL Migration
Inspected [backend/app/database/session.py](backend/app/database/session.py), [backend/app/models/auth.py](backend/app/models/auth.py), [backend/app/models/property.py](backend/app/models/property.py), [backend/app/services/auth_service.py](backend/app/services/auth_service.py), and [backend/app/services/property_service.py](backend/app/services/property_service.py):
- ORM models use portable SQLAlchemy types (`Integer`, `String`, `Float`, `Boolean`, `Text`, `DateTime(timezone=True)`), and `auth_service.py` already normalizes naive vs UTC-aware timestamps cleanly.
- Raw `sqlite3`/`PRAGMA` hooks in `session.py` (`if url.startswith("sqlite"):`) and `migrate_v2.py` (`if db_engine.dialect.name == "sqlite":`) are already dialect-guarded.
- **Two tiny fallback additions are required before deploying to Render + Neon (do NOT push directly to `main`; implement on a dedicated fallback branch and test first):**
  1. **Add PostgreSQL driver to [backend/requirements.txt](backend/requirements.txt):**
     Append `psycopg[binary]==3.3.10` (already verified available as a `cp314` binary wheel).
  2. **Normalize Neon URLs & enable `pool_pre_ping` in [backend/app/database/session.py](backend/app/database/session.py):**
     ```python
     # Normalize postgres:// or postgresql:// to SQLAlchemy's psycopg v3 dialect:
     if url.startswith("postgres://"):
         url = url.replace("postgres://", "postgresql+psycopg://", 1)
     elif url.startswith("postgresql://"):
         url = url.replace("postgresql://", "postgresql+psycopg://", 1)

     engine_kwargs = {"connect_args": connect_args, "future": True}
     if not url.startswith("sqlite"):
         engine_kwargs["pool_pre_ping"] = True
         engine_kwargs["pool_recycle"] = 300
     engine = create_engine(url, **engine_kwargs)
     ```
  3. **Migration & Compatibility Test Before Render Deploy:**
     Test `CIVIC_ATLAS_DATABASE_URL="postgresql+psycopg://<neon_uri>?sslmode=require"` locally against a temporary Neon branch: run `pytest`, `create-admin`, seed verification (`500` properties), login/session persistence across server restarts, and scale-to-zero wake recovery.
  4. **Render Service Configuration (Single-Origin Docker):**
     Create a **Web Service** on Render pointing to your fallback branch's [Dockerfile](Dockerfile) (`Docker` runtime, `Free` plan), exposing container port `8000`, with environment variables:
     - `CIVIC_ATLAS_ENV=production`
     - `CIVIC_ATLAS_SERVE_FRONTEND=true`
     - `CIVIC_ATLAS_COOKIE_SECURE=true`
     - `CIVIC_ATLAS_COOKIE_SAMESITE=lax`
     - `CIVIC_ATLAS_DATABASE_URL=<Neon connection string with ?sslmode=require>`
     - `CIVIC_ATLAS_CORS_ORIGINS=https://<your-render-service>.onrender.com`
     - `CIVIC_ATLAS_ENGINE_VERSION=member2-v2.0`
     *(Render manages TLS automatically on `*.onrender.com`, so Caddy and DuckDNS are not needed for Render Free.)*

---

## 12. Troubleshooting

- **`Out of host capacity` when creating Ampere A1 in Oracle Cloud:** Switch Availability Domain (`AD1` / `AD2` / `AD3`), or try `1 OCPU / 6 GB RAM` first; if unavailable over multiple attempts, switch to Section 11 (Render Free + Neon Free).
- **Caddy fails ACME TLS challenge (`timeout` on port 80/443):** Almost always Oracle's pre-installed Ubuntu `iptables` `REJECT` rule. Re-verify `sudo iptables -L INPUT -n --line-numbers` shows `ACCEPT` rules for `80` and `443` **above** the `REJECT all` line, and check Oracle VCN Security List ingress rules.
- **Browser shows `403 CROSS_SITE_LOGIN_BLOCKED` on login:** Verify `CIVIC_ATLAS_CORS_ORIGINS` in `.env.oracle` matches `https://<your-subdomain>.duckdns.org` with `https://` and no trailing slash, then restart containers (`docker compose -f deploy/compose.oracle.yaml --env-file .env.oracle up -d`).
- **SQLite `attempt to write a readonly database` on `/data`:** Occurs only if someone replaced named volume `civic_atlas_data` with a root-owned host bind folder. Keep named Docker volume `civic_atlas_data:/data` or fix directory UID to match `civicatlas`.
- **View container logs / restart cleanly:**
  ```bash
  docker compose -f deploy/compose.oracle.yaml --env-file .env.oracle logs --tail=100 civic-atlas
  docker compose -f deploy/compose.oracle.yaml --env-file .env.oracle logs --tail=100 caddy
  ```
