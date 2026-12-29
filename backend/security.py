"""
Authentication, password hashing (scrypt), HS256 JWT, and RBAC dependencies.

Security notes (documented for hackathon transparency):
- Password hashing uses Python stdlib `hashlib.scrypt` (RFC 7914 memory-hard KDF)
  with a unique 16-byte random salt per user and constant-time comparison.
- JWT signing uses standard HS256 (HMAC-SHA256). The signing secret is read from
  `RESCUEPLATE_JWT_SECRET` (or generated randomly per process for local dev).
  Never commit production secrets or expose signing keys to frontend code.
- Every protected endpoint verifies both JWT signature/expiration AND the user's
  authoritative `role` and `status` loaded fresh from SQLAlchemy.
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import secrets
import time
from typing import Callable

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from backend.firebase_auth import verify_firebase_id_token
from backend.models import User, get_db

_JWT_SECRET_FILE = os.path.join(os.path.dirname(__file__), ".jwt_secret")
_CACHE_JWT_SECRET: str | None = None
JWT_ISSUER = "rescueplate-ai"
ACCESS_TOKEN_TTL_SECONDS = 60 * 60 * 8  # 8 hours

bearer_scheme = HTTPBearer(auto_error=False)


def _get_jwt_secret() -> bytes:
    """
    Use RESCUEPLATE_JWT_SECRET env var when configured.
    For local dev, persist a random key in backend/.jwt_secret (gitignored) so
    `uvicorn --reload` restarts do not unexpectedly log users out.
    """
    global _CACHE_JWT_SECRET
    env_secret = os.getenv("RESCUEPLATE_JWT_SECRET", "").strip()
    if env_secret:
        return env_secret.encode("utf-8")
    if _CACHE_JWT_SECRET:
        return _CACHE_JWT_SECRET.encode("utf-8")
    if os.path.exists(_JWT_SECRET_FILE):
        with open(_JWT_SECRET_FILE, "r", encoding="utf-8") as fh:
            stored = fh.read().strip()
            if stored:
                _CACHE_JWT_SECRET = stored
                return stored.encode("utf-8")
    generated = secrets.token_urlsafe(48)
    try:
        with open(_JWT_SECRET_FILE, "w", encoding="utf-8") as fh:
            fh.write(generated)
    except OSError:
        pass
    _CACHE_JWT_SECRET = generated
    return generated.encode("utf-8")


# -------------------- Password Hashing (scrypt) --------------------

def hash_password(plain_password: str) -> str:
    salt = os.urandom(16)
    dk = hashlib.scrypt(
        plain_password.encode("utf-8"),
        salt=salt,
        n=2**14,
        r=8,
        p=1,
        dklen=32,
    )
    return f"scrypt${base64.b64encode(salt).decode()}${base64.b64encode(dk).decode()}"


def verify_password(plain_password: str, stored_hash: str) -> bool:
    try:
        scheme, salt_b64, dk_b64 = stored_hash.split("$", 2)
        if scheme != "scrypt":
            return False
        salt = base64.b64decode(salt_b64.encode())
        expected_dk = base64.b64decode(dk_b64.encode())
        actual_dk = hashlib.scrypt(
            plain_password.encode("utf-8"),
            salt=salt,
            n=2**14,
            r=8,
            p=1,
            dklen=len(expected_dk),
        )
        return hmac.compare_digest(actual_dk, expected_dk)
    except Exception:
        return False


# -------------------- RFC 7519 HS256 JWT --------------------

def _b64url_encode(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def _b64url_decode(encoded: str) -> bytes:
    padding = "=" * (-len(encoded) % 4)
    return base64.urlsafe_b64decode((encoded + padding).encode("ascii"))


def create_access_token(user_id: str, role: str, ttl_seconds: int = ACCESS_TOKEN_TTL_SECONDS) -> str:
    now = int(time.time())
    header = {"alg": "HS256", "typ": "JWT"}
    payload = {
        "sub": user_id,
        "role": role,
        "iss": JWT_ISSUER,
        "iat": now,
        "exp": now + ttl_seconds,
        "jti": secrets.token_hex(8),
    }
    signing_input = (
        f"{_b64url_encode(json.dumps(header, separators=(',', ':')).encode())}."
        f"{_b64url_encode(json.dumps(payload, separators=(',', ':')).encode())}"
    )
    signature = hmac.new(_get_jwt_secret(), signing_input.encode("ascii"), hashlib.sha256).digest()
    return f"{signing_input}.{_b64url_encode(signature)}"


def decode_access_token(token: str) -> dict:
    try:
        parts = token.split(".")
        if len(parts) != 3:
            raise ValueError("Malformed token")
        header_b64, payload_b64, sig_b64 = parts
        signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
        expected_sig = hmac.new(_get_jwt_secret(), signing_input, hashlib.sha256).digest()
        actual_sig = _b64url_decode(sig_b64)
        if not hmac.compare_digest(expected_sig, actual_sig):
            raise ValueError("Invalid token signature")

        payload = json.loads(_b64url_decode(payload_b64).decode("utf-8"))
        if payload.get("iss") != JWT_ISSUER:
            raise ValueError("Invalid issuer")
        if int(payload.get("exp", 0)) < int(time.time()):
            raise ValueError("Token expired")
        if not payload.get("sub"):
            raise ValueError("Missing subject")
        return payload
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token.",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc


# -------------------- FastAPI RBAC Dependencies --------------------

def get_verified_firebase_token(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> dict:
    """Strict dependency requiring a valid Firebase ID token (used by /api/auth/firebase/register)."""
    if not credentials or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing Firebase ID token in Authorization header.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    decoded = verify_firebase_id_token(credentials.credentials)
    if not decoded or not decoded.get("uid"):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired Firebase ID token.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return decoded


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    if not credentials or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please sign in.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    token = credentials.credentials

    # 1. Verify Firebase ID token first (primary auth path)
    fb_claims = verify_firebase_id_token(token)
    if fb_claims and fb_claims.get("uid"):
        uid = fb_claims["uid"]
        user = db.query(User).filter(User.firebase_uid == uid).first()
        if not user and fb_claims.get("email"):
            # Safely auto-link an existing unbound SQLite account matching verified email
            email = str(fb_claims["email"]).strip().lower()
            candidate = db.query(User).filter(User.email == email).first()
            if candidate and not candidate.firebase_uid:
                candidate.firebase_uid = uid
                db.commit()
                db.refresh(candidate)
                user = candidate
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Firebase account is not linked to a RescuePlate profile. Complete registration first.",
            )
        if user.status != "ACTIVE":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Account is suspended. Contact platform administrator.",
            )
        return user

    # 2. Fallback: verify local HS256 JWT (preserves existing seeded RBAC accounts & tests)
    payload = decode_access_token(token)
    user = db.query(User).filter(User.id == payload["sub"]).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Account not found. Please sign in again.",
        )
    if user.status != "ACTIVE":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is suspended. Contact platform administrator.",
        )
    # Never trust frontend or stale JWT role — DB user.role is authoritative
    if payload.get("role") != user.role:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session role mismatch. Please sign in again.",
        )
    return user


def _require_role(expected_role: str) -> Callable:
    def _dependency(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role != expected_role:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied. {expected_role} role required.",
            )
        return current_user

    return _dependency


def require_donor() -> Callable:
    return _require_role("DONOR")


def require_receiver() -> Callable:
    return _require_role("RECEIVER")


def require_rider() -> Callable:
    return _require_role("RIDER")


def require_admin() -> Callable:
    return _require_role("ADMIN")
