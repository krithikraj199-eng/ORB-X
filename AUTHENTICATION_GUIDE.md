# CIVIC ATLAS — Authentication & Staff Account Guide

---

## 1. Local Initial Administrator Provisioning (Safe CLI)
Public registration is disabled. No hardcoded passwords or default credentials exist in source code.

Create the initial **Administrator** interactively (password masked with `getpass`) from `d:\PROJECTS\member 1 seeemiii\backend`:

```powershell
& "d:\PROJECTS\member 1 seeemiii\.venv\Scripts\python.exe" -m app.cli create-admin `
  --username admin `
  --email admin@municipality.gov `
  --full-name "Municipal System Administrator"
```

Create additional staff users locally (`Municipal Assessor` or `Auditor / Viewer`):

```powershell
& "d:\PROJECTS\member 1 seeemiii\.venv\Scripts\python.exe" -m app.cli create-staff `
  --username assessor1 `
  --email assessor1@municipality.gov `
  --full-name "Ward Field Assessor" `
  --role "Municipal Assessor"
```

For automated scripts without interactive prompts, supply the password via an environment variable (`--password-env MY_ENV_VAR`) so plaintext credentials never enter command history.

---

## 2. Authentication Flow Summary
1. **Public Routes (`/`, `/login`):** `WelcomePage` calls only `GET /api/health` (public aggregate telemetry, zero tax or parcel records). Visiting any `/app/*` route without an active session redirects cleanly to `/login?next=<target>`.
2. **Sign In (`POST /api/auth/login`):**
   - Validates `identifier` (username or email, case-insensitive) and `password` against `staff_users.password_hash` (Argon2id).
   - Checks rolling failed-attempt rate limit (`5` failures / `300s` per identifier -> HTTP `429`).
   - On success, issues a 256-bit `HttpOnly`, `SameSite=Lax` cookie (`civic_atlas_session`) paired with a CSRF token (`civic_atlas_csrf` cookie + in-memory Axios header `X-CSRF-Token`).
3. **Session Restoration (`GET /api/auth/me`):** On page load/refresh when `civic_atlas_csrf` hint exists, `<AuthProvider>` validates the `HttpOnly` cookie against `user_sessions` (checking `revoked_at IS NULL`, `expires_at > UTC now`, and `user.is_active`) and restores role + permissions in React state.
4. **Password Rotation (`POST /api/auth/change-password`):** Staff members can update their own Argon2id password from `/app/settings`.
5. **Sign Out (`POST /api/auth/logout`):** Verifies `X-CSRF-Token`, stamps `revoked_at` on the server session row, clears both cookies, and logs `auth.logout` in `activity_logs`.
