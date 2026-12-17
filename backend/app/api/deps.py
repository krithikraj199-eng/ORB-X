"""FastAPI dependencies enforcing authentication, CSRF double-submit verification, and RBAC."""

from collections.abc import Callable
from dataclasses import dataclass

from fastapi import Depends, HTTPException, Request
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import constant_time_equals
from app.database.session import get_db
from app.models.auth import StaffUser, UserSession
from app.schemas.auth import StaffRole
from app.services.auth_service import record_activity, resolve_active_session


@dataclass
class AuthContext:
    user: StaffUser
    session: UserSession
    client_ip: str


def extract_client_ip(request: Request) -> str:
    """Resolve client IP from ASGI peer already validated by Uvicorn ProxyHeadersMiddleware.

    Never reads raw client-supplied X-Forwarded-For directly inside handlers, preventing
    callers from spoofing arbitrary leftmost IPs to bypass login rate limiting.
    """
    if request.client and request.client.host:
        return request.client.host[:64]
    return "unknown"


def get_auth_context(
    request: Request,
    db: Session = Depends(get_db),
) -> AuthContext:
    settings = get_settings()
    raw_token = request.cookies.get(settings.session_cookie_name)
    resolved = resolve_active_session(db, raw_token)
    if resolved is None:
        raise HTTPException(
            status_code=401,
            detail={
                "code": "AUTHENTICATION_REQUIRED",
                "message": "Valid staff authentication is required to access this resource.",
            },
        )
    user, session_row = resolved
    return AuthContext(user=user, session=session_row, client_ip=extract_client_ip(request))


def verify_csrf(
    request: Request,
    auth: AuthContext = Depends(get_auth_context),
    db: Session = Depends(get_db),
) -> AuthContext:
    """Enforce X-CSRF-Token header matching server-side session secret on mutating requests."""
    if request.method.upper() in {"GET", "HEAD", "OPTIONS"}:
        return auth

    settings = get_settings()
    header_token = request.headers.get("X-CSRF-Token")
    cookie_token = request.cookies.get(settings.csrf_cookie_name)

    header_matches_session = constant_time_equals(header_token, auth.session.csrf_token)
    cookie_matches_session = (
        True
        if cookie_token is None
        else constant_time_equals(cookie_token, auth.session.csrf_token)
    )

    if not header_matches_session or not cookie_matches_session:
        record_activity(
            db,
            user_id=auth.user.id,
            username=auth.user.username,
            role=auth.user.role,
            action="security.csrf_rejected",
            result="denied",
            resource_type="endpoint",
            resource_id=str(request.url.path),
            detail="Missing or invalid X-CSRF-Token header on mutating request.",
            ip_address=auth.client_ip,
        )
        raise HTTPException(
            status_code=403,
            detail={
                "code": "CSRF_VALIDATION_FAILED",
                "message": "CSRF verification failed. Refresh the page and retry.",
            },
        )
    return auth


def require_roles(
    *allowed_roles: StaffRole,
    require_csrf_on_write: bool = True,
) -> Callable[..., AuthContext]:
    """Build a dependency asserting authentication, optional CSRF protection, and role membership."""

    def _dependency(
        request: Request,
        auth: AuthContext = Depends(get_auth_context),
        db: Session = Depends(get_db),
    ) -> AuthContext:
        if require_csrf_on_write and request.method.upper() not in {"GET", "HEAD", "OPTIONS"}:
            verify_csrf(request=request, auth=auth, db=db)

        if allowed_roles and auth.user.role not in allowed_roles:
            record_activity(
                db,
                user_id=auth.user.id,
                username=auth.user.username,
                role=auth.user.role,
                action="security.rbac_denied",
                result="denied",
                resource_type="endpoint",
                resource_id=str(request.url.path),
                detail=f"Role '{auth.user.role}' lacks required permission ({', '.join(allowed_roles)}).",
                ip_address=auth.client_ip,
            )
            raise HTTPException(
                status_code=403,
                detail={
                    "code": "FORBIDDEN_ROLE",
                    "message": (
                        f"Access denied for role '{auth.user.role}'. "
                        f"Required role: {' or '.join(allowed_roles)}."
                    ),
                },
            )
        return auth

    return _dependency
