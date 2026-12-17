"""Authentication, RBAC permissions, rate limiting, and activity logging services."""

from dataclasses import dataclass
from datetime import datetime, timedelta, timezone

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import (
    dummy_password_verify,
    generate_csrf_token,
    generate_session_token,
    hash_password,
    hash_session_token,
    needs_password_rehash,
    verify_password,
)
from app.models.auth import ActivityLog, LoginAttempt, StaffUser, UserSession
from app.schemas.auth import StaffRole

ROLE_PERMISSIONS: dict[StaffRole, list[str]] = {
    "Administrator": [
        "properties:read",
        "gis:read",
        "assessment:read",
        "assessment:run",
        "audit:read",
        "audit:export",
        "audit:verify",
        "dataset:validate",
        "dataset:upload",
        "admin:users",
        "admin:activity_logs",
        "settings:manage",
    ],
    "Municipal Assessor": [
        "properties:read",
        "gis:read",
        "assessment:read",
        "assessment:run",
        "audit:read",
        "audit:export",
        "audit:verify",
    ],
    "Auditor / Viewer": [
        "properties:read",
        "gis:read",
        "assessment:read",
        "audit:read",
        "audit:export",
    ],
}


def as_utc(dt: datetime) -> datetime:
    """Normalize SQLite naive/aware datetimes to timezone-aware UTC."""
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def get_permissions_for_role(role: str) -> list[str]:
    return list(ROLE_PERMISSIONS.get(role, []))  # type: ignore[arg-type]


def record_activity(
    db: Session,
    *,
    username: str,
    action: str,
    result: str,
    user_id: int | None = None,
    role: str | None = None,
    resource_type: str | None = None,
    resource_id: str | None = None,
    detail: str | None = None,
    ip_address: str | None = None,
    commit: bool = True,
) -> ActivityLog:
    """Persist an operational or security activity record without exposing secrets."""
    entry = ActivityLog(
        user_id=user_id,
        username=username[:64],
        role=role[:32] if role else None,
        action=action[:64],
        resource_type=resource_type[:64] if resource_type else None,
        resource_id=resource_id[:120] if resource_id else None,
        result=result[:24],
        detail=detail[:1000] if detail else None,
        ip_address=ip_address[:64] if ip_address else None,
    )
    db.add(entry)
    if commit:
        db.commit()
        db.refresh(entry)
    return entry


class RateLimitExceededError(Exception):
    """Raised when failed login attempts exceed the configured threshold."""


class AuthenticationError(Exception):
    """Raised on invalid credentials or inactive account."""


@dataclass
class AuthenticatedSessionBundle:
    user: StaffUser
    session: UserSession
    raw_session_token: str


def is_login_rate_limited(db: Session, *, identifier: str, ip_address: str) -> bool:
    settings = get_settings()
    cutoff = datetime.now(timezone.utc) - timedelta(seconds=settings.login_window_seconds)
    normalized = identifier.strip().lower()

    recent_failures_id = (
        db.scalar(
            select(func.count(LoginAttempt.id)).where(
                LoginAttempt.identifier == normalized,
                LoginAttempt.succeeded.is_(False),
                LoginAttempt.attempted_at >= cutoff,
            )
        )
        or 0
    )
    recent_failures_ip = (
        db.scalar(
            select(func.count(LoginAttempt.id)).where(
                LoginAttempt.ip_address == ip_address,
                LoginAttempt.succeeded.is_(False),
                LoginAttempt.attempted_at >= cutoff,
            )
        )
        or 0
    )
    # Allow slightly higher threshold per IP (shared NAT) while capping targeted brute force per account.
    return recent_failures_id >= settings.login_max_attempts or recent_failures_ip >= (
        settings.login_max_attempts * 3
    )


def authenticate_staff_user(
    db: Session,
    *,
    identifier: str,
    password: str,
    ip_address: str,
    user_agent: str | None = None,
) -> AuthenticatedSessionBundle:
    """Verify staff credentials against Argon2id hash and issue server-side session."""
    normalized = identifier.strip().lower()
    if is_login_rate_limited(db, identifier=normalized, ip_address=ip_address):
        record_activity(
            db,
            username=normalized or "unknown",
            action="auth.login_rate_limited",
            result="denied",
            resource_type="session",
            detail="Too many failed authentication attempts in rolling window.",
            ip_address=ip_address,
        )
        raise RateLimitExceededError(
            "Too many failed login attempts. Please wait a few minutes before retrying."
        )

    user = db.scalar(
        select(StaffUser).where(
            or_(StaffUser.username == normalized, StaffUser.email == normalized)
        )
    )

    if user is None:
        dummy_password_verify(password)
        db.add(LoginAttempt(identifier=normalized, ip_address=ip_address, succeeded=False))
        record_activity(
            db,
            username=normalized or "unknown",
            action="auth.login_failed",
            result="failure",
            resource_type="session",
            detail="Invalid username/email or password.",
            ip_address=ip_address,
            commit=False,
        )
        db.commit()
        raise AuthenticationError("Invalid username/email or password.")

    if not user.is_active:
        dummy_password_verify(password)
        db.add(LoginAttempt(identifier=normalized, ip_address=ip_address, succeeded=False))
        record_activity(
            db,
            user_id=user.id,
            username=user.username,
            role=user.role,
            action="auth.login_failed",
            result="denied",
            resource_type="session",
            detail="Account is deactivated.",
            ip_address=ip_address,
            commit=False,
        )
        db.commit()
        raise AuthenticationError("Staff account is disabled. Contact an administrator.")

    if not verify_password(password, user.password_hash):
        db.add(LoginAttempt(identifier=normalized, ip_address=ip_address, succeeded=False))
        record_activity(
            db,
            user_id=user.id,
            username=user.username,
            role=user.role,
            action="auth.login_failed",
            result="failure",
            resource_type="session",
            detail="Invalid password.",
            ip_address=ip_address,
            commit=False,
        )
        db.commit()
        raise AuthenticationError("Invalid username/email or password.")

    now = datetime.now(timezone.utc)
    if needs_password_rehash(user.password_hash):
        user.password_hash = hash_password(password)

    user.last_login_at = now
    raw_token = generate_session_token()
    csrf_token = generate_csrf_token()
    settings = get_settings()
    session_row = UserSession(
        session_id_hash=hash_session_token(raw_token),
        csrf_token=csrf_token,
        user_id=user.id,
        ip_address=ip_address[:64],
        user_agent=user_agent[:240] if user_agent else None,
        created_at=now,
        expires_at=now + timedelta(minutes=settings.session_ttl_minutes),
        last_seen_at=now,
    )
    db.add(session_row)
    db.add(LoginAttempt(identifier=normalized, ip_address=ip_address, succeeded=True))
    record_activity(
        db,
        user_id=user.id,
        username=user.username,
        role=user.role,
        action="auth.login",
        result="success",
        resource_type="session",
        detail="Authenticated via server-side Argon2id verification.",
        ip_address=ip_address,
        commit=False,
    )
    db.commit()
    db.refresh(session_row)
    db.refresh(user)
    return AuthenticatedSessionBundle(user=user, session=session_row, raw_session_token=raw_token)


def resolve_active_session(db: Session, raw_token: str | None) -> tuple[StaffUser, UserSession] | None:
    """Resolve opaque cookie token to active, unexpired StaffUser + UserSession."""
    if not raw_token:
        return None
    token_hash = hash_session_token(raw_token)
    session_row = db.scalar(
        select(UserSession).where(UserSession.session_id_hash == token_hash)
    )
    if session_row is None or session_row.revoked_at is not None:
        return None

    now = datetime.now(timezone.utc)
    if as_utc(session_row.expires_at) <= now:
        session_row.revoked_at = now
        db.commit()
        return None

    user = db.get(StaffUser, session_row.user_id)
    if user is None or not user.is_active:
        session_row.revoked_at = now
        db.commit()
        return None

    # Update sliding activity heartbeat at most once per minute to minimize SQLite writes.
    if (now - as_utc(session_row.last_seen_at)).total_seconds() >= 60:
        session_row.last_seen_at = now
        db.commit()

    return user, session_row


def revoke_session(
    db: Session,
    session_row: UserSession,
    *,
    user: StaffUser,
    ip_address: str | None = None,
) -> None:
    now = datetime.now(timezone.utc)
    if session_row.revoked_at is None:
        session_row.revoked_at = now
    record_activity(
        db,
        user_id=user.id,
        username=user.username,
        role=user.role,
        action="auth.logout",
        result="success",
        resource_type="session",
        detail="User signed out and server session was invalidated.",
        ip_address=ip_address,
        commit=False,
    )
    db.commit()


def create_staff_user(
    db: Session,
    *,
    username: str,
    email: str,
    full_name: str,
    role: StaffRole,
    password: str,
) -> StaffUser:
    norm_user = username.strip().lower()
    norm_email = email.strip().lower()
    existing = db.scalar(
        select(StaffUser).where(
            or_(StaffUser.username == norm_user, StaffUser.email == norm_email)
        )
    )
    if existing is not None:
        raise ValueError("A staff account with that username or email already exists.")
    user = StaffUser(
        username=norm_user,
        email=norm_email,
        full_name=full_name.strip(),
        role=role,
        password_hash=hash_password(password),
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user
