"""Safe administrative CLI for provisioning local CIVIC ATLAS staff accounts."""

import argparse
import getpass
import os
import sys

from sqlalchemy import func, select

from app.database.session import SessionLocal, init_db
from app.models.auth import StaffUser
from app.schemas.auth import ALLOWED_ROLES
from app.services.auth_service import create_staff_user


def _resolve_password(password_env: str | None) -> str:
    if password_env:
        val = os.getenv(password_env)
        if not val:
            raise SystemExit(f"Environment variable '{password_env}' is empty or unset.")
        return val

    p1 = getpass.getpass("Password (min 10 characters): ")
    p2 = getpass.getpass("Confirm password: ")
    if p1 != p2:
        raise SystemExit("Passwords do not match.")
    if len(p1) < 10:
        raise SystemExit("Password must be at least 10 characters long.")
    return p1


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="CIVIC ATLAS local staff provisioning CLI")
    sub = parser.add_subparsers(dest="command", required=True)

    for cmd_name, default_role in (("create-admin", "Administrator"), ("create-staff", "Municipal Assessor")):
        p = sub.add_parser(cmd_name, help=f"Create a local {default_role} account")
        p.add_argument("--username", required=True, help="Unique staff username (lowercase letters/digits/._-)")
        p.add_argument("--email", required=True, help="Staff email address")
        p.add_argument("--full-name", required=True, help="Staff full display name")
        if cmd_name == "create-staff":
            p.add_argument("--role", default=default_role, choices=ALLOWED_ROLES, help="RBAC role")
        p.add_argument(
            "--password-env",
            default=None,
            help="Optional environment variable name supplying the password non-interactively",
        )
        p.add_argument(
            "--if-missing",
            action="store_true",
            help="Exit cleanly without error if the username or email already exists",
        )

    args = parser.parse_args(argv)
    role = "Administrator" if args.command == "create-admin" else args.role

    init_db()
    with SessionLocal() as db:
        if args.if_missing:
            existing = db.scalar(
                select(StaffUser).where(
                    (func.lower(StaffUser.username) == args.username.strip().lower())
                    | (func.lower(StaffUser.email) == args.email.strip().lower())
                )
            )
            if existing is not None:
                print(
                    f"Skipped: account '{existing.username}' ({existing.email}) already exists with role '{existing.role}'."
                )
                return 0

        password = _resolve_password(args.password_env)
        try:
            user = create_staff_user(
                db,
                username=args.username,
                email=args.email,
                full_name=args.full_name,
                role=role,
                password=password,
            )
        except ValueError as exc:
            print(f"Error: {exc}", file=sys.stderr)
            return 1

    print(f"Created account '{user.username}' ({user.email}) with role '{user.role}'.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
