"""
SQLAlchemy 2.x ORM models for RescuePlate AI RBAC & Shared Donation Workflow.
"""

from __future__ import annotations

import json
import os
import secrets
from datetime import datetime, timezone
from pathlib import Path

from sqlalchemy import (
    Boolean,
    Column,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    create_engine,
    event,
)
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

DEFAULT_DB_PATH = Path(__file__).resolve().parent / "rescueplate_auth.db"

ROLES = ("DONOR", "RECEIVER", "RIDER", "ADMIN")

DONATION_STATUSES = (
    "PENDING",
    "REVIEW_REQUIRED",
    "AVAILABLE",
    "CLAIMED",
    "RIDER_ASSIGNED",
    "PICKED_UP",
    "IN_TRANSIT",
    "DELIVERED",
    "CANCELLED",
    "EXPIRED",
    "REJECTED",
)


class Base(DeclarativeBase):
    pass


def _utcnow_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True)
    name = Column(String(120), nullable=False)
    email = Column(String(160), unique=True, index=True, nullable=False)
    firebase_uid = Column(String(128), unique=True, index=True, nullable=True)
    password_hash = Column(String(256), nullable=False)
    phone = Column(String(30), default="")
    address = Column(String(250), default="")
    role = Column(String(20), nullable=False, index=True)  # DONOR | RECEIVER | RIDER | ADMIN
    status = Column(String(20), nullable=False, default="ACTIVE")  # ACTIVE | SUSPENDED

    # Role-specific profile attributes
    organization_name = Column(String(160), default="")
    organization_type = Column(String(80), default="")
    capacity_kg = Column(Float, default=0.0)
    capacity_used_kg = Column(Float, default=0.0)
    storage_capabilities = Column(Text, default="[]")  # JSON list
    operating_hours = Column(String(60), default="")
    open_hour_num = Column(Float, default=9.0)
    close_hour_num = Column(Float, default=21.0)
    distance_km = Column(Float, default=2.0)
    dietary_focus = Column(Text, default="[]")  # JSON list
    vehicle_type = Column(String(60), default="")
    availability = Column(String(20), default="AVAILABLE")  # AVAILABLE | BUSY | OFFLINE

    created_at = Column(String(40), default=_utcnow_iso)

    def to_safe_dict(self) -> dict:
        """Public/authenticated profile serializer — NEVER includes password_hash."""
        return {
            "id": self.id,
            "firebase_uid": self.firebase_uid,
            "name": self.name,
            "email": self.email,
            "phone": self.phone or "",
            "address": self.address or "",
            "role": self.role,
            "status": self.status,
            "organization_name": self.organization_name or "",
            "organization_type": self.organization_type or "",
            "capacity_kg": float(self.capacity_kg or 0),
            "capacity_used_kg": float(self.capacity_used_kg or 0),
            "available_capacity_kg": max(0.0, round(float(self.capacity_kg or 0) - float(self.capacity_used_kg or 0), 1)),
            "storage_capabilities": json.loads(self.storage_capabilities or "[]"),
            "operating_hours": self.operating_hours or "",
            "dietary_focus": json.loads(self.dietary_focus or "[]"),
            "vehicle_type": self.vehicle_type or "",
            "availability": self.availability or "AVAILABLE",
            "created_at": self.created_at,
        }


class Donation(Base):
    __tablename__ = "donations"

    id = Column(String(20), primary_key=True)
    parent_donation_id = Column(String(20), nullable=True, index=True)
    donor_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    receiver_id = Column(String(36), ForeignKey("users.id"), nullable=True, index=True)
    rider_id = Column(String(36), ForeignKey("users.id"), nullable=True, index=True)

    title = Column(String(160), nullable=False)
    category = Column(String(80), nullable=False)
    image_url = Column(String(400), default="")
    quantity_kg = Column(Float, nullable=False)
    portions = Column(Integer, nullable=False)
    storage_required = Column(String(40), nullable=False, default="Refrigerated")
    temp_c = Column(Float, default=55.0)
    pickup_address = Column(String(250), default="")
    pickup_lat = Column(Float, nullable=True)
    pickup_lng = Column(Float, nullable=True)
    dropoff_address = Column(String(250), default="")
    dropoff_lat = Column(Float, nullable=True)
    dropoff_lng = Column(Float, nullable=True)
    pickup_window = Column(String(80), nullable=False)
    expires_in_minutes = Column(Integer, default=120)
    urgency = Column(String(20), default="Normal")
    dietary_tags = Column(Text, default="[]")  # JSON list

    status = Column(String(30), nullable=False, default="AVAILABLE", index=True)
    is_flagged = Column(Boolean, default=False)
    flag_reason = Column(String(200), default="")
    review_note = Column(String(240), default="")
    golden_hour = Column(Boolean, default=False)

    pickup_temp_c = Column(Float, nullable=True)
    delivery_temp_c = Column(Float, nullable=True)
    rider_lat = Column(Float, nullable=True)
    rider_lng = Column(Float, nullable=True)
    rider_location_updated_at = Column(String(40), nullable=True)
    delivery_code = Column(String(12), nullable=True)
    delivery_verified = Column(Boolean, default=False)
    receipt_note = Column(String(240), default="")
    distance_km = Column(Float, default=1.8)

    created_at = Column(String(40), default=_utcnow_iso)
    updated_at = Column(String(40), default=_utcnow_iso)


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(String(40), primary_key=True)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    role = Column(String(20), nullable=False)
    title = Column(String(160), nullable=False)
    body = Column(String(300), nullable=False)
    link_path = Column(String(120), default="")
    is_read = Column(Boolean, default=False)
    created_at = Column(String(40), default=_utcnow_iso)

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "user_id": self.user_id,
            "role": self.role,
            "title": self.title,
            "body": self.body,
            "link_path": self.link_path,
            "is_read": bool(self.is_read),
            "created_at": self.created_at,
        }


class ActivityLog(Base):
    __tablename__ = "activity_logs"

    id = Column(Integer, primary_key=True, autoincrement=True)
    actor_user_id = Column(String(36), nullable=True)
    role = Column(String(20), nullable=False)
    title = Column(String(160), nullable=False)
    description = Column(String(300), default="")
    created_at = Column(String(40), default=_utcnow_iso)


class WalkthroughLead(Base):
    __tablename__ = "walkthrough_leads"

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(120), nullable=False)
    org = Column(String(140), nullable=False)
    email = Column(String(160), nullable=False)
    note = Column(Text, default="")
    created_at = Column(String(40), default=_utcnow_iso)


class NewsletterLead(Base):
    __tablename__ = "newsletter_leads"

    id = Column(Integer, primary_key=True, autoincrement=True)
    email = Column(String(160), unique=True, nullable=False)
    created_at = Column(String(40), default=_utcnow_iso)


# Engine & Session management
engine = None
SessionLocal = None


def _build_default_url() -> str:
    env_path = os.getenv("RESCUEPLATE_DB_PATH")
    db_path = Path(env_path) if env_path else DEFAULT_DB_PATH
    db_path.parent.mkdir(parents=True, exist_ok=True)
    return f"sqlite:///{db_path.as_posix()}"


def configure_engine(db_url: str | None = None) -> None:
    global engine, SessionLocal
    url = db_url or _build_default_url()
    connect_args = {"check_same_thread": False, "timeout": 15} if url.startswith("sqlite") else {}
    engine = create_engine(url, connect_args=connect_args, future=True)

    if url.startswith("sqlite"):
        @event.listens_for(engine, "connect")
        def _set_sqlite_pragma(dbapi_conn, _conn_record):
            cursor = dbapi_conn.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.execute("PRAGMA busy_timeout=10000")
            cursor.close()

    SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)


def migrate_db() -> None:
    """
    Safe, idempotent SQLite schema migration.
    Adds `firebase_uid` on `users` and `delivery_code` / `delivery_verified`
    on `donations` without deleting any existing records.
    """
    if engine is None:
        configure_engine()
    if not str(engine.url).startswith("sqlite"):
        return
    with engine.begin() as conn:
        cols = [row[1] for row in conn.exec_driver_sql("PRAGMA table_info(users)").fetchall()]
        if cols and "firebase_uid" not in cols:
            conn.exec_driver_sql("ALTER TABLE users ADD COLUMN firebase_uid VARCHAR(128)")
        conn.exec_driver_sql(
            "CREATE UNIQUE INDEX IF NOT EXISTS ix_users_firebase_uid ON users(firebase_uid)"
        )

        don_cols = [row[1] for row in conn.exec_driver_sql("PRAGMA table_info(donations)").fetchall()]
        if don_cols:
            if "parent_donation_id" not in don_cols:
                conn.exec_driver_sql("ALTER TABLE donations ADD COLUMN parent_donation_id VARCHAR(20)")
            if "rider_lat" not in don_cols:
                conn.exec_driver_sql("ALTER TABLE donations ADD COLUMN rider_lat FLOAT")
            if "rider_lng" not in don_cols:
                conn.exec_driver_sql("ALTER TABLE donations ADD COLUMN rider_lng FLOAT")
            if "rider_location_updated_at" not in don_cols:
                conn.exec_driver_sql("ALTER TABLE donations ADD COLUMN rider_location_updated_at VARCHAR(40)")
            if "image_url" not in don_cols:
                conn.exec_driver_sql("ALTER TABLE donations ADD COLUMN image_url VARCHAR(400) DEFAULT ''")
            if "pickup_lat" not in don_cols:
                conn.exec_driver_sql("ALTER TABLE donations ADD COLUMN pickup_lat FLOAT")
            if "pickup_lng" not in don_cols:
                conn.exec_driver_sql("ALTER TABLE donations ADD COLUMN pickup_lng FLOAT")
            if "dropoff_address" not in don_cols:
                conn.exec_driver_sql("ALTER TABLE donations ADD COLUMN dropoff_address VARCHAR(250) DEFAULT ''")
            if "dropoff_lat" not in don_cols:
                conn.exec_driver_sql("ALTER TABLE donations ADD COLUMN dropoff_lat FLOAT")
            if "dropoff_lng" not in don_cols:
                conn.exec_driver_sql("ALTER TABLE donations ADD COLUMN dropoff_lng FLOAT")
            if "delivery_code" not in don_cols:
                conn.exec_driver_sql("ALTER TABLE donations ADD COLUMN delivery_code VARCHAR(12)")
            if "delivery_verified" not in don_cols:
                conn.exec_driver_sql("ALTER TABLE donations ADD COLUMN delivery_verified BOOLEAN DEFAULT 0")
            # Backfill any existing active/claimed/in-transit rows missing a handover code
            active_rows = conn.exec_driver_sql(
                "SELECT id FROM donations WHERE status IN ('CLAIMED', 'RIDER_ASSIGNED', 'PICKED_UP', 'IN_TRANSIT') "
                "AND (delivery_code IS NULL OR delivery_code = '')"
            ).fetchall()
            for (don_id,) in active_rows:
                code = f"{secrets.randbelow(900000) + 100000}"
                conn.exec_driver_sql(
                    "UPDATE donations SET delivery_code = ? WHERE id = ?",
                    (code, don_id),
                )


def create_tables() -> None:
    if engine is None:
        configure_engine()
    Base.metadata.create_all(bind=engine)
    migrate_db()


def get_db():
    if SessionLocal is None:
        configure_engine()
    db: Session = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# Initialize default engine on import
configure_engine()
