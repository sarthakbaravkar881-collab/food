"""
Firebase Admin SDK initialization & ID token verification for RescuePlate AI.

Reads credentials strictly from environment variables (never hardcoded secrets):
1. FIREBASE_CREDENTIALS_PATH -> path to service-account JSON (default: backend/service-account.json if present)
2. OR FIREBASE_PROJECT_ID + FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY
"""

from __future__ import annotations

import logging
import os
from pathlib import Path

from dotenv import load_dotenv

logger = logging.getLogger(__name__)

# Load backend/.env if present (does not override already-set OS env vars)
_BACKEND_DIR = Path(__file__).resolve().parent
load_dotenv(_BACKEND_DIR / ".env", override=False)

_firebase_app = None
_firebase_init_error: str | None = None

try:
    import firebase_admin
    from firebase_admin import auth as fb_auth
    from firebase_admin import credentials
except ImportError:  # pragma: no cover
    firebase_admin = None
    fb_auth = None
    credentials = None


def init_firebase_admin() -> bool:
    """Initialize Firebase Admin SDK idempotently using environment credentials."""
    global _firebase_app, _firebase_init_error

    if firebase_admin is None:
        _firebase_init_error = "firebase-admin package is not installed."
        return False

    if firebase_admin._apps:
        _firebase_app = firebase_admin.get_app()
        return True

    cred_path_env = os.getenv("FIREBASE_CREDENTIALS_PATH", "").strip()
    default_path = _BACKEND_DIR / "service-account.json"
    resolved_path = None

    if cred_path_env:
        candidate = Path(cred_path_env)
        if not candidate.is_absolute():
            candidate = (_BACKEND_DIR.parent / cred_path_env).resolve()
        if candidate.exists():
            resolved_path = candidate
    elif default_path.exists():
        resolved_path = default_path

    try:
        if resolved_path is not None:
            cred = credentials.Certificate(str(resolved_path))
            _firebase_app = firebase_admin.initialize_app(cred)
            _firebase_init_error = None
            return True

        project_id = os.getenv("FIREBASE_PROJECT_ID", "").strip()
        client_email = os.getenv("FIREBASE_CLIENT_EMAIL", "").strip()
        private_key = os.getenv("FIREBASE_PRIVATE_KEY", "").replace("\\n", "\n").strip()

        if project_id and client_email and private_key:
            cred = credentials.Certificate(
                {
                    "type": "service_account",
                    "project_id": project_id,
                    "client_email": client_email,
                    "private_key": private_key,
                    "token_uri": "https://oauth2.googleapis.com/token",
                }
            )
            _firebase_app = firebase_admin.initialize_app(cred)
            _firebase_init_error = None
            return True

        _firebase_init_error = (
            "Firebase Admin credentials not configured. Set FIREBASE_CREDENTIALS_PATH "
            "or FIREBASE_PROJECT_ID / FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY."
        )
        return False
    except Exception as exc:
        _firebase_init_error = f"Failed to initialize Firebase Admin SDK: {exc}"
        logger.warning(_firebase_init_error)
        return False


def is_firebase_ready() -> bool:
    return init_firebase_admin()


def get_firebase_status() -> dict:
    ready = init_firebase_admin()
    return {
        "enabled": ready,
        "error": None if ready else _firebase_init_error,
    }


def verify_firebase_id_token(id_token: str) -> dict | None:
    """
    Verify a Firebase ID token.
    Returns decoded token dict (with 'uid', 'email', 'email_verified', ...) on success,
    or None if Firebase Admin is unavailable / token is invalid.
    """
    if not init_firebase_admin() or fb_auth is None:
        return None
    try:
        return fb_auth.verify_id_token(id_token, check_revoked=False)
    except Exception:
        return None


def get_public_web_config() -> dict:
    """
    Read public Firebase Web App config keys (VITE_FIREBASE_*) from frontend/.env.
    Never reads or returns service-account private keys.
    """
    from dotenv import dotenv_values

    frontend_env = _BACKEND_DIR.parent / "frontend" / ".env"
    vals = dotenv_values(frontend_env) if frontend_env.exists() else {}
    cfg = {
        "apiKey": vals.get("VITE_FIREBASE_API_KEY") or os.getenv("VITE_FIREBASE_API_KEY", ""),
        "authDomain": vals.get("VITE_FIREBASE_AUTH_DOMAIN") or os.getenv("VITE_FIREBASE_AUTH_DOMAIN", ""),
        "projectId": vals.get("VITE_FIREBASE_PROJECT_ID") or os.getenv("VITE_FIREBASE_PROJECT_ID", ""),
        "storageBucket": vals.get("VITE_FIREBASE_STORAGE_BUCKET") or os.getenv("VITE_FIREBASE_STORAGE_BUCKET", ""),
        "messagingSenderId": vals.get("VITE_FIREBASE_SENDER_ID") or os.getenv("VITE_FIREBASE_SENDER_ID", ""),
        "appId": vals.get("VITE_FIREBASE_APP_ID") or os.getenv("VITE_FIREBASE_APP_ID", ""),
        "measurementId": vals.get("VITE_FIREBASE_MEASUREMENT_ID") or os.getenv("VITE_FIREBASE_MEASUREMENT_ID", ""),
    }
    return {
        "configured": bool(cfg["apiKey"] and cfg["authDomain"] and cfg["projectId"] and cfg["appId"]),
        "config": cfg,
    }


def generate_password_reset_for_email(email: str) -> bool:
    """
    Generate a Firebase password reset link via Firebase Admin when account exists.
    Returns True if handled, False if Firebase Admin unavailable or user not found in Firebase.
    """
    if not init_firebase_admin() or fb_auth is None:
        return False
    try:
        fb_auth.generate_password_reset_link(email)
        return True
    except Exception:
        return False
