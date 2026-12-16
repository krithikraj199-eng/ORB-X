# CIVIC ATLAS — Role & Permission Matrix

Enforced independently inside FastAPI endpoint dependencies ([deps.py](file:///d:/PROJECTS/member%201%20seeemiii/backend/app/api/deps.py)) AND reflected in frontend route/UI controls ([App.tsx](file:///d:/PROJECTS/member%201%20seeemiii/frontend/src/App.tsx), [AppShell.tsx](file:///d:/PROJECTS/member%201%20seeemiii/frontend/src/components/layout/AppShell.tsx)).

---

## Endpoint & Capability Matrix

| Endpoint / Capability | Unauthenticated | Auditor / Viewer | Municipal Assessor | Administrator | CSRF Required |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `GET /api/health` | Allow | Allow | Allow | Allow | No (`GET`) |
| `POST /api/auth/login` | Allow (Rate-Limited) | Allow | Allow | Allow | No (Initial Auth) |
| `GET /api/auth/me` | `401` | Allow | Allow | Allow | No (`GET`) |
| `POST /api/auth/logout` & `/change-password` | `401` | Allow | Allow | Allow | **Yes** |
| `GET /api/properties` & `/api/properties/{id}` | `401` | Allow | Allow | Allow | No (`GET`) |
| `GET /api/dashboard/summary` & `/api/gis/properties` | `401` | Allow | Allow | Allow | No (`GET`) |
| `GET /api/assessment/results` & `/api/audit/results` | `401` | Allow | Allow | Allow | No (`GET`) |
| `GET /api/audit/export` (CSV Download) | `401` | Allow | Allow | Allow | No (`GET`) |
| `GET /api/data/history` | `401` | Allow | Allow | Allow | No (`GET`) |
| `POST /api/assessment/run` | `401` | **`403`** | **Allow** | **Allow** | **Yes** |
| `PATCH /api/audit/{audit_id}/verification` | `401` | **`403`** | **Allow** | **Allow** | **Yes** |
| `POST /api/data/validate` (CSV Dry Run) | `401` | **`403`** | **`403`** | **Allow** | **Yes** |
| `POST /api/data/upload` (Replace DB Roll) | `401` | **`403`** | **`403`** | **Allow** | **Yes** |
| `GET /api/admin/users`, `POST`, `PATCH` | `401` | **`403`** | **`403`** | **Allow** | **Yes (Writes)** |
| `GET /api/admin/activity-logs` | `401` | **`403`** | **`403`** | **Allow** | No (`GET`) |

### Server Attribution Rule
On `PATCH /api/audit/{audit_id}/verification`, `verified_by` is populated directly on the server from the authenticated session (`"{full_name} ({username})"`), overriding any client-supplied `verified_by` field.

### Self-Lockout Safeguards
Administrators cannot deactivate (`is_active: false`) or demote (`role != "Administrator"`) their own signed-in user account via `PATCH /api/admin/users/{user_id}` (`400`). Deactivating any other account immediately revokes all active server sessions for that user.
