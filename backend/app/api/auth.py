"""Authentication API endpoints: login, logout, session restore, and password updates."""

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy.orm import Session

from app.api.deps import AuthContext, extract_client_ip, get_auth_context, verify_csrf
from app.core.config import get_settings
from app.core.security import hash_password, verify_password
from app.database.session import get_db
from app.models.auth import UserSession
from app.schemas.auth import (
    AuthenticatedUser,
    ChangePasswordRequest,
    LoginRequest,
    LogoutResponse,
)
from app.services.auth_service import (
    AuthenticationError,
    RateLimitExceededError,
    authenticate_staff_user,
    get_permissions_for_role,
    record_activity,
    revoke_session,
)

auth_router = APIRouter(prefix="/auth", tags=["Authentication"])


def _serialize_auth_user(auth: AuthContext | object, user, session_row: UserSession) -> AuthenticatedUser:
    return AuthenticatedUser(
        id=user.id,
        username=user.username,
        email=user.email,
        full_name=user.full_name,
        role=user.role,  # type: ignore[arg-type]
        is_active=user.is_active,
        csrf_token=session_row.csrf_token,
        permissions=get_permissions_for_role(user.role),
        session_expires_at=session_row.expires_at,
        last_login_at=user.last_login_at,
    )


def _set_auth_cookies(response: Response, raw_session_token: str, csrf_token: str) -> None:
    settings = get_settings()
    max_age = settings.session_ttl_minutes * 60
    response.set_cookie(
        key=settings.session_cookie_name,
        value=raw_session_token,
        max_age=max_age,
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,
        path="/",
    )
    response.set_cookie(
        key=settings.csrf_cookie_name,
        value=csrf_token,
        max_age=max_age,
        httponly=False,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,
        path="/",
    )


def _clear_auth_cookies(response: Response) -> None:
    settings = get_settings()
    response.delete_cookie(key=settings.session_cookie_name, path="/", samesite=settings.cookie_samesite)
    response.delete_cookie(key=settings.csrf_cookie_name, path="/", samesite=settings.cookie_samesite)


def _enforce_same_origin_login(request: Request) -> None:
    """Block cross-site browser login CSRF attempts using Sec-Fetch-Site and Origin/Referer allowlists."""
    sec_fetch_site = (request.headers.get("sec-fetch-site") or "").strip().lower()
    if sec_fetch_site == "cross-site":
        raise HTTPException(
            status_code=403,
            detail={
                "code": "CROSS_SITE_LOGIN_BLOCKED",
                "message": "Cross-site login requests are not permitted.",
            },
        )

    settings = get_settings()
    allowed_origins = set(settings.cors_origins)
    host = request.headers.get("host")
    if host:
        allowed_origins.add(f"{request.url.scheme}://{host}")
        forwarded_proto = (request.headers.get("x-forwarded-proto") or "").split(",")[0].strip().lower()
        if forwarded_proto in {"http", "https"}:
            allowed_origins.add(f"{forwarded_proto}://{host}")

    origin = (request.headers.get("origin") or "").strip().rstrip("/")
    if origin and origin not in allowed_origins:
        raise HTTPException(
            status_code=403,
            detail={
                "code": "CROSS_SITE_LOGIN_BLOCKED",
                "message": "Untrusted Origin on login request.",
            },
        )


@auth_router.post("/login", response_model=AuthenticatedUser, summary="Sign in with staff credentials")
def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthenticatedUser:
    _enforce_same_origin_login(request)
    client_ip = extract_client_ip(request)
    user_agent = request.headers.get("user-agent")
    try:
        bundle = authenticate_staff_user(
            db,
            identifier=payload.identifier,
            password=payload.password,
            ip_address=client_ip,
            user_agent=user_agent,
        )
    except RateLimitExceededError as exc:
        raise HTTPException(
            status_code=429,
            detail={"code": "RATE_LIMIT_EXCEEDED", "message": str(exc)},
        ) from exc
    except AuthenticationError as exc:
        raise HTTPException(
            status_code=401,
            detail={"code": "INVALID_CREDENTIALS", "message": str(exc)},
        ) from exc

    _set_auth_cookies(response, bundle.raw_session_token, bundle.session.csrf_token)
    return _serialize_auth_user(None, bundle.user, bundle.session)


@auth_router.post("/logout", response_model=LogoutResponse, summary="Sign out and invalidate server session")
def logout(
    response: Response,
    auth: AuthContext = Depends(verify_csrf),
    db: Session = Depends(get_db),
) -> LogoutResponse:
    revoke_session(db, auth.session, user=auth.user, ip_address=auth.client_ip)
    _clear_auth_cookies(response)
    return LogoutResponse(success=True, message="Signed out and invalidated server session.")


@auth_router.get("/me", response_model=AuthenticatedUser, summary="Get authenticated staff profile")
def get_me(auth: AuthContext = Depends(get_auth_context)) -> AuthenticatedUser:
    return _serialize_auth_user(auth, auth.user, auth.session)


@auth_router.post("/change-password", response_model=LogoutResponse, summary="Change own account password")
def change_password(
    payload: ChangePasswordRequest,
    auth: AuthContext = Depends(verify_csrf),
    db: Session = Depends(get_db),
) -> LogoutResponse:
    if not verify_password(payload.current_password, auth.user.password_hash):
        record_activity(
            db,
            user_id=auth.user.id,
            username=auth.user.username,
            role=auth.user.role,
            action="auth.password_change",
            result="failure",
            resource_type="user",
            resource_id=str(auth.user.id),
            detail="Current password verification failed.",
            ip_address=auth.client_ip,
        )
        raise HTTPException(
            status_code=400,
            detail={"code": "CURRENT_PASSWORD_INVALID", "message": "Current password is incorrect."},
        )

    auth.user.password_hash = hash_password(payload.new_password)
    record_activity(
        db,
        user_id=auth.user.id,
        username=auth.user.username,
        role=auth.user.role,
        action="auth.password_change",
        result="success",
        resource_type="user",
        resource_id=str(auth.user.id),
        detail="Updated account Argon2id password.",
        ip_address=auth.client_ip,
        commit=False,
    )
    db.commit()
    return LogoutResponse(success=True, message="Password updated cleanly.")
