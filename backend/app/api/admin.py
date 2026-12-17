"""Administrator-only endpoints for staff account governance and activity audit logs."""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import AuthContext, require_roles
from app.core.security import hash_password
from app.database.session import get_db
from app.models.auth import ActivityLog, StaffUser, UserSession
from app.schemas.auth import (
    ActivityLogEntry,
    ActivityLogResponse,
    CreateStaffUserRequest,
    StaffUserListResponse,
    StaffUserSummary,
    UpdateStaffUserRequest,
)
from app.services.auth_service import create_staff_user, record_activity

admin_router = APIRouter(prefix="/admin", tags=["Administration"])


def _serialize_user(user: StaffUser) -> StaffUserSummary:
    return StaffUserSummary(
        id=user.id,
        username=user.username,
        email=user.email,
        full_name=user.full_name,
        role=user.role,  # type: ignore[arg-type]
        is_active=user.is_active,
        created_at=user.created_at,
        last_login_at=user.last_login_at,
    )


@admin_router.get("/users", response_model=StaffUserListResponse, summary="List staff user accounts (Admin only)")
def list_staff_users(
    _auth: AuthContext = Depends(require_roles("Administrator")),
    db: Session = Depends(get_db),
) -> StaffUserListResponse:
    rows = db.scalars(select(StaffUser).order_by(StaffUser.id.asc())).all()
    return StaffUserListResponse(items=[_serialize_user(u) for u in rows])


@admin_router.post("/users", response_model=StaffUserSummary, summary="Create staff account (Admin only)")
def create_user(
    payload: CreateStaffUserRequest,
    auth: AuthContext = Depends(require_roles("Administrator")),
    db: Session = Depends(get_db),
) -> StaffUserSummary:
    try:
        user = create_staff_user(
            db,
            username=payload.username,
            email=payload.email,
            full_name=payload.full_name,
            role=payload.role,
            password=payload.password,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=409,
            detail={"code": "USER_CONFLICT", "message": str(exc)},
        ) from exc

    record_activity(
        db,
        user_id=auth.user.id,
        username=auth.user.username,
        role=auth.user.role,
        action="admin.user_create",
        result="success",
        resource_type="staff_user",
        resource_id=user.username,
        detail=f"Created account '{user.username}' with role '{user.role}'.",
        ip_address=auth.client_ip,
    )
    return _serialize_user(user)


@admin_router.patch("/users/{user_id}", response_model=StaffUserSummary, summary="Update staff user role or active state")
def update_user(
    user_id: int,
    payload: UpdateStaffUserRequest,
    auth: AuthContext = Depends(require_roles("Administrator")),
    db: Session = Depends(get_db),
) -> StaffUserSummary:
    target = db.get(StaffUser, user_id)
    if target is None:
        raise HTTPException(
            status_code=404,
            detail={"code": "USER_NOT_FOUND", "message": f"Staff user {user_id} was not found."},
        )

    if target.id == auth.user.id and payload.is_active is False:
        raise HTTPException(
            status_code=400,
            detail={
                "code": "CANNOT_DISABLE_SELF",
                "message": "An administrator cannot deactivate their own active session.",
            },
        )
    if target.id == auth.user.id and payload.role is not None and payload.role != "Administrator":
        raise HTTPException(
            status_code=400,
            detail={
                "code": "CANNOT_DEMOTE_SELF",
                "message": "An administrator cannot remove their own Administrator role.",
            },
        )

    changes: list[str] = []
    if payload.full_name is not None:
        target.full_name = payload.full_name.strip()
        changes.append("full_name")
    if payload.role is not None and payload.role != target.role:
        changes.append(f"role:{target.role}->{payload.role}")
        target.role = payload.role
    if payload.is_active is not None and payload.is_active != target.is_active:
        target.is_active = payload.is_active
        changes.append(f"is_active={payload.is_active}")
        if not payload.is_active:
            now = datetime.now(timezone.utc)
            active_sessions = db.scalars(
                select(UserSession).where(
                    UserSession.user_id == target.id,
                    UserSession.revoked_at.is_(None),
                )
            ).all()
            for sess in active_sessions:
                sess.revoked_at = now
    if payload.reset_password is not None:
        target.password_hash = hash_password(payload.reset_password)
        changes.append("password_reset")

    record_activity(
        db,
        user_id=auth.user.id,
        username=auth.user.username,
        role=auth.user.role,
        action="admin.user_update",
        result="success",
        resource_type="staff_user",
        resource_id=target.username,
        detail=f"Updated '{target.username}' ({', '.join(changes) or 'no-op'}).",
        ip_address=auth.client_ip,
        commit=False,
    )
    db.commit()
    db.refresh(target)
    return _serialize_user(target)


@admin_router.get("/activity-logs", response_model=ActivityLogResponse, summary="List security and operational activity logs")
def list_activity_logs(
    action: str | None = Query(default=None, max_length=64),
    result: str | None = Query(default=None, max_length=24),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=200),
    _auth: AuthContext = Depends(require_roles("Administrator")),
    db: Session = Depends(get_db),
) -> ActivityLogResponse:
    stmt = select(ActivityLog)
    count_stmt = select(func.count(ActivityLog.id))
    if action and action != "all":
        stmt = stmt.where(ActivityLog.action == action)
        count_stmt = count_stmt.where(ActivityLog.action == action)
    if result and result != "all":
        stmt = stmt.where(ActivityLog.result == result)
        count_stmt = count_stmt.where(ActivityLog.result == result)

    total = db.scalar(count_stmt) or 0
    rows = db.scalars(
        stmt.order_by(ActivityLog.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()

    return ActivityLogResponse(
        total=int(total),
        page=page,
        page_size=page_size,
        items=[
            ActivityLogEntry(
                id=row.id,
                user_id=row.user_id,
                username=row.username,
                role=row.role,
                action=row.action,
                resource_type=row.resource_type,
                resource_id=row.resource_id,
                result=row.result,
                detail=row.detail,
                ip_address=row.ip_address,
                created_at=row.created_at,
            )
            for row in rows
        ],
    )
