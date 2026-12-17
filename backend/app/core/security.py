"""Argon2id password hashing, opaque token generation, and constant-time comparison."""

import hashlib
import hmac
import secrets
import threading

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError, VerifyMismatchError

# Explicitly configured Argon2id parameters suitable for interactive web logins.
_PASSWORD_HASHER = PasswordHasher(
    time_cost=3,
    memory_cost=65536,
    parallelism=4,
    hash_len=32,
    salt_len=16,
)

# Bound concurrent 64 MiB Argon2id allocations so 512 MB free containers avoid OOM spikes.
_ARGON2_SEMAPHORE = threading.BoundedSemaphore(2)

# Precomputed valid Argon2id hash used to equalize timing when a username is unknown.
_DUMMY_VERIFY_HASH = _PASSWORD_HASHER.hash("civic-atlas-constant-time-dummy-password-94827")


def hash_password(plain_password: str) -> str:
    """Hash a plaintext password using Argon2id with a random per-user salt."""
    if not plain_password or len(plain_password) < 8:
        raise ValueError("Password must be at least 8 characters long.")
    with _ARGON2_SEMAPHORE:
        return _PASSWORD_HASHER.hash(plain_password)


def verify_password(plain_password: str, stored_hash: str) -> bool:
    """Verify a plaintext password against an Argon2id hash in constant time."""
    if not plain_password or not stored_hash:
        return False
    try:
        with _ARGON2_SEMAPHORE:
            return bool(_PASSWORD_HASHER.verify(stored_hash, plain_password))
    except (VerifyMismatchError, VerificationError, InvalidHashError):
        return False


def dummy_password_verify(plain_password: str) -> None:
    """Run Argon2id verification against a dummy hash on unknown accounts to prevent timing leaks."""
    try:
        with _ARGON2_SEMAPHORE:
            _PASSWORD_HASHER.verify(_DUMMY_VERIFY_HASH, plain_password or "fallback")
    except Exception:
        pass


def needs_password_rehash(stored_hash: str) -> bool:
    """Indicate whether an existing Argon2id hash should be upgraded on login."""
    try:
        return _PASSWORD_HASHER.check_needs_rehash(stored_hash)
    except Exception:
        return False


def generate_session_token() -> str:
    """Generate a high-entropy opaque session identifier."""
    return secrets.token_urlsafe(32)


def generate_csrf_token() -> str:
    """Generate a cryptographically random double-submit CSRF token."""
    return secrets.token_urlsafe(24)


def hash_session_token(raw_token: str) -> str:
    """Hash raw session cookie token with SHA-256 before database lookup or storage."""
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def constant_time_equals(a: str | None, b: str | None) -> bool:
    """Constant-time equality check for CSRF tokens and sensitive identifiers."""
    if not a or not b:
        return False
    return hmac.compare_digest(a.encode("utf-8"), b.encode("utf-8"))
