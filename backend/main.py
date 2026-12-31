"""
RescuePlate AI — Secure Role-Based FastAPI Backend (Indian Edition)

Four strictly isolated portals sharing only authorized donation & delivery data:
  - /api/donor/*     -> require_donor()
  - /api/receiver/*  -> require_receiver()
  - /api/rider/*     -> require_rider()
  - /api/admin/*     -> require_admin()

Auth:
  - /api/auth/login
  - /api/auth/register/donor
  - /api/auth/register/receiver
  - /api/auth/register/rider
  - (NO public admin registration)
  - /api/auth/me
  - /api/auth/logout

Run locally:
    python -m uvicorn backend.main:app --reload --port 8000
"""

from __future__ import annotations

import hmac
import json
import os
import random
import re
import secrets
import uuid
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal

from fastapi import APIRouter, Depends, FastAPI, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import update
from sqlalchemy.orm import Session

from backend import models, seed
from backend.algorithms import forecast_food_demand, match_ngos
from backend.data import FORECAST_PROFILES
from backend.firebase_auth import (
    generate_password_reset_for_email,
    get_firebase_status,
    get_public_web_config,
    init_firebase_admin,
)
from backend.models import ActivityLog, Donation, NewsletterLead, Notification, User, WalkthroughLead, get_db
from backend.security import (
    create_access_token,
    get_current_user,
    get_verified_firebase_token,
    hash_password,
    require_admin,
    require_donor,
    require_receiver,
    require_rider,
    verify_password,
)

ROOT_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIR = ROOT_DIR / "frontend"
EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]{2,}$")


def _utcnow() -> str:
    return datetime.now(timezone.utc).isoformat()


def _check_email(value: str) -> str:
    cleaned = value.strip().lower()
    if not EMAIL_RE.match(cleaned):
        raise ValueError("Please enter a valid email address.")
    return cleaned


def _check_phone(value: str) -> str:
    digits = re.sub(r"\D", "", value)
    if len(digits) < 10:
        raise ValueError("Please enter a valid phone number (at least 10 digits).")
    return value.strip()


def _new_don_id(db: Session) -> str:
    for _ in range(30):
        cid = f"RP-{random.randint(2050, 9999)}"
        if not db.query(Donation.id).filter(Donation.id == cid).first():
            return cid
    return f"RP-{int(datetime.now(timezone.utc).timestamp()) % 100000}"


def _notify(db: Session, user_id: str, role: str, title: str, body: str, link_path: str = "") -> None:
    db.add(
        Notification(
            id=f"N-{uuid.uuid4().hex[:10]}",
            user_id=user_id,
            role=role,
            title=title,
            body=body,
            link_path=link_path,
            is_read=False,
            created_at=_utcnow(),
        )
    )


def _log_activity(db: Session, actor_id: str | None, role: str, title: str, desc: str) -> None:
    db.add(ActivityLog(actor_user_id=actor_id, role=role, title=title, description=desc, created_at=_utcnow()))


def _resolve_dish_image(title: str | None, category: str | None, image_url: str | None = None) -> str:
    """Return a proper Indian dish photograph matching the dish name/category (never generic veggies)."""
    custom = (image_url or "").strip()
    if custom and (custom.startswith("/assets/") or custom.startswith("https://") or custom.startswith("http://")):
        return custom
    t = f"{title or ''} {category or ''}".lower()
    if any(k in t for k in ("biryani", "hyderabadi", "dum", "tehri")):
        return "/assets/dish-biryani.jpg"
    if any(k in t for k in ("dosa", "idli", "vada", "sambar", "uttapam", "pongal", "upma", "chutney", "appam", "tiffin")):
        return "/assets/dish-dosa-tiffin.jpg"
    if any(k in t for k in ("samosa", "jalebi", "gulab", "jamun", "laddu", "halwa", "dhokla", "poha", "sweet", "snack", "mithai", "pakora", "kachori", "barfi", "kheer")):
        return "/assets/dish-sweets-snacks.jpg"
    if any(k in t for k in ("rajma", "chawal", "khichdi", "pulao", "curd rice", "lemon rice", "bisi bele", "fried rice", "jeera rice")):
        return "/assets/dish-pulao-khichdi.jpg"
    if any(k in t for k in ("paneer", "dal", "naan", "roti", "chapati", "paratha", "chole", "sabzi", "thali", "curry", "butter", "kadai", "malai", "kofta", "pav", "bhaji")):
        return "/assets/dish-north-thali.jpg"
    cat_map = {
        "South Indian Tiffin": "/assets/dish-dosa-tiffin.jpg",
        "Biryani & Rice": "/assets/dish-biryani.jpg",
        "Sweets & Snacks": "/assets/dish-sweets-snacks.jpg",
        "North Indian Thali": "/assets/dish-north-thali.jpg",
    }
    return cat_map.get(category or "", "/assets/dish-north-thali.jpg")


def _serialize_donation(d: Donation, db: Session, view_as: str, assigned_to_viewer: bool = False) -> dict:
    """
    Minimum-necessary field serialization based on role & relationship.
    Prevents exposing private contact phone/email to unauthorized users.
    """
    donor = db.query(User).filter(User.id == d.donor_id).first()
    receiver = db.query(User).filter(User.id == d.receiver_id).first() if d.receiver_id else None
    rider = db.query(User).filter(User.id == d.rider_id).first() if d.rider_id else None

    base = {
        "id": d.id,
        "parent_donation_id": d.parent_donation_id,
        "title": d.title,
        "category": d.category,
        "image_url": _resolve_dish_image(d.title, d.category, getattr(d, "image_url", "")),
        "quantity_kg": d.quantity_kg,
        "portions": d.portions,
        "storage_required": d.storage_required,
        "temp_c": d.temp_c,
        "pickup_window": d.pickup_window,
        "expires_in_minutes": d.expires_in_minutes,
        "urgency": d.urgency,
        "dietary_tags": json.loads(d.dietary_tags or "[]"),
        "status": d.status,
        "golden_hour": bool(d.golden_hour),
        "is_flagged": bool(d.is_flagged),
        "flag_reason": d.flag_reason or "",
        "review_note": d.review_note or "",
        "pickup_temp_c": d.pickup_temp_c,
        "delivery_temp_c": d.delivery_temp_c,
        "delivery_verified": bool(d.delivery_verified),
        "receipt_note": d.receipt_note or "",
        "distance_km": d.distance_km,
        "donor_org": donor.organization_name if donor else "Kitchen Partner",
        "receiver_org": receiver.organization_name if receiver else None,
        "rider_name": rider.name if rider else None,
        "created_at": d.created_at,
        "updated_at": d.updated_at,
    }

    live_loc = (
        {
            "lat": round(float(d.rider_lat), 6),
            "lng": round(float(d.rider_lng), 6),
            "updated_at": d.rider_location_updated_at,
        }
        if d.rider_lat is not None and d.rider_lng is not None
        else None
    )

    pickup_coords = (
        {"lat": round(float(d.pickup_lat), 6), "lng": round(float(d.pickup_lng), 6)}
        if d.pickup_lat is not None and d.pickup_lng is not None
        else None
    )
    dropoff_addr = (d.dropoff_address or "").strip() or (receiver.address if receiver else "")
    dropoff_coords = (
        {"lat": round(float(d.dropoff_lat), 6), "lng": round(float(d.dropoff_lng), 6)}
        if d.dropoff_lat is not None and d.dropoff_lng is not None
        else None
    )

    if view_as == "DONOR":
        base["pickup_address"] = d.pickup_address
        if pickup_coords:
            base["pickup_coords"] = pickup_coords
        if receiver:
            base["assigned_ngo"] = {"name": receiver.organization_name, "operating_hours": receiver.operating_hours}
            if d.status in ("CLAIMED", "RIDER_ASSIGNED", "PICKED_UP", "IN_TRANSIT", "DELIVERED"):
                base["dropoff_address"] = dropoff_addr
                base["dropoff_area"] = ", ".join([p.strip() for p in (dropoff_addr or "Bengaluru").split(",")[-2:] if p.strip()]) or "Bengaluru"
                if dropoff_coords:
                    base["dropoff_coords"] = dropoff_coords
        if rider:
            base["assigned_rider"] = {"name": rider.name, "vehicle_type": rider.vehicle_type}
        if d.rider_id:
            base["live_location"] = live_loc
    elif view_as == "RECEIVER":
        # Show donor pickup address, phone, rider details & live GPS ONLY after authorized claim
        if assigned_to_viewer:
            base["pickup_address"] = d.pickup_address
            base["dropoff_address"] = dropoff_addr
            if pickup_coords:
                base["pickup_coords"] = pickup_coords
            if dropoff_coords:
                base["dropoff_coords"] = dropoff_coords
            if d.delivery_code and d.status in ("CLAIMED", "RIDER_ASSIGNED", "PICKED_UP", "IN_TRANSIT"):
                base["delivery_code"] = d.delivery_code
            if donor:
                base["donor_contact"] = {"name": donor.name, "phone": donor.phone}
            if rider:
                rider_done_count = (
                    db.query(Donation)
                    .filter(Donation.rider_id == rider.id, Donation.status == "DELIVERED")
                    .count()
                )
                rider_area = ", ".join([p.strip() for p in (rider.address or "Bengaluru").split(",")[-2:] if p.strip()]) or "Bengaluru"
                base["assigned_rider"] = {
                    "name": rider.name,
                    "vehicle_type": rider.vehicle_type or "Delivery Partner",
                    "phone": rider.phone or "",
                    "availability": rider.availability or "AVAILABLE",
                    "area": rider_area,
                    "completed_deliveries": rider_done_count,
                }
            if d.rider_id:
                base["live_location"] = live_loc
    elif view_as == "RIDER":
        # Show pickup/delivery addresses, contacts & live GPS ONLY once assigned to this rider
        base["pickup_area"] = (d.pickup_address or "Bengaluru").split(",")[-2].strip() if "," in (d.pickup_address or "") else "Bengaluru"
        base["dropoff_area"] = (dropoff_addr or "Bengaluru").split(",")[-2].strip() if "," in (dropoff_addr or "") else "Bengaluru"
        if assigned_to_viewer:
            base["pickup_address"] = d.pickup_address
            base["dropoff_address"] = dropoff_addr
            if pickup_coords:
                base["pickup_coords"] = pickup_coords
            if dropoff_coords:
                base["dropoff_coords"] = dropoff_coords
            base["live_location"] = live_loc
            if donor:
                base["donor_contact"] = {"name": donor.name, "org": donor.organization_name, "phone": donor.phone}
            if receiver:
                base["receiver_contact"] = {"name": receiver.name, "org": receiver.organization_name, "phone": receiver.phone}
    elif view_as == "ADMIN":
        base["donor_id"] = d.donor_id
        base["receiver_id"] = d.receiver_id
        base["rider_id"] = d.rider_id
        base["pickup_address"] = d.pickup_address
        base["dropoff_address"] = dropoff_addr
        if pickup_coords:
            base["pickup_coords"] = pickup_coords
        if dropoff_coords:
            base["dropoff_coords"] = dropoff_coords
        base["live_location"] = live_loc

    return base


def _ngo_user_to_match_dict(u: User) -> dict:
    return {
        "id": u.id,
        "name": u.organization_name or u.name,
        "neighborhood": u.address or "Bengaluru",
        "distance_km": float(u.distance_km or 2.5),
        "capacity_total": max(1, round(float(u.capacity_kg or 100))),
        "capacity_used": round(float(u.capacity_used_kg or 0)),
        "storage_types": json.loads(u.storage_capabilities or '["Ambient"]'),
        "open_hours": u.operating_hours or "09:00 – 21:00",
        "open_hour_num": float(u.open_hour_num or 9.0),
        "close_hour_num": float(u.close_hour_num or 21.0),
        "pickup_availability": "paused" if u.status != "ACTIVE" else ("immediate" if u.availability == "AVAILABLE" else "scheduled"),
        "dietary_focus": json.loads(u.dietary_focus or '["Pure Veg"]'),
        "contact": u.name,
    }


@asynccontextmanager
async def lifespan(_app: FastAPI):
    models.create_tables()
    seed.seed_all(reset=False)
    init_firebase_admin()
    yield


app = FastAPI(
    title="RescuePlate AI — RBAC Multi-Portal API",
    description="Role-isolated portals (DONOR, RECEIVER, RIDER, ADMIN) with SQLAlchemy, scrypt hashing, and HS256 JWT.",
    version="3.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# -------------------- Pydantic Schemas --------------------

class LoginRequest(BaseModel):
    email: str
    password: str = Field(min_length=1)
    expected_role: str | None = None

    @field_validator("email")
    @classmethod
    def valid_email(cls, v: str) -> str:
        return _check_email(v)


class DonorRegisterRequest(BaseModel):
    organization_name: str = Field(min_length=2, max_length=140)
    name: str = Field(min_length=2, max_length=120)
    email: str
    phone: str
    organization_type: str = Field(min_length=2, max_length=80)
    address: str = Field(min_length=5, max_length=240)
    password: str = Field(min_length=8, max_length=128)
    confirm_password: str = Field(min_length=8, max_length=128)

    @field_validator("email")
    @classmethod
    def v_email(cls, v: str) -> str:
        return _check_email(v)

    @field_validator("phone")
    @classmethod
    def v_phone(cls, v: str) -> str:
        return _check_phone(v)


class ReceiverRegisterRequest(BaseModel):
    organization_name: str = Field(min_length=2, max_length=140)
    name: str = Field(min_length=2, max_length=120)
    email: str
    phone: str
    address: str = Field(min_length=5, max_length=240)
    capacity_kg: float = Field(gt=0, le=5000)
    storage_capabilities: list[str] = Field(min_length=1)
    operating_hours: str = Field(min_length=3, max_length=60)
    password: str = Field(min_length=8, max_length=128)
    confirm_password: str = Field(min_length=8, max_length=128)

    @field_validator("email")
    @classmethod
    def v_email(cls, v: str) -> str:
        return _check_email(v)

    @field_validator("phone")
    @classmethod
    def v_phone(cls, v: str) -> str:
        return _check_phone(v)


class RiderRegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: str
    phone: str
    address: str = Field(min_length=5, max_length=240)
    vehicle_type: str = Field(min_length=2, max_length=60)
    availability: Literal["AVAILABLE", "OFFLINE"] = "AVAILABLE"
    password: str = Field(min_length=8, max_length=128)
    confirm_password: str = Field(min_length=8, max_length=128)

    @field_validator("email")
    @classmethod
    def v_email(cls, v: str) -> str:
        return _check_email(v)

    @field_validator("phone")
    @classmethod
    def v_phone(cls, v: str) -> str:
        return _check_phone(v)


class DonationCreateRequest(BaseModel):
    title: str = Field(min_length=2, max_length=160)
    category: str = Field(default="South Indian Tiffin")
    image_url: str | None = Field(default=None, max_length=400)
    quantity_kg: float = Field(gt=0, le=1000)
    portions: int = Field(ge=1, le=2000)
    storage_required: Literal["Ambient", "Refrigerated", "Hot-Held", "Frozen"] = "Hot-Held"
    temp_c: float = Field(ge=-30, le=100, default=58.0)
    pickup_address: str | None = None
    pickup_lat: float | None = Field(default=None, ge=-90.0, le=90.0)
    pickup_lng: float | None = Field(default=None, ge=-180.0, le=180.0)
    pickup_window: str = Field(min_length=2, max_length=80)
    expires_in_minutes: int = Field(ge=1, le=720, default=60)
    urgency: Literal["Normal", "Soon"] = "Normal"
    dietary_tags: list[str] = Field(default_factory=lambda: ["Pure Veg"])


class DonationUpdateRequest(BaseModel):
    title: str | None = None
    category: str | None = None
    quantity_kg: float | None = Field(default=None, gt=0, le=1000)
    portions: int | None = Field(default=None, ge=1, le=2000)
    storage_required: Literal["Ambient", "Refrigerated", "Hot-Held", "Frozen"] | None = None
    pickup_window: str | None = None
    expires_in_minutes: int | None = Field(default=None, ge=15, le=720)
    urgency: Literal["Normal", "Soon"] | None = None
    golden_hour: bool | None = None
    dietary_tags: list[str] | None = None


class ForecastRequest(BaseModel):
    profile_id: str = "annapurna-udupi"
    expected_attendance: int = Field(ge=10, le=2000, default=180)
    day_of_week: str = "Friday"
    safety_buffer_pct: float = Field(ge=0.0, le=20.0, default=5.0)
    weather: Literal["Normal", "Monsoon", "Summer", "Rainy", "Hot"] = "Normal"


class MatchRequest(BaseModel):
    quantity_portions: int = Field(ge=1, le=500, default=32)
    storage_required: Literal["Ambient", "Refrigerated", "Hot-Held", "Frozen"] = "Refrigerated"
    expires_in_minutes: int = Field(ge=15, le=720, default=90)
    pickup_time: str = "18:30"
    dietary_tags: list[str] = Field(default_factory=lambda: ["Pure Veg"])
    max_distance_km: float = Field(ge=1.0, le=50.0, default=12.0)


class DeliveryStatusUpdate(BaseModel):
    status: Literal["PICKED_UP", "IN_TRANSIT", "DELIVERED", "CLAIMED"]
    temp_c: float | None = Field(default=None, ge=-30, le=100)
    delivery_code: str | None = Field(default=None, max_length=12)


class RiderLocationUpdate(BaseModel):
    lat: float = Field(ge=-90.0, le=90.0)
    lng: float = Field(ge=-180.0, le=180.0)


class ConfirmReceiptRequest(BaseModel):
    temp_c: float = Field(ge=-30, le=100)
    note: str = Field(default="", max_length=240)


class AdminReviewRequest(BaseModel):
    decision: Literal["approve", "reject"]
    note: str = Field(default="", max_length=240)


class AdminUserStatusRequest(BaseModel):
    status: Literal["ACTIVE", "SUSPENDED"]


class ProfileUpdateRequest(BaseModel):
    name: str | None = None
    phone: str | None = None
    address: str | None = None
    organization_name: str | None = None
    organization_type: str | None = None
    capacity_kg: float | None = Field(default=None, gt=0, le=5000)
    storage_capabilities: list[str] | None = None
    operating_hours: str | None = None
    dietary_focus: list[str] | None = None
    vehicle_type: str | None = None
    availability: Literal["AVAILABLE", "BUSY", "OFFLINE"] | None = None


class WalkthroughRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    org: str = Field(min_length=2, max_length=120)
    email: str
    note: str = ""

    @field_validator("email")
    @classmethod
    def v_email(cls, v: str) -> str:
        return _check_email(v)


class NewsletterRequest(BaseModel):
    email: str

    @field_validator("email")
    @classmethod
    def v_email(cls, v: str) -> str:
        return _check_email(v)


# -------------------- Auth Router --------------------

auth_router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def _issue_auth_response(user: User) -> dict:
    token = create_access_token(user.id, user.role)
    portal_home = {
        "DONOR": "/donor/dashboard",
        "RECEIVER": "/receiver/dashboard",
        "RIDER": "/rider/dashboard",
        "ADMIN": "/admin/dashboard",
    }[user.role]
    return {
        "access_token": token,
        "token_type": "bearer",
        "redirect_url": portal_home,
        "user": user.to_safe_dict(),
    }


class FirebaseRegisterRequest(BaseModel):
    role: str = Field(default="DONOR")
    name: str = Field(min_length=2, max_length=120)
    phone: str = Field(default="")
    address: str = Field(default="")
    organization_name: str = Field(default="")
    organization_type: str = Field(default="")
    capacity_kg: float = Field(default=80.0, ge=0, le=5000)
    storage_capabilities: list[str] = Field(default_factory=lambda: ["Ambient", "Refrigerated"])
    operating_hours: str = Field(default="09:00 – 21:00")
    vehicle_type: str = Field(default="Electric Scooter")
    availability: Literal["AVAILABLE", "OFFLINE"] = "AVAILABLE"


@auth_router.post("/firebase/register", status_code=201)
def firebase_register(
    payload: FirebaseRegisterRequest,
    fb_claims: dict = Depends(get_verified_firebase_token),
    db: Session = Depends(get_db),
) -> dict:
    """
    Connect a verified Firebase UID to a RescuePlate SQLite user profile.
    - Blocks public ADMIN registration (403 Forbidden).
    - Safe & idempotent on repeated registration calls.
    - Links existing email records only when firebase_uid is unset; rejects conflicts (409).
    """
    requested_role = payload.role.strip().upper()
    if requested_role == "ADMIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Public Admin registration is not permitted.",
        )
    if requested_role not in ("DONOR", "RECEIVER", "RIDER"):
        raise HTTPException(status_code=400, detail="Role must be DONOR, RECEIVER, or RIDER.")

    uid = fb_claims["uid"]
    email = (fb_claims.get("email") or "").strip().lower()
    if not email:
        raise HTTPException(status_code=400, detail="Firebase ID token is missing an email claim.")

    # 1. Repeated registration with same Firebase UID -> return existing profile safely
    existing_by_uid = db.query(User).filter(User.firebase_uid == uid).first()
    if existing_by_uid:
        return {"status": "already_linked", "user": existing_by_uid.to_safe_dict()}

    # 2. Existing SQLite user with matching email -> link safely if unbound, reject if owned by another UID
    existing_by_email = db.query(User).filter(User.email == email).first()
    if existing_by_email:
        if existing_by_email.firebase_uid and existing_by_email.firebase_uid != uid:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This email is already linked to a different Firebase identity.",
            )
        existing_by_email.firebase_uid = uid
        db.commit()
        db.refresh(existing_by_email)
        return {"status": "linked_existing", "user": existing_by_email.to_safe_dict()}

    # 3. Create new profile (password stored as random non-reversible scrypt sentinel; auth handled by Firebase)
    user = User(
        id=f"usr-{requested_role.lower()}-{uuid.uuid4().hex[:8]}",
        firebase_uid=uid,
        name=payload.name.strip(),
        email=email,
        password_hash=hash_password(uuid.uuid4().hex + uuid.uuid4().hex),
        phone=payload.phone.strip(),
        address=payload.address.strip(),
        role=requested_role,
        status="ACTIVE",
        organization_name=payload.organization_name.strip(),
        organization_type=payload.organization_type.strip(),
        capacity_kg=float(payload.capacity_kg) if requested_role == "RECEIVER" else 0.0,
        capacity_used_kg=0.0,
        storage_capabilities=json.dumps(payload.storage_capabilities) if requested_role == "RECEIVER" else "[]",
        operating_hours=payload.operating_hours.strip() if requested_role == "RECEIVER" else "",
        dietary_focus=json.dumps(["Pure Veg"]) if requested_role == "RECEIVER" else "[]",
        vehicle_type=payload.vehicle_type.strip() if requested_role == "RIDER" else "",
        availability=payload.availability if requested_role == "RIDER" else "AVAILABLE",
    )
    db.add(user)
    _log_activity(db, user.id, requested_role, f"Firebase user registered: {user.name}", email)
    for admin in db.query(User).filter(User.role == "ADMIN").all():
        _notify(db, admin.id, "ADMIN", f"New {requested_role.title()} registered", f"{user.name} ({email}) joined via Firebase Auth.", "/admin/users")
    db.commit()
    db.refresh(user)
    return {"status": "created", "user": user.to_safe_dict()}


class AdminAccessCodeRequest(BaseModel):
    code: str = Field(min_length=1, max_length=128)


@auth_router.post("/admin-access/verify")
def verify_admin_access_code(payload: AdminAccessCodeRequest) -> dict:
    """
    Server-side gate to reveal the Admin Portal login option on /login.
    Read from RESCUEPLATE_ADMIN_ACCESS_CODE env var (default configured for demo).
    Never expose the access code in frontend HTML or JavaScript.
    """
    expected = os.getenv("RESCUEPLATE_ADMIN_ACCESS_CODE", "Saru$#00")
    if not hmac.compare_digest(payload.code, expected):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid access code.",
        )
    return {"unlocked": True, "login_url": "/admin/login"}


@auth_router.get("/firebase-config")
def firebase_web_config() -> dict:
    """Serve ONLY public Firebase Web App config keys (never service-account secrets)."""
    return get_public_web_config()


@auth_router.get("/maps-config")
def google_maps_config() -> dict:
    """Serve ONLY the HTTP-referrer-restricted browser Maps JavaScript API key."""
    key = os.getenv("GOOGLE_MAPS_API_KEY", "").strip()
    return {
        "configured": bool(key),
        "apiKey": key,
    }


class ForgotPasswordRequest(BaseModel):
    email: str

    @field_validator("email")
    @classmethod
    def v_email(cls, v: str) -> str:
        return _check_email(v)


@auth_router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest) -> dict:
    """
    Initiate password reset safely without enumerating whether an email exists.
    When Firebase Admin is enabled and the account exists in Firebase Auth, generates a reset flow.
    """
    generate_password_reset_for_email(payload.email)
    return {
        "status": "ok",
        "message": "If an account exists for this email, a password reset link has been triggered via Firebase Authentication.",
    }


class FirebaseGoogleAuthRequest(BaseModel):
    expected_role: Literal["DONOR", "RECEIVER", "RIDER", "ADMIN"] = "DONOR"
    auto_create: bool = True


@auth_router.post("/firebase/google")
def firebase_google_auth(
    payload: FirebaseGoogleAuthRequest,
    fb_claims: dict = Depends(get_verified_firebase_token),
    db: Session = Depends(get_db),
) -> dict:
    """
    Authenticate or register via a verified Firebase Google Sign-In ID token.
    - Existing user (by firebase_uid or unbound email): verifies role & ACTIVE status.
    - New Google user on DONOR/RECEIVER/RIDER portal: creates profile automatically.
    - New Google user on ADMIN portal: strictly rejected (403 Forbidden).
    """
    uid = fb_claims["uid"]
    email = (fb_claims.get("email") or "").strip().lower()
    display_name = (fb_claims.get("name") or email.split("@")[0] or "User").strip()
    if not email:
        raise HTTPException(status_code=400, detail="Google account did not provide an email address.")

    user = db.query(User).filter(User.firebase_uid == uid).first()

    if not user:
        by_email = db.query(User).filter(User.email == email).first()
        if by_email:
            if by_email.firebase_uid and by_email.firebase_uid != uid:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="This email is already linked to a different Firebase account.",
                )
            by_email.firebase_uid = uid
            db.commit()
            db.refresh(by_email)
            user = by_email

    if user:
        if user.status != "ACTIVE":
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Your account is suspended. Contact platform admin.")
        if payload.expected_role and user.role != payload.expected_role:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"This Google account belongs to the {user.role.title()} Portal. Please sign in from /{user.role.lower()}/login.",
            )
        return _issue_auth_response(user)

    # New user: block public ADMIN creation!
    if payload.expected_role == "ADMIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="No authorized Admin account exists for this Google email.",
        )
    if not payload.auto_create:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Account not found. Please register first.")

    role = payload.expected_role  # strictly DONOR, RECEIVER, or RIDER
    user = User(
        id=f"usr-{role.lower()}-{uuid.uuid4().hex[:8]}",
        firebase_uid=uid,
        name=display_name,
        email=email,
        password_hash=hash_password(uuid.uuid4().hex + uuid.uuid4().hex),
        phone="",
        address="Bengaluru",
        role=role,
        status="ACTIVE",
        organization_name=display_name if role in ("DONOR", "RECEIVER") else "",
        organization_type="Restaurant" if role == "DONOR" else ("NGO / Orphanage" if role == "RECEIVER" else ""),
        capacity_kg=80.0 if role == "RECEIVER" else 0.0,
        capacity_used_kg=0.0,
        storage_capabilities=json.dumps(["Ambient", "Refrigerated"]) if role == "RECEIVER" else "[]",
        operating_hours="09:00 – 21:00" if role == "RECEIVER" else "",
        dietary_focus=json.dumps(["Pure Veg"]) if role == "RECEIVER" else "[]",
        vehicle_type="Electric Scooter" if role == "RIDER" else "",
        availability="AVAILABLE",
    )
    db.add(user)
    _log_activity(db, user.id, role, f"New {role.title()} signed in with Google", email)
    for admin in db.query(User).filter(User.role == "ADMIN").all():
        _notify(db, admin.id, "ADMIN", f"New {role.title()} via Google", f"{display_name} ({email}) joined.", "/admin/users")
    db.commit()
    db.refresh(user)
    return _issue_auth_response(user)


def _normalize_phone_digits(raw: str) -> str:
    return re.sub(r"\D", "", raw or "")


def _find_user_by_phone(db: Session, phone_number: str) -> User | None:
    target_digits = _normalize_phone_digits(phone_number)
    if len(target_digits) < 10:
        return None
    target_last10 = target_digits[-10:]
    matches: list[User] = []
    for candidate in db.query(User).filter(User.phone != "").all():
        cand_digits = _normalize_phone_digits(candidate.phone)
        if not cand_digits:
            continue
        if cand_digits == target_digits or (len(cand_digits) >= 10 and cand_digits[-10:] == target_last10):
            matches.append(candidate)
    if len(matches) > 1:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Multiple accounts share this mobile number. Please sign in with email or Google first.",
        )
    return matches[0] if matches else None


class FirebasePhoneAuthRequest(BaseModel):
    expected_role: Literal["DONOR", "RECEIVER", "RIDER", "ADMIN"] = "DONOR"
    auto_create: bool = True
    name: str | None = Field(default=None, max_length=120)


@auth_router.post("/firebase/phone")
def firebase_phone_auth(
    payload: FirebasePhoneAuthRequest,
    fb_claims: dict = Depends(get_verified_firebase_token),
    db: Session = Depends(get_db),
) -> dict:
    """
    Authenticate or register via a verified Firebase Phone OTP ID token.
    - Existing user (by firebase_uid or unbound normalized phone): verifies role & ACTIVE status.
    - New phone user on DONOR/RECEIVER/RIDER portal: creates profile automatically.
    - New phone user on ADMIN portal: strictly rejected (403 Forbidden).
    """
    uid = fb_claims["uid"]
    phone_number = (fb_claims.get("phone_number") or "").strip()
    if not phone_number:
        raise HTTPException(status_code=400, detail="Firebase ID token is missing a verified mobile number.")

    user = db.query(User).filter(User.firebase_uid == uid).first()

    if not user:
        by_phone = _find_user_by_phone(db, phone_number)
        if by_phone:
            if by_phone.firebase_uid and by_phone.firebase_uid != uid:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="This mobile number is already linked to a different Firebase account.",
                )
            by_phone.firebase_uid = uid
            db.commit()
            db.refresh(by_phone)
            user = by_phone

    if user:
        if user.status != "ACTIVE":
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Your account is suspended. Contact platform admin.")
        if payload.expected_role and user.role != payload.expected_role:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"This mobile number belongs to the {user.role.title()} Portal. Please sign in from /{user.role.lower()}/login.",
            )
        return _issue_auth_response(user)

    # New user: block public ADMIN creation!
    if payload.expected_role == "ADMIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="No authorized Admin account exists for this mobile number.",
        )
    if not payload.auto_create:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Account not found. Please register first.")

    role = payload.expected_role  # strictly DONOR, RECEIVER, or RIDER
    digits = _normalize_phone_digits(phone_number)
    last4 = digits[-4:] if len(digits) >= 4 else digits
    display_name = (payload.name or "").strip() or f"Mobile Partner ({last4})"
    synth_email = f"phone_{digits}@phone.rescueplate.local"
    if db.query(User).filter(User.email == synth_email).first():
        synth_email = f"phone_{digits}_{uuid.uuid4().hex[:6]}@phone.rescueplate.local"

    user = User(
        id=f"usr-{role.lower()}-{uuid.uuid4().hex[:8]}",
        firebase_uid=uid,
        name=display_name,
        email=synth_email,
        password_hash=hash_password(uuid.uuid4().hex + uuid.uuid4().hex),
        phone=phone_number,
        address="Bengaluru",
        role=role,
        status="ACTIVE",
        organization_name=display_name if role in ("DONOR", "RECEIVER") else "",
        organization_type="Restaurant" if role == "DONOR" else ("NGO / Orphanage" if role == "RECEIVER" else ""),
        capacity_kg=80.0 if role == "RECEIVER" else 0.0,
        capacity_used_kg=0.0,
        storage_capabilities=json.dumps(["Ambient", "Refrigerated"]) if role == "RECEIVER" else "[]",
        operating_hours="09:00 – 21:00" if role == "RECEIVER" else "",
        dietary_focus=json.dumps(["Pure Veg"]) if role == "RECEIVER" else "[]",
        vehicle_type="Electric Scooter" if role == "RIDER" else "",
        availability="AVAILABLE",
    )
    db.add(user)
    _log_activity(db, user.id, role, f"New {role.title()} signed in with mobile number", phone_number)
    for admin in db.query(User).filter(User.role == "ADMIN").all():
        _notify(db, admin.id, "ADMIN", f"New {role.title()} via Mobile OTP", f"{display_name} ({phone_number}) joined.", "/admin/users")
    db.commit()
    db.refresh(user)
    return _issue_auth_response(user)


@auth_router.post("/login")
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> dict:
    user = db.query(User).filter(User.email == payload.email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password.")
    if user.status != "ACTIVE":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Your account is suspended. Contact platform admin.")
    if payload.expected_role and user.role != payload.expected_role.upper():
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"This account belongs to the {user.role.title()} Portal. Please sign in from the {user.role.title()} login page.",
        )
    return _issue_auth_response(user)


@auth_router.post("/register/donor", status_code=201)
def register_donor(payload: DonorRegisterRequest, db: Session = Depends(get_db)) -> dict:
    if payload.password != payload.confirm_password:
        raise HTTPException(status_code=400, detail="Passwords do not match.")
    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(status_code=409, detail="An account with this email already exists.")

    # Role is ALWAYS forced server-side to DONOR
    user = User(
        id=f"usr-donor-{uuid.uuid4().hex[:8]}",
        name=payload.name.strip(),
        email=payload.email,
        password_hash=hash_password(payload.password),
        phone=payload.phone,
        address=payload.address.strip(),
        role="DONOR",
        status="ACTIVE",
        organization_name=payload.organization_name.strip(),
        organization_type=payload.organization_type.strip(),
    )
    db.add(user)
    _log_activity(db, user.id, "DONOR", f"New Donor registered: {user.organization_name}", user.address)
    for admin in db.query(User).filter(User.role == "ADMIN").all():
        _notify(db, admin.id, "ADMIN", "New donor registered", f"{user.organization_name} ({user.email}) joined.", "/admin/users")
    db.commit()
    return _issue_auth_response(user)


@auth_router.post("/register/receiver", status_code=201)
def register_receiver(payload: ReceiverRegisterRequest, db: Session = Depends(get_db)) -> dict:
    if payload.password != payload.confirm_password:
        raise HTTPException(status_code=400, detail="Passwords do not match.")
    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(status_code=409, detail="An account with this email already exists.")

    # Role is ALWAYS forced server-side to RECEIVER
    user = User(
        id=f"usr-rec-{uuid.uuid4().hex[:8]}",
        name=payload.name.strip(),
        email=payload.email,
        password_hash=hash_password(payload.password),
        phone=payload.phone,
        address=payload.address.strip(),
        role="RECEIVER",
        status="ACTIVE",
        organization_name=payload.organization_name.strip(),
        organization_type="NGO / Orphanage",
        capacity_kg=float(payload.capacity_kg),
        capacity_used_kg=0.0,
        storage_capabilities=json.dumps(payload.storage_capabilities),
        operating_hours=payload.operating_hours.strip(),
        dietary_focus=json.dumps(["Pure Veg"]),
    )
    db.add(user)
    _log_activity(db, user.id, "RECEIVER", f"New Receiver registered: {user.organization_name}", f"Capacity: {user.capacity_kg} kg")
    for admin in db.query(User).filter(User.role == "ADMIN").all():
        _notify(db, admin.id, "ADMIN", "New receiver registered", f"{user.organization_name} joined ({user.capacity_kg} kg capacity).", "/admin/users")
    db.commit()
    return _issue_auth_response(user)


@auth_router.post("/register/rider", status_code=201)
def register_rider(payload: RiderRegisterRequest, db: Session = Depends(get_db)) -> dict:
    if payload.password != payload.confirm_password:
        raise HTTPException(status_code=400, detail="Passwords do not match.")
    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(status_code=409, detail="An account with this email already exists.")

    # Role is ALWAYS forced server-side to RIDER
    user = User(
        id=f"usr-rid-{uuid.uuid4().hex[:8]}",
        name=payload.name.strip(),
        email=payload.email,
        password_hash=hash_password(payload.password),
        phone=payload.phone,
        address=payload.address.strip(),
        role="RIDER",
        status="ACTIVE",
        vehicle_type=payload.vehicle_type.strip(),
        availability=payload.availability,
    )
    db.add(user)
    _log_activity(db, user.id, "RIDER", f"New Rider registered: {user.name}", user.vehicle_type)
    for admin in db.query(User).filter(User.role == "ADMIN").all():
        _notify(db, admin.id, "ADMIN", "New rider registered", f"{user.name} ({user.vehicle_type}) joined.", "/admin/users")
    db.commit()
    return _issue_auth_response(user)


@auth_router.get("/me")
def me(current_user: User = Depends(get_current_user)) -> dict:
    return current_user.to_safe_dict()


@auth_router.post("/logout")
def logout() -> dict:
    return {"status": "logged_out", "message": "Client session cleared. Token discarded."}


# -------------------- Donor Router (/api/donor/*) --------------------

donor_router = APIRouter(prefix="/api/donor", tags=["Donor Portal"])


@donor_router.get("/dashboard")
def donor_dashboard(user: User = Depends(require_donor()), db: Session = Depends(get_db)) -> dict:
    mine = db.query(Donation).filter(Donation.donor_id == user.id).order_by(Donation.created_at.desc()).all()
    delivered = [d for d in mine if d.status == "DELIVERED"]
    active = [d for d in mine if d.status in ("AVAILABLE", "CLAIMED", "RIDER_ASSIGNED", "PICKED_UP", "IN_TRANSIT", "REVIEW_REQUIRED")]
    plates_rescued = sum(d.portions for d in delivered)
    kg_rescued = round(sum(d.quantity_kg for d in delivered), 1)
    unread = db.query(Notification).filter(Notification.user_id == user.id, Notification.is_read.is_(False)).count()

    return {
        "user": user.to_safe_dict(),
        "kpis": {
            "total_donations": len(mine),
            "active_donations": len(active),
            "delivered_count": len(delivered),
            "plates_rescued": plates_rescued,
            "kg_rescued": kg_rescued,
            "est_value_inr": plates_rescued * 120,
            "unread_notifications": unread,
        },
        "recent_donations": [_serialize_donation(d, db, "DONOR") for d in mine[:6]],
    }


@donor_router.get("/donations")
def donor_list_donations(user: User = Depends(require_donor()), db: Session = Depends(get_db)) -> dict:
    rows = db.query(Donation).filter(Donation.donor_id == user.id).order_by(Donation.created_at.desc()).all()
    return {"donations": [_serialize_donation(d, db, "DONOR") for d in rows]}


@donor_router.get("/donations/{donation_id}")
def donor_get_donation(donation_id: str, user: User = Depends(require_donor()), db: Session = Depends(get_db)) -> dict:
    d = db.query(Donation).filter(Donation.id == donation_id, Donation.donor_id == user.id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Donation not found.")
    return _serialize_donation(d, db, "DONOR")


@donor_router.post("/donations", status_code=201)
def donor_create_donation(payload: DonationCreateRequest, user: User = Depends(require_donor()), db: Session = Depends(get_db)) -> dict:
    # Large donations (> 80 kg) require operational Admin review before becoming public
    needs_review = payload.quantity_kg > 80.0
    don_status = "REVIEW_REQUIRED" if needs_review else "AVAILABLE"

    d = Donation(
        id=_new_don_id(db),
        donor_id=user.id,
        title=payload.title.strip(),
        category=payload.category,
        image_url=_resolve_dish_image(payload.title, payload.category, payload.image_url),
        quantity_kg=payload.quantity_kg,
        portions=payload.portions,
        storage_required=payload.storage_required,
        temp_c=payload.temp_c,
        pickup_address=(payload.pickup_address or user.address).strip(),
        pickup_lat=round(float(payload.pickup_lat), 6) if payload.pickup_lat is not None else None,
        pickup_lng=round(float(payload.pickup_lng), 6) if payload.pickup_lng is not None else None,
        pickup_window=payload.pickup_window.strip(),
        expires_in_minutes=payload.expires_in_minutes,
        urgency=payload.urgency,
        dietary_tags=json.dumps(payload.dietary_tags or ["Pure Veg"]),
        status=don_status,
        is_flagged=needs_review,
        flag_reason="Large quantity (>80 kg) requires operational admin review." if needs_review else "",
        created_at=_utcnow(),
        updated_at=_utcnow(),
    )
    db.add(d)
    _notify(db, user.id, "DONOR", f"Donation submitted: {d.id}", f"{d.title} ({d.quantity_kg} kg) is now {d.status.replace('_', ' ').title()}.", "/donor/donations")
    if needs_review:
        for admin in db.query(User).filter(User.role == "ADMIN").all():
            _notify(db, admin.id, "ADMIN", "Donation requires review", f"{d.id} ({d.quantity_kg} kg) from {user.organization_name} awaits operational review.", "/admin/donations")
    else:
        for rec in db.query(User).filter(User.role == "RECEIVER", User.status == "ACTIVE").all():
            _notify(db, rec.id, "RECEIVER", "New eligible donation available", f"{d.title} ({d.portions} plates) listed by {user.organization_name}.", "/receiver/available-food")
    _log_activity(db, user.id, "DONOR", f"{user.organization_name} created {d.id}", f"{d.title} · {d.status}")
    db.commit()
    db.refresh(d)
    return _serialize_donation(d, db, "DONOR")


@donor_router.patch("/donations/{donation_id}")
def donor_update_donation(donation_id: str, payload: DonationUpdateRequest, user: User = Depends(require_donor()), db: Session = Depends(get_db)) -> dict:
    d = db.query(Donation).filter(Donation.id == donation_id, Donation.donor_id == user.id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Donation not found.")
    if d.status not in ("PENDING", "REVIEW_REQUIRED", "AVAILABLE"):
        raise HTTPException(status_code=409, detail=f"Cannot edit donation in status '{d.status}'.")

    data = payload.model_dump(exclude_none=True)
    if "dietary_tags" in data:
        d.dietary_tags = json.dumps(data.pop("dietary_tags"))
    for k, v in data.items():
        setattr(d, k, v)
    d.updated_at = _utcnow()
    db.commit()
    db.refresh(d)
    return _serialize_donation(d, db, "DONOR")


@donor_router.post("/donations/{donation_id}/cancel")
def donor_cancel_donation(donation_id: str, user: User = Depends(require_donor()), db: Session = Depends(get_db)) -> dict:
    d = db.query(Donation).filter(Donation.id == donation_id, Donation.donor_id == user.id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Donation not found.")
    if d.status not in ("PENDING", "REVIEW_REQUIRED", "AVAILABLE", "CLAIMED"):
        raise HTTPException(status_code=409, detail=f"Cannot cancel donation in status '{d.status}'.")
    if d.receiver_id:
        rec = db.query(User).filter(User.id == d.receiver_id).first()
        if rec:
            rec.capacity_used_kg = max(0.0, float(rec.capacity_used_kg or 0) - float(d.quantity_kg))
            _notify(db, rec.id, "RECEIVER", f"Donation {d.id} cancelled", f"{user.organization_name} cancelled this donation.", "/receiver/claims")
    d.status = "CANCELLED"
    d.updated_at = _utcnow()
    db.commit()
    return _serialize_donation(d, db, "DONOR")


@donor_router.post("/forecast")
def donor_forecast(payload: ForecastRequest, user: User = Depends(require_donor())) -> dict:
    profile = FORECAST_PROFILES.get(payload.profile_id)
    if not profile:
        raise HTTPException(status_code=404, detail="Forecast profile not found.")
    res = forecast_food_demand(
        history=profile["history"],
        expected_attendance=payload.expected_attendance,
        day_of_week=payload.day_of_week,
        safety_buffer_pct=payload.safety_buffer_pct,
        weather=payload.weather,
    )
    res["profile"] = {"id": profile["id"], "name": profile["name"], "meal_type": profile["meal_type"]}
    return res


@donor_router.post("/match-ngos")
def donor_match_ngos(payload: MatchRequest, user: User = Depends(require_donor()), db: Session = Depends(get_db)) -> dict:
    receivers = db.query(User).filter(User.role == "RECEIVER").all()
    ngo_dicts = [_ngo_user_to_match_dict(r) for r in receivers]
    return match_ngos(
        ngos=ngo_dicts,
        quantity_portions=payload.quantity_portions,
        storage_required=payload.storage_required,
        expires_in_minutes=payload.expires_in_minutes,
        pickup_time=payload.pickup_time,
        dietary_tags=payload.dietary_tags,
        max_distance_km=payload.max_distance_km,
    )


@donor_router.get("/profile")
def donor_get_profile(user: User = Depends(require_donor())) -> dict:
    return user.to_safe_dict()


@donor_router.put("/profile")
def donor_update_profile(payload: ProfileUpdateRequest, user: User = Depends(require_donor()), db: Session = Depends(get_db)) -> dict:
    for field in ("name", "phone", "address", "organization_name", "organization_type"):
        val = getattr(payload, field)
        if val is not None:
            setattr(user, field, val.strip())
    db.commit()
    db.refresh(user)
    return user.to_safe_dict()


@donor_router.get("/notifications")
def donor_notifications(user: User = Depends(require_donor()), db: Session = Depends(get_db)) -> dict:
    rows = db.query(Notification).filter(Notification.user_id == user.id).order_by(Notification.created_at.desc()).limit(30).all()
    return {"notifications": [n.to_dict() for n in rows]}


@donor_router.post("/notifications/mark-all-read")
def donor_mark_all_read(user: User = Depends(require_donor()), db: Session = Depends(get_db)) -> dict:
    db.query(Notification).filter(Notification.user_id == user.id).update({"is_read": True})
    db.commit()
    return {"status": "ok"}


@donor_router.post("/notifications/{notif_id}/read")
def donor_mark_read(notif_id: str, user: User = Depends(require_donor()), db: Session = Depends(get_db)) -> dict:
    n = db.query(Notification).filter(Notification.id == notif_id, Notification.user_id == user.id).first()
    if not n:
        raise HTTPException(status_code=404, detail="Notification not found.")
    n.is_read = True
    db.commit()
    return {"status": "ok"}


# -------------------- Receiver Router (/api/receiver/*) --------------------

receiver_router = APIRouter(prefix="/api/receiver", tags=["Receiver Portal"])


@receiver_router.get("/dashboard")
def receiver_dashboard(user: User = Depends(require_receiver()), db: Session = Depends(get_db)) -> dict:
    avail_count = db.query(Donation).filter(Donation.status == "AVAILABLE").count()
    my_claims = db.query(Donation).filter(Donation.receiver_id == user.id).order_by(Donation.updated_at.desc()).all()
    delivered_kg = round(sum(d.quantity_kg for d in my_claims if d.status == "DELIVERED"), 1)
    unread = db.query(Notification).filter(Notification.user_id == user.id, Notification.is_read.is_(False)).count()
    return {
        "user": user.to_safe_dict(),
        "kpis": {
            "available_donations": avail_count,
            "active_claims": sum(1 for d in my_claims if d.status in ("CLAIMED", "RIDER_ASSIGNED", "PICKED_UP", "IN_TRANSIT")),
            "delivered_claims": sum(1 for d in my_claims if d.status == "DELIVERED"),
            "received_kg": delivered_kg,
            "capacity_remaining_kg": max(0.0, round(float(user.capacity_kg or 0) - float(user.capacity_used_kg or 0), 1)),
            "unread_notifications": unread,
        },
        "recent_claims": [_serialize_donation(d, db, "RECEIVER", assigned_to_viewer=True) for d in my_claims[:5]],
    }


@receiver_router.get("/available-food")
def receiver_available_food(user: User = Depends(require_receiver()), db: Session = Depends(get_db)) -> dict:
    rows = db.query(Donation).filter(Donation.status == "AVAILABLE").order_by(Donation.created_at.desc()).all()
    return {"donations": [_serialize_donation(d, db, "RECEIVER", assigned_to_viewer=False) for d in rows]}


class ClaimDonationRequest(BaseModel):
    requested_kg: float | None = Field(default=None, le=1000)
    dropoff_address: str | None = Field(default=None, max_length=240)
    dropoff_lat: float | None = Field(default=None, ge=-90.0, le=90.0)
    dropoff_lng: float | None = Field(default=None, ge=-180.0, le=180.0)


@receiver_router.post("/donations/{donation_id}/claim")
def receiver_claim_donation(
    donation_id: str,
    payload: ClaimDonationRequest | None = None,
    user: User = Depends(require_receiver()),
    db: Session = Depends(get_db),
) -> dict:
    d = db.query(Donation).filter(Donation.id == donation_id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Donation not found.")
    if d.status == "EXPIRED":
        raise HTTPException(status_code=409, detail="This donation has expired and cannot be claimed.")
    if d.status != "AVAILABLE":
        raise HTTPException(status_code=409, detail=f"Donation already '{d.status}' and cannot be claimed again.")

    avail_kg = round(float(d.quantity_kg), 2)
    req_kg = payload.requested_kg if (payload is not None and payload.requested_kg is not None) else None
    if req_kg is not None:
        if req_kg <= 0:
            raise HTTPException(status_code=400, detail="Requested quantity must be greater than 0 kg.")
        if req_kg > avail_kg + 1e-6:
            raise HTTPException(status_code=400, detail=f"Only {avail_kg} kg is currently available to claim.")

    handover_code = f"{secrets.randbelow(900000) + 100000}"
    claim_dropoff_addr = ((payload.dropoff_address or "").strip() if payload is not None else "") or (user.address or "").strip()
    claim_dropoff_lat = round(float(payload.dropoff_lat), 6) if (payload is not None and payload.dropoff_lat is not None) else None
    claim_dropoff_lng = round(float(payload.dropoff_lng), 6) if (payload is not None and payload.dropoff_lng is not None) else None

    # Partial claim: atomically decrement parent listing & create independent child batch
    if req_kg is not None and req_kg < avail_kg - 1e-6:
        claim_kg = round(float(req_kg), 2)
        remaining_kg = round(avail_kg - claim_kg, 2)
        total_portions = int(d.portions)
        if total_portions > 1:
            claim_portions = max(1, min(total_portions - 1, round(total_portions * (claim_kg / avail_kg))))
        else:
            claim_portions = 1
        remaining_portions = max(0, total_portions - claim_portions)

        stmt = (
            update(Donation)
            .where(Donation.id == donation_id, Donation.status == "AVAILABLE", Donation.quantity_kg >= claim_kg)
            .values(quantity_kg=remaining_kg, portions=remaining_portions, updated_at=_utcnow())
        )
        res = db.execute(stmt)
        if res.rowcount != 1:
            db.rollback()
            raise HTTPException(status_code=409, detail="Available quantity changed. Please refresh and try again.")

        child = Donation(
            id=_new_don_id(db),
            parent_donation_id=d.id,
            donor_id=d.donor_id,
            receiver_id=user.id,
            title=d.title,
            category=d.category,
            image_url=_resolve_dish_image(d.title, d.category, getattr(d, "image_url", "")),
            quantity_kg=claim_kg,
            portions=claim_portions,
            storage_required=d.storage_required,
            temp_c=d.temp_c,
            pickup_address=d.pickup_address,
            pickup_lat=d.pickup_lat,
            pickup_lng=d.pickup_lng,
            dropoff_address=claim_dropoff_addr,
            dropoff_lat=claim_dropoff_lat,
            dropoff_lng=claim_dropoff_lng,
            pickup_window=d.pickup_window,
            expires_in_minutes=d.expires_in_minutes,
            urgency=d.urgency,
            dietary_tags=d.dietary_tags,
            status="CLAIMED",
            golden_hour=d.golden_hour,
            distance_km=d.distance_km,
            delivery_code=handover_code,
            delivery_verified=False,
            created_at=_utcnow(),
            updated_at=_utcnow(),
        )
        db.add(child)
        user.capacity_used_kg = min(float(user.capacity_kg or 500), float(user.capacity_used_kg or 0) + claim_kg)
        _notify(db, user.id, "RECEIVER", f"Partial claim successful: {child.id}", f"Reserved {claim_kg} kg ({claim_portions} plates) of {d.title}. Handover code: {handover_code}.", "/receiver/claims")
        _notify(db, d.donor_id, "DONOR", f"Partial claim on {d.id}", f"{user.organization_name} claimed {claim_kg} kg ({remaining_kg} kg still available).", "/donor/donations")
        for rider in db.query(User).filter(User.role == "RIDER", User.status == "ACTIVE").all():
            _notify(db, rider.id, "RIDER", "New delivery task available", f"{child.id}: {claim_kg} kg ready for pickup.", "/rider/tasks")
        _log_activity(db, user.id, "RECEIVER", f"{user.organization_name} claimed {claim_kg} kg from {d.id}", f"Split batch {child.id} · {remaining_kg} kg left")
        db.commit()
        db.refresh(child)

        data = _serialize_donation(child, db, "RECEIVER", assigned_to_viewer=True)
        data["remaining_available_kg"] = remaining_kg
        return data

    # Full claim: atomic conditional update prevents duplicate claims
    stmt = (
        update(Donation)
        .where(Donation.id == donation_id, Donation.status == "AVAILABLE")
        .values(
            status="CLAIMED",
            receiver_id=user.id,
            dropoff_address=claim_dropoff_addr,
            dropoff_lat=claim_dropoff_lat,
            dropoff_lng=claim_dropoff_lng,
            delivery_code=handover_code,
            delivery_verified=False,
            updated_at=_utcnow(),
        )
    )
    res = db.execute(stmt)
    if res.rowcount != 1:
        db.rollback()
        raise HTTPException(status_code=409, detail=f"Donation already '{d.status}' and cannot be claimed again.")

    user.capacity_used_kg = min(float(user.capacity_kg or 500), float(user.capacity_used_kg or 0) + float(d.quantity_kg))
    _notify(db, user.id, "RECEIVER", f"Claim successful: {d.id}", f"Reserved {d.title} ({d.portions} plates). Handover code: {handover_code}. Share only upon safe arrival.", "/receiver/claims")
    _notify(db, d.donor_id, "DONOR", f"Donation claimed: {d.id}", f"{user.organization_name} claimed your {d.title}.", "/donor/donations")
    for rider in db.query(User).filter(User.role == "RIDER", User.status == "ACTIVE").all():
        _notify(db, rider.id, "RIDER", "New delivery task available", f"{d.id}: {d.quantity_kg} kg ready for pickup.", "/rider/tasks")
    _log_activity(db, user.id, "RECEIVER", f"{user.organization_name} claimed {d.id}", f"{d.portions} plates")
    db.commit()

    refreshed = db.query(Donation).filter(Donation.id == donation_id).first()
    data = _serialize_donation(refreshed, db, "RECEIVER", assigned_to_viewer=True)
    data["remaining_available_kg"] = 0.0
    return data


@receiver_router.post("/donations/{donation_id}/release")
def receiver_release_claim(donation_id: str, user: User = Depends(require_receiver()), db: Session = Depends(get_db)) -> dict:
    d = db.query(Donation).filter(Donation.id == donation_id, Donation.receiver_id == user.id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Claim not found.")
    if d.status != "CLAIMED":
        raise HTTPException(status_code=409, detail="Only unclaimed-by-rider CLAIMED donations can be released.")

    released_kg = float(d.quantity_kg)
    released_portions = int(d.portions)

    # If this was a partial split and parent is still AVAILABLE, merge quantity back into parent
    if d.parent_donation_id:
        parent = db.query(Donation).filter(Donation.id == d.parent_donation_id, Donation.status == "AVAILABLE").first()
        if parent:
            parent.quantity_kg = round(float(parent.quantity_kg) + released_kg, 2)
            parent.portions = int(parent.portions) + released_portions
            parent.updated_at = _utcnow()
            d.status = "CANCELLED"
            d.delivery_code = None
            d.delivery_verified = False
            d.updated_at = _utcnow()
            user.capacity_used_kg = max(0.0, float(user.capacity_used_kg or 0) - released_kg)
            db.commit()
            db.refresh(parent)
            return _serialize_donation(parent, db, "RECEIVER", assigned_to_viewer=False)

    stmt = (
        update(Donation)
        .where(Donation.id == donation_id, Donation.receiver_id == user.id, Donation.status == "CLAIMED")
        .values(status="AVAILABLE", receiver_id=None, delivery_code=None, delivery_verified=False, updated_at=_utcnow())
    )
    res = db.execute(stmt)
    if res.rowcount != 1:
        db.rollback()
        raise HTTPException(status_code=409, detail="Only unclaimed-by-rider CLAIMED donations can be released.")
    user.capacity_used_kg = max(0.0, float(user.capacity_used_kg or 0) - released_kg)
    db.commit()
    refreshed = db.query(Donation).filter(Donation.id == donation_id).first()
    return _serialize_donation(refreshed, db, "RECEIVER", assigned_to_viewer=False)


@receiver_router.get("/claims")
def receiver_list_claims(user: User = Depends(require_receiver()), db: Session = Depends(get_db)) -> dict:
    rows = db.query(Donation).filter(Donation.receiver_id == user.id).order_by(Donation.updated_at.desc()).all()
    return {"claims": [_serialize_donation(d, db, "RECEIVER", assigned_to_viewer=True) for d in rows]}


@receiver_router.get("/claims/{donation_id}")
def receiver_get_claim(donation_id: str, user: User = Depends(require_receiver()), db: Session = Depends(get_db)) -> dict:
    d = db.query(Donation).filter(Donation.id == donation_id, Donation.receiver_id == user.id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Claim not found.")
    return _serialize_donation(d, db, "RECEIVER", assigned_to_viewer=True)


@receiver_router.post("/claims/{donation_id}/confirm-receipt")
def receiver_confirm_receipt(donation_id: str, payload: ConfirmReceiptRequest, user: User = Depends(require_receiver()), db: Session = Depends(get_db)) -> dict:
    d = db.query(Donation).filter(Donation.id == donation_id, Donation.receiver_id == user.id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Claim not found.")
    if d.status != "DELIVERED":
        raise HTTPException(status_code=409, detail=f"Receipt can only be confirmed after delivery (current: '{d.status}').")
    d.delivery_temp_c = payload.temp_c
    d.receipt_note = payload.note.strip()
    d.updated_at = _utcnow()
    user.capacity_used_kg = max(0.0, float(user.capacity_used_kg or 0) - float(d.quantity_kg))
    _notify(db, d.donor_id, "DONOR", f"Receipt confirmed: {d.id}", f"{user.organization_name} confirmed arrival at {payload.temp_c}°C.", "/donor/donations")
    db.commit()
    return _serialize_donation(d, db, "RECEIVER", assigned_to_viewer=True)


@receiver_router.get("/profile")
def receiver_get_profile(user: User = Depends(require_receiver())) -> dict:
    return user.to_safe_dict()


@receiver_router.put("/profile")
def receiver_update_profile(payload: ProfileUpdateRequest, user: User = Depends(require_receiver()), db: Session = Depends(get_db)) -> dict:
    for field in ("name", "phone", "address", "organization_name", "operating_hours"):
        val = getattr(payload, field)
        if val is not None:
            setattr(user, field, val.strip())
    if payload.capacity_kg is not None:
        user.capacity_kg = float(payload.capacity_kg)
    if payload.storage_capabilities is not None:
        user.storage_capabilities = json.dumps(payload.storage_capabilities)
    if payload.dietary_focus is not None:
        user.dietary_focus = json.dumps(payload.dietary_focus)
    db.commit()
    db.refresh(user)
    return user.to_safe_dict()


@receiver_router.get("/notifications")
def receiver_notifications(user: User = Depends(require_receiver()), db: Session = Depends(get_db)) -> dict:
    rows = db.query(Notification).filter(Notification.user_id == user.id).order_by(Notification.created_at.desc()).limit(30).all()
    return {"notifications": [n.to_dict() for n in rows]}


@receiver_router.post("/notifications/mark-all-read")
def receiver_mark_all_read(user: User = Depends(require_receiver()), db: Session = Depends(get_db)) -> dict:
    db.query(Notification).filter(Notification.user_id == user.id).update({"is_read": True})
    db.commit()
    return {"status": "ok"}


@receiver_router.post("/notifications/{notif_id}/read")
def receiver_mark_read(notif_id: str, user: User = Depends(require_receiver()), db: Session = Depends(get_db)) -> dict:
    n = db.query(Notification).filter(Notification.id == notif_id, Notification.user_id == user.id).first()
    if not n:
        raise HTTPException(status_code=404, detail="Notification not found.")
    n.is_read = True
    db.commit()
    return {"status": "ok"}


# -------------------- Rider Router (/api/rider/*) --------------------

rider_router = APIRouter(prefix="/api/rider", tags=["Rider Portal"])


@rider_router.get("/dashboard")
def rider_dashboard(user: User = Depends(require_rider()), db: Session = Depends(get_db)) -> dict:
    open_tasks = db.query(Donation).filter(Donation.status == "CLAIMED", Donation.rider_id.is_(None)).count()
    my_active = db.query(Donation).filter(Donation.rider_id == user.id, Donation.status.in_(("RIDER_ASSIGNED", "PICKED_UP", "IN_TRANSIT"))).all()
    my_done = db.query(Donation).filter(Donation.rider_id == user.id, Donation.status == "DELIVERED").all()
    unread = db.query(Notification).filter(Notification.user_id == user.id, Notification.is_read.is_(False)).count()
    return {
        "user": user.to_safe_dict(),
        "kpis": {
            "open_tasks": open_tasks,
            "active_deliveries": len(my_active),
            "completed_deliveries": len(my_done),
            "kg_delivered": round(sum(d.quantity_kg for d in my_done), 1),
            "unread_notifications": unread,
        },
        "active": [_serialize_donation(d, db, "RIDER", assigned_to_viewer=True) for d in my_active],
    }


@rider_router.get("/tasks")
def rider_list_tasks(user: User = Depends(require_rider()), db: Session = Depends(get_db)) -> dict:
    claimed_rows = db.query(Donation).filter(Donation.status == "CLAIMED", Donation.rider_id.is_(None)).order_by(Donation.updated_at.desc()).all()
    available_rows = db.query(Donation).filter(Donation.status == "AVAILABLE").order_by(Donation.created_at.desc()).all()
    awaiting_preview = []
    for d in available_rows:
        donor = db.query(User).filter(User.id == d.donor_id).first()
        pickup_area = (d.pickup_address or "Bengaluru").split(",")[-2].strip() if "," in (d.pickup_address or "") else "Bengaluru"
        # Safe non-private summary ONLY — no street address or phone number before assignment
        awaiting_preview.append({
            "id": d.id,
            "title": d.title,
            "category": d.category,
            "quantity_kg": d.quantity_kg,
            "portions": d.portions,
            "storage_required": d.storage_required,
            "temp_c": d.temp_c,
            "pickup_window": d.pickup_window,
            "pickup_area": pickup_area,
            "dietary_tags": json.loads(d.dietary_tags or "[]"),
            "donor_org": donor.organization_name if donor else "Kitchen Partner",
            "status": d.status,
        })
    return {
        "tasks": [_serialize_donation(d, db, "RIDER", assigned_to_viewer=False) for d in claimed_rows],
        "awaiting_claim": awaiting_preview,
    }


class BatchAcceptTasksRequest(BaseModel):
    donation_ids: list[str] = Field(min_length=1, max_length=20)


@rider_router.post("/tasks/accept-batch")
def rider_accept_batch_tasks(
    payload: BatchAcceptTasksRequest,
    user: User = Depends(require_rider()),
    db: Session = Depends(get_db),
) -> dict:
    """Allow one rider to atomically accept multiple CLAIMED delivery orders in a single batch."""
    seen: set[str] = set()
    accepted_ids: list[str] = []
    accepted_items: list[dict] = []
    skipped: list[dict] = []

    for raw_id in payload.donation_ids:
        donation_id = raw_id.strip()
        if not donation_id or donation_id in seen:
            continue
        seen.add(donation_id)

        d = db.query(Donation).filter(Donation.id == donation_id).first()
        if not d:
            skipped.append({"id": donation_id, "reason": "Not found"})
            continue

        stmt = (
            update(Donation)
            .where(Donation.id == donation_id, Donation.status == "CLAIMED", Donation.rider_id.is_(None))
            .values(status="RIDER_ASSIGNED", rider_id=user.id, updated_at=_utcnow())
        )
        res = db.execute(stmt)
        if res.rowcount != 1:
            skipped.append({"id": donation_id, "reason": "Already assigned or unavailable"})
            continue

        _notify(db, user.id, "RIDER", f"Task assigned: {d.id}", f"Pick up {d.quantity_kg} kg at {d.pickup_window}.", "/rider/active-delivery")
        _notify(db, d.donor_id, "DONOR", f"Rider assigned for {d.id}", f"{user.name} ({user.vehicle_type}) is assigned.", "/donor/donations")
        if d.receiver_id:
            _notify(db, d.receiver_id, "RECEIVER", f"Rider assigned for {d.id}", f"{user.name} will deliver your claimed food.", "/receiver/claims")
        _log_activity(db, user.id, "RIDER", f"{user.name} batch-accepted {d.id}", f"{d.quantity_kg} kg delivery")
        accepted_ids.append(donation_id)

    db.commit()
    for did in accepted_ids:
        refreshed = db.query(Donation).filter(Donation.id == did).first()
        if refreshed:
            accepted_items.append(_serialize_donation(refreshed, db, "RIDER", assigned_to_viewer=True))

    return {
        "accepted_ids": accepted_ids,
        "accepted": accepted_items,
        "skipped": skipped,
    }


@rider_router.post("/tasks/{donation_id}/accept")
def rider_accept_task(donation_id: str, user: User = Depends(require_rider()), db: Session = Depends(get_db)) -> dict:
    d = db.query(Donation).filter(Donation.id == donation_id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Delivery task not found.")

    # Atomic conditional update prevents multiple riders accepting the same task
    stmt = (
        update(Donation)
        .where(Donation.id == donation_id, Donation.status == "CLAIMED", Donation.rider_id.is_(None))
        .values(status="RIDER_ASSIGNED", rider_id=user.id, updated_at=_utcnow())
    )
    res = db.execute(stmt)
    if res.rowcount != 1:
        db.rollback()
        raise HTTPException(status_code=409, detail="Task already assigned or unavailable.")

    _notify(db, user.id, "RIDER", f"Task assigned: {d.id}", f"Pick up {d.quantity_kg} kg at {d.pickup_window}.", "/rider/active-delivery")
    _notify(db, d.donor_id, "DONOR", f"Rider assigned for {d.id}", f"{user.name} ({user.vehicle_type}) is assigned.", "/donor/donations")
    if d.receiver_id:
        _notify(db, d.receiver_id, "RECEIVER", f"Rider assigned for {d.id}", f"{user.name} will deliver your claimed food.", "/receiver/claims")
    _log_activity(db, user.id, "RIDER", f"{user.name} accepted {d.id}", f"{d.quantity_kg} kg delivery")
    db.commit()

    refreshed = db.query(Donation).filter(Donation.id == donation_id).first()
    return _serialize_donation(refreshed, db, "RIDER", assigned_to_viewer=True)


@rider_router.get("/active-delivery")
def rider_active_delivery(user: User = Depends(require_rider()), db: Session = Depends(get_db)) -> dict:
    rows = db.query(Donation).filter(Donation.rider_id == user.id, Donation.status.in_(("RIDER_ASSIGNED", "PICKED_UP", "IN_TRANSIT"))).order_by(Donation.updated_at.desc()).all()
    return {
        "deliveries": [_serialize_donation(d, db, "RIDER", assigned_to_viewer=True) for d in rows],
        "summary": {
            "order_count": len(rows),
            "total_kg": round(sum(float(d.quantity_kg) for d in rows), 1),
            "total_portions": sum(int(d.portions) for d in rows),
            "assigned_count": sum(1 for d in rows if d.status == "RIDER_ASSIGNED"),
            "picked_up_count": sum(1 for d in rows if d.status == "PICKED_UP"),
            "in_transit_count": sum(1 for d in rows if d.status == "IN_TRANSIT"),
        },
    }


@rider_router.get("/history")
def rider_history(user: User = Depends(require_rider()), db: Session = Depends(get_db)) -> dict:
    rows = db.query(Donation).filter(Donation.rider_id == user.id, Donation.status == "DELIVERED").order_by(Donation.updated_at.desc()).all()
    return {"history": [_serialize_donation(d, db, "RIDER", assigned_to_viewer=True) for d in rows]}


@rider_router.post("/deliveries/{donation_id}/status")
def rider_update_delivery_status(donation_id: str, payload: DeliveryStatusUpdate, user: User = Depends(require_rider()), db: Session = Depends(get_db)) -> dict:
    d = db.query(Donation).filter(Donation.id == donation_id, Donation.rider_id == user.id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Assigned delivery not found.")

    allowed_transitions = {
        "RIDER_ASSIGNED": {"PICKED_UP", "CLAIMED"},
        "PICKED_UP": {"IN_TRANSIT"},
        "IN_TRANSIT": {"DELIVERED"},
    }
    if payload.status not in allowed_transitions.get(d.status, set()):
        raise HTTPException(status_code=409, detail=f"Invalid transition: '{d.status}' -> '{payload.status}'.")

    # Verify receiver's 6-digit handover code before marking DELIVERED
    if payload.status == "DELIVERED" and d.delivery_code:
        entered = re.sub(r"\D", "", payload.delivery_code or "")
        if not entered:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Enter the 6-digit delivery code from the receiver to confirm safe handover.",
            )
        if not hmac.compare_digest(entered, str(d.delivery_code)):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Incorrect delivery code. Please ask the receiver for their 6-digit handover code.",
            )
        d.delivery_verified = True
        d.delivery_code = None

    d.status = payload.status
    d.updated_at = _utcnow()
    if payload.status == "CLAIMED":
        d.rider_id = None
    elif payload.status == "PICKED_UP":
        if payload.temp_c is not None:
            d.pickup_temp_c = payload.temp_c
        _notify(db, d.donor_id, "DONOR", f"Food picked up: {d.id}", f"{user.name} picked up your donation.", "/donor/donations")
        if d.receiver_id:
            _notify(db, d.receiver_id, "RECEIVER", f"Food picked up: {d.id}", f"{user.name} picked up your batch.", "/receiver/claims")
    elif payload.status == "DELIVERED":
        if payload.temp_c is not None:
            d.delivery_temp_c = payload.temp_c
        v_note = " (handover code verified)" if d.delivery_verified else ""
        _notify(db, d.donor_id, "DONOR", f"Food delivered: {d.id}", f"Your donation has reached the receiver organization{v_note}.", "/donor/donations")
        if d.receiver_id:
            _notify(db, d.receiver_id, "RECEIVER", f"Delivery completed: {d.id}", f"Safe handover confirmed{v_note}. You may log receipt notes in Claims.", "/receiver/claims")
        for admin in db.query(User).filter(User.role == "ADMIN").all():
            _notify(db, admin.id, "ADMIN", f"Delivery completed: {d.id}", f"{user.name} delivered {d.quantity_kg} kg{v_note}.", "/admin/deliveries")

    _log_activity(db, user.id, "RIDER", f"{user.name} marked {d.id} as {d.status}", f"{d.quantity_kg} kg")
    db.commit()
    db.refresh(d)
    return _serialize_donation(d, db, "RIDER", assigned_to_viewer=(d.rider_id == user.id))


@rider_router.post("/deliveries/{donation_id}/location")
def rider_update_location(
    donation_id: str,
    payload: RiderLocationUpdate,
    user: User = Depends(require_rider()),
    db: Session = Depends(get_db),
) -> dict:
    """Update live GPS coordinates for an order assigned strictly to the authenticated rider."""
    d = db.query(Donation).filter(Donation.id == donation_id, Donation.rider_id == user.id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Assigned delivery not found.")
    if d.status not in ("RIDER_ASSIGNED", "PICKED_UP", "IN_TRANSIT"):
        raise HTTPException(status_code=409, detail="Live location can only be updated while delivery is active.")
    d.rider_lat = round(float(payload.lat), 6)
    d.rider_lng = round(float(payload.lng), 6)
    d.rider_location_updated_at = _utcnow()
    d.updated_at = _utcnow()
    db.commit()
    db.refresh(d)
    return _serialize_donation(d, db, "RIDER", assigned_to_viewer=True)


@rider_router.get("/profile")
def rider_get_profile(user: User = Depends(require_rider())) -> dict:
    return user.to_safe_dict()


@rider_router.put("/profile")
def rider_update_profile(payload: ProfileUpdateRequest, user: User = Depends(require_rider()), db: Session = Depends(get_db)) -> dict:
    for field in ("name", "phone", "address", "vehicle_type"):
        val = getattr(payload, field)
        if val is not None:
            setattr(user, field, val.strip())
    if payload.availability is not None:
        user.availability = payload.availability
    db.commit()
    db.refresh(user)
    return user.to_safe_dict()


@rider_router.get("/notifications")
def rider_notifications(user: User = Depends(require_rider()), db: Session = Depends(get_db)) -> dict:
    rows = db.query(Notification).filter(Notification.user_id == user.id).order_by(Notification.created_at.desc()).limit(30).all()
    return {"notifications": [n.to_dict() for n in rows]}


@rider_router.post("/notifications/mark-all-read")
def rider_mark_all_read(user: User = Depends(require_rider()), db: Session = Depends(get_db)) -> dict:
    db.query(Notification).filter(Notification.user_id == user.id).update({"is_read": True})
    db.commit()
    return {"status": "ok"}


@rider_router.post("/notifications/{notif_id}/read")
def rider_mark_read(notif_id: str, user: User = Depends(require_rider()), db: Session = Depends(get_db)) -> dict:
    n = db.query(Notification).filter(Notification.id == notif_id, Notification.user_id == user.id).first()
    if not n:
        raise HTTPException(status_code=404, detail="Notification not found.")
    n.is_read = True
    db.commit()
    return {"status": "ok"}


# -------------------- Admin Router (/api/admin/*) --------------------

admin_router = APIRouter(prefix="/api/admin", tags=["Admin Portal"])


@admin_router.get("/dashboard")
def admin_dashboard(user: User = Depends(require_admin()), db: Session = Depends(get_db)) -> dict:
    users = db.query(User).all()
    dons = db.query(Donation).all()
    return {
        "user": user.to_safe_dict(),
        "disclaimer": "Admin operational review is not a food safety certification.",
        "kpis": {
            "total_users": len(users),
            "donors": sum(1 for u in users if u.role == "DONOR"),
            "receivers": sum(1 for u in users if u.role == "RECEIVER"),
            "riders": sum(1 for u in users if u.role == "RIDER"),
            "total_donations": len(dons),
            "review_required": sum(1 for d in dons if d.status == "REVIEW_REQUIRED"),
            "active_deliveries": sum(1 for d in dons if d.status in ("RIDER_ASSIGNED", "PICKED_UP", "IN_TRANSIT")),
            "delivered_kg": round(sum(d.quantity_kg for d in dons if d.status == "DELIVERED"), 1),
        },
        "recent_activity": [
            {"role": a.role, "title": a.title, "desc": a.description, "created_at": a.created_at}
            for a in db.query(ActivityLog).order_by(ActivityLog.id.desc()).limit(8).all()
        ],
    }


@admin_router.get("/users")
def admin_list_users(user: User = Depends(require_admin()), db: Session = Depends(get_db)) -> dict:
    rows = db.query(User).order_by(User.role.asc(), User.created_at.desc()).all()
    return {"users": [u.to_safe_dict() for u in rows]}


@admin_router.patch("/users/{target_user_id}/status")
def admin_update_user_status(target_user_id: str, payload: AdminUserStatusRequest, user: User = Depends(require_admin()), db: Session = Depends(get_db)) -> dict:
    if target_user_id == user.id and payload.status == "SUSPENDED":
        raise HTTPException(status_code=400, detail="Admin accounts cannot suspend themselves.")
    target = db.query(User).filter(User.id == target_user_id).first()
    if not target:
        raise HTTPException(status_code=404, detail="User not found.")
    target.status = payload.status
    _log_activity(db, user.id, "ADMIN", f"Set {target.email} to {payload.status}", f"Role: {target.role}")
    db.commit()
    return target.to_safe_dict()


@admin_router.get("/donations")
def admin_list_donations(status_filter: str | None = Query(default=None, alias="status"), user: User = Depends(require_admin()), db: Session = Depends(get_db)) -> dict:
    q = db.query(Donation)
    if status_filter and status_filter != "ALL":
        q = q.filter(Donation.status == status_filter)
    rows = q.order_by(Donation.created_at.desc()).all()
    return {"donations": [_serialize_donation(d, db, "ADMIN") for d in rows]}


@admin_router.post("/donations/{donation_id}/review")
def admin_review_donation(donation_id: str, payload: AdminReviewRequest, user: User = Depends(require_admin()), db: Session = Depends(get_db)) -> dict:
    d = db.query(Donation).filter(Donation.id == donation_id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Donation not found.")
    if d.status not in ("REVIEW_REQUIRED", "PENDING"):
        raise HTTPException(status_code=409, detail=f"Donation '{d.status}' is not awaiting review.")

    if payload.decision == "approve":
        d.status = "AVAILABLE"
        d.is_flagged = False
        for rec in db.query(User).filter(User.role == "RECEIVER", User.status == "ACTIVE").all():
            _notify(db, rec.id, "RECEIVER", "Reviewed donation now available", f"{d.title} ({d.portions} plates) is open for claiming.", "/receiver/available-food")
    else:
        d.status = "REJECTED"
    d.review_note = payload.note.strip() or "Operational review completed (not a food safety certification)."
    d.updated_at = _utcnow()
    _notify(db, d.donor_id, "DONOR", f"Donation {d.id} {d.status.title()}", d.review_note, "/donor/donations")
    db.commit()
    return _serialize_donation(d, db, "ADMIN")


@admin_router.get("/deliveries")
def admin_list_deliveries(user: User = Depends(require_admin()), db: Session = Depends(get_db)) -> dict:
    rows = db.query(Donation).filter(Donation.status.in_(("CLAIMED", "RIDER_ASSIGNED", "PICKED_UP", "IN_TRANSIT", "DELIVERED"))).order_by(Donation.updated_at.desc()).all()
    return {"deliveries": [_serialize_donation(d, db, "ADMIN") for d in rows]}


@admin_router.get("/tracking")
def admin_live_tracking(user: User = Depends(require_admin()), db: Session = Depends(get_db)) -> dict:
    """Fleet-wide live tracking view of all claimed, in-flight, and delivered requests."""
    rows = db.query(Donation).filter(
        Donation.status.in_(("CLAIMED", "RIDER_ASSIGNED", "PICKED_UP", "IN_TRANSIT", "DELIVERED"))
    ).order_by(Donation.updated_at.desc()).all()
    items = [_serialize_donation(d, db, "ADMIN") for d in rows]
    return {
        "deliveries": items,
        "summary": {
            "total": len(items),
            "claimed": sum(1 for x in items if x["status"] == "CLAIMED"),
            "assigned": sum(1 for x in items if x["status"] == "RIDER_ASSIGNED"),
            "picked_up": sum(1 for x in items if x["status"] == "PICKED_UP"),
            "in_transit": sum(1 for x in items if x["status"] == "IN_TRANSIT"),
            "delivered": sum(1 for x in items if x["status"] == "DELIVERED"),
            "gps_live": sum(1 for x in items if x.get("live_location") and x["status"] in ("RIDER_ASSIGNED", "PICKED_UP", "IN_TRANSIT")),
        },
    }


@admin_router.get("/analytics")
def admin_analytics(user: User = Depends(require_admin()), db: Session = Depends(get_db)) -> dict:
    dons = db.query(Donation).all()
    status_counts: dict[str, int] = {}
    for d in dons:
        status_counts[d.status] = status_counts.get(d.status, 0) + 1
    cat_counts: dict[str, int] = {}
    for d in dons:
        cat_counts[d.category] = cat_counts.get(d.category, 0) + d.portions
    return {
        "disclaimer": "Metrics reflect synthetic Bengaluru demo data and live portal actions.",
        "status_breakdown": [{"status": k, "count": v} for k, v in status_counts.items()],
        "category_portions": [{"category": k, "portions": v} for k, v in cat_counts.items()],
        "total_portions": sum(d.portions for d in dons),
        "delivered_kg": round(sum(d.quantity_kg for d in dons if d.status == "DELIVERED"), 1),
    }


@admin_router.get("/notifications")
def admin_notifications(user: User = Depends(require_admin()), db: Session = Depends(get_db)) -> dict:
    rows = db.query(Notification).filter(Notification.user_id == user.id).order_by(Notification.created_at.desc()).limit(30).all()
    return {"notifications": [n.to_dict() for n in rows]}


@admin_router.post("/notifications/mark-all-read")
def admin_mark_all_read(user: User = Depends(require_admin()), db: Session = Depends(get_db)) -> dict:
    db.query(Notification).filter(Notification.user_id == user.id).update({"is_read": True})
    db.commit()
    return {"status": "ok"}


# -------------------- Public Landing Endpoints --------------------

_INDIAN_LOCATIONS = [
    {"label": "Indiranagar, 100 Feet Road, Bengaluru", "lat": 12.9784, "lng": 77.6408},
    {"label": "Koramangala, 80 Feet Road, Bengaluru", "lat": 12.9352, "lng": 77.6245},
    {"label": "Jayanagar 4th Block, Bengaluru", "lat": 12.9299, "lng": 77.5838},
    {"label": "HSR Layout Sector 2, Bengaluru", "lat": 12.9116, "lng": 77.6474},
    {"label": "Whitefield Main Road, Bengaluru", "lat": 12.9698, "lng": 77.7500},
    {"label": "MG Road, Ashok Nagar, Bengaluru", "lat": 12.9756, "lng": 77.6066},
    {"label": "Malleswaram 8th Cross, Bengaluru", "lat": 13.0031, "lng": 77.5643},
    {"label": "JP Nagar Phase 2, Bengaluru", "lat": 12.9063, "lng": 77.5857},
    {"label": "Electronic City Phase 1, Bengaluru", "lat": 12.8456, "lng": 77.6603},
    {"label": "Banjara Hills Road No 12, Hyderabad", "lat": 17.4126, "lng": 78.4482},
    {"label": "Jubilee Hills Check Post, Hyderabad", "lat": 17.4326, "lng": 78.4071},
    {"label": "Hitech City, Madhapur, Hyderabad", "lat": 17.4483, "lng": 78.3915},
    {"label": "Shivajinagar, FC Road, Pune", "lat": 18.5204, "lng": 73.8415},
    {"label": "Kothrud, Paud Road, Pune", "lat": 18.5074, "lng": 73.8077},
    {"label": "Hinjewadi Phase 1, Pune", "lat": 18.5913, "lng": 73.7389},
    {"label": "Wakad, Pimpri-Chinchwad, Pune", "lat": 18.5975, "lng": 73.7644},
    {"label": "Bandra West, Linking Road, Mumbai", "lat": 19.0596, "lng": 72.8295},
    {"label": "Andheri West, Veera Desai Road, Mumbai", "lat": 19.1364, "lng": 72.8296},
    {"label": "Dadar East, Mumbai", "lat": 19.0178, "lng": 72.8478},
    {"label": "Connaught Place, New Delhi", "lat": 28.6315, "lng": 77.2167},
    {"label": "Saket District Centre, New Delhi", "lat": 28.5245, "lng": 77.2066},
    {"label": "T Nagar, Pondy Bazaar, Chennai", "lat": 13.0418, "lng": 80.2341},
    {"label": "Anna Nagar East, Chennai", "lat": 13.0850, "lng": 80.2101},
    {"label": "Salt Lake Sector V, Kolkata", "lat": 22.5726, "lng": 88.4310},
    {"label": "SG Highway, Navrangpura, Ahmedabad", "lat": 23.0396, "lng": 72.5566},
]


@app.get("/api/locations/suggest")
def suggest_indian_locations(q: str = Query(default="", max_length=120)) -> dict:
    """Fast built-in Indian locality recommendations with exact coordinates."""
    query = q.strip().lower()
    if not query:
        return {"suggestions": _INDIAN_LOCATIONS[:8]}
    matches = [loc for loc in _INDIAN_LOCATIONS if query in loc["label"].lower()]
    if not matches:
        tokens = [tok for tok in query.split() if len(tok) >= 2]
        matches = [loc for loc in _INDIAN_LOCATIONS if any(tok in loc["label"].lower() for tok in tokens)]
    return {"suggestions": matches[:8]}


@app.get("/api/health")
def health_check() -> dict:
    fb = get_firebase_status()
    return {
        "status": "ok",
        "service": "RescuePlate AI RBAC API",
        "region": "Bengaluru, India",
        "currency": "INR",
        "roles": ["DONOR", "RECEIVER", "RIDER", "ADMIN"],
        "firebase_admin_enabled": fb["enabled"],
    }


@app.post("/api/walkthrough", status_code=201)
def submit_walkthrough(payload: WalkthroughRequest, db: Session = Depends(get_db)) -> dict:
    db.add(WalkthroughLead(name=payload.name.strip(), org=payload.org.strip(), email=payload.email, note=payload.note.strip()))
    db.commit()
    return {"status": "requested", "email": payload.email}


@app.post("/api/newsletter", status_code=201)
def submit_newsletter(payload: NewsletterRequest, db: Session = Depends(get_db)) -> dict:
    if not db.query(NewsletterLead).filter(NewsletterLead.email == payload.email).first():
        db.add(NewsletterLead(email=payload.email))
        db.commit()
    return {"status": "subscribed", "email": payload.email}


# Register modular routers
app.include_router(auth_router)
app.include_router(donor_router)
app.include_router(receiver_router)
app.include_router(rider_router)
app.include_router(admin_router)

# Static assets & frontend src
assets_dir = FRONTEND_DIR / "assets"
if assets_dir.exists():
    app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")
src_dir = FRONTEND_DIR / "src"
if src_dir.exists():
    app.mount("/src", StaticFiles(directory=str(src_dir)), name="src")


# -------------------- Separate Portal Page Routes --------------------

def _serve_auth_page() -> FileResponse:
    return FileResponse(str(FRONTEND_DIR / "portal-auth.html"))


def _serve_portal_page() -> FileResponse:
    return FileResponse(str(FRONTEND_DIR / "portal.html"))


# Landing
@app.get("/")
def serve_landing() -> FileResponse:
    return FileResponse(str(FRONTEND_DIR / "index.html"))


# Role selection & separate login / register pages (NO /admin/register!)
for auth_route in (
    "/login",
    "/donor/login",
    "/receiver/login",
    "/rider/login",
    "/admin/login",
    "/donor/register",
    "/receiver/register",
    "/rider/register",
):
    app.add_api_route(auth_route, _serve_auth_page, methods=["GET"], include_in_schema=False)

# Protected portal pages (enforced by frontend guard + backend RBAC API!)
for portal_route in (
    "/donor/dashboard",
    "/donor/donations",
    "/donor/donate",
    "/donor/forecast",
    "/donor/profile",
    "/donor/notifications",
    "/receiver/dashboard",
    "/receiver/available-food",
    "/receiver/claims",
    "/receiver/profile",
    "/receiver/notifications",
    "/rider/dashboard",
    "/rider/tasks",
    "/rider/active-delivery",
    "/rider/history",
    "/rider/profile",
    "/rider/notifications",
    "/admin/dashboard",
    "/admin/users",
    "/admin/donations",
    "/admin/deliveries",
    "/admin/analytics",
    "/403",
):
    app.add_api_route(portal_route, _serve_portal_page, methods=["GET"], include_in_schema=False)


@app.get("/{filename}")
def serve_static_root(filename: str) -> FileResponse:
    allowed = {
        "index.html",
        "styles.css",
        "script.js",
        "portal-auth.html",
        "portal-auth.css",
        "portal-auth.js",
        "portal.html",
        "portal.css",
        "portal.js",
        "dashboard.html",
        "dashboard.css",
        "dashboard.js",
    }
    if filename not in allowed:
        raise HTTPException(status_code=404, detail="File not found")
    return FileResponse(str(FRONTEND_DIR / filename))
