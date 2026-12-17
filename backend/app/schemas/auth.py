"""Pydantic schemas for authentication, role-based permissions, user admin, and activity logs."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, field_validator

StaffRole = Literal["Administrator", "Municipal Assessor", "Auditor / Viewer"]

ALLOWED_ROLES: tuple[StaffRole, ...] = (
    "Administrator",
    "Municipal Assessor",
    "Auditor / Viewer",
)


class LoginRequest(BaseModel):
    identifier: str = Field(..., min_length=2, max_length=160, description="Username or staff email")
    password: str = Field(..., min_length=1, max_length=256)

    @field_validator("identifier")
    @classmethod
    def strip_identifier(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Username or email is required.")
        return cleaned


class AuthenticatedUser(BaseModel):
    id: int
    username: str
    email: str
    full_name: str
    role: StaffRole
    is_active: bool
    csrf_token: str
    permissions: list[str]
    session_expires_at: datetime | None = None
    last_login_at: datetime | None = None


class LogoutResponse(BaseModel):
    success: bool = True
    message: str


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(..., min_length=1, max_length=256)
    new_password: str = Field(..., min_length=10, max_length=256)


class StaffUserSummary(BaseModel):
    id: int
    username: str
    email: str
    full_name: str
    role: StaffRole
    is_active: bool
    created_at: datetime
    last_login_at: datetime | None = None


class StaffUserListResponse(BaseModel):
    items: list[StaffUserSummary]


class CreateStaffUserRequest(BaseModel):
    username: str = Field(..., min_length=3, max_length=64, pattern=r"^[a-zA-Z0-9._-]+$")
    email: str = Field(..., min_length=5, max_length=160)
    full_name: str = Field(..., min_length=2, max_length=120)
    role: StaffRole
    password: str = Field(..., min_length=10, max_length=256)

    @field_validator("username", "email")
    @classmethod
    def normalize_lower(cls, value: str) -> str:
        cleaned = value.strip().lower()
        if not cleaned:
            raise ValueError("Field cannot be blank.")
        return cleaned

    @field_validator("email")
    @classmethod
    def validate_email_shape(cls, value: str) -> str:
        if "@" not in value or "." not in value.split("@")[-1]:
            raise ValueError("Must be a valid staff email address.")
        return value


class UpdateStaffUserRequest(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    role: StaffRole | None = None
    is_active: bool | None = None
    reset_password: str | None = Field(default=None, min_length=10, max_length=256)


class ActivityLogEntry(BaseModel):
    id: int
    user_id: int | None
    username: str
    role: str | None
    action: str
    resource_type: str | None
    resource_id: str | None
    result: str
    detail: str | None
    ip_address: str | None
    created_at: datetime


class ActivityLogResponse(BaseModel):
    total: int
    page: int
    page_size: int
    items: list[ActivityLogEntry]
