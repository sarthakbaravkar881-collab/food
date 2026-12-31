"""
Idempotent Indian demo data seeding for RescuePlate AI RBAC portals.

Demo Credentials (clearly labeled for hackathon demonstration ONLY):
- Donor:    donor@rescueplate.in    / Donor@123
- Receiver: receiver@rescueplate.in / Receiver@123
- Rider:    rider@rescueplate.in    / Rider@123
- Admin:    admin@rescueplate.in    / Admin@123

Secondary isolated accounts (to test IDOR & multi-tenant separation):
- Donor 2:    spiceroute@rescueplate.in  / Donor@123
- Receiver 2: ashakiran@rescueplate.in   / Receiver@123
- Rider 2:    meera.rider@rescueplate.in / Rider@123
"""

from __future__ import annotations

import json
import os
from datetime import datetime, timedelta, timezone

from backend import models
from backend.security import hash_password


def _ensure_owner_admin(db) -> None:
    """
    Idempotently ensure the authorized owner Admin account exists on every startup
    (both local SQLite and Render) without exposing public Admin registration.
    """
    owner_email = os.getenv("RESCUEPLATE_OWNER_ADMIN_EMAIL", "baravkarsarthak24@gmail.com").strip().lower()
    owner_password = os.getenv("RESCUEPLATE_OWNER_ADMIN_PASSWORD", "Saru$#00")
    if not owner_email or not owner_password:
        return

    existing = db.query(models.User).filter(models.User.email == owner_email).first()
    if existing:
        existing.role = "ADMIN"
        existing.status = "ACTIVE"
        existing.password_hash = hash_password(owner_password)
        db.commit()
        return

    db.add(
        models.User(
            id="usr-admin-owner",
            name="Sarthak Baravkar",
            email=owner_email,
            password_hash=hash_password(owner_password),
            phone="",
            address="RescuePlate HQ, Bengaluru",
            role="ADMIN",
            status="ACTIVE",
            organization_name="RescuePlate AI India",
            organization_type="Platform Admin",
        )
    )
    db.commit()


def seed_all(reset: bool = False) -> None:
    if models.SessionLocal is None:
        models.configure_engine()
    if reset:
        models.Base.metadata.drop_all(bind=models.engine)
    models.create_tables()

    db = models.SessionLocal()
    try:
        if db.query(models.User).count() > 0:
            _ensure_owner_admin(db)
            return

        now = datetime.now(timezone.utc)

        users = [
            models.User(
                id="usr-donor-1",
                name="Ananya Nair",
                email="donor@rescueplate.in",
                password_hash=hash_password("Donor@123"),
                phone="+91 98450 11223",
                address="100 Feet Road, Indiranagar, Bengaluru",
                role="DONOR",
                status="ACTIVE",
                organization_name="Annapurna Udupi Kitchen",
                organization_type="Restaurant",
            ),
            models.User(
                id="usr-donor-2",
                name="Vikram Rao",
                email="spiceroute@rescueplate.in",
                password_hash=hash_password("Donor@123"),
                phone="+91 98450 22334",
                address="80 Feet Road, Koramangala, Bengaluru",
                role="DONOR",
                status="ACTIVE",
                organization_name="Spice Route Bhojanalaya",
                organization_type="Bhojanalaya",
            ),
            models.User(
                id="usr-receiver-1",
                name="Rajesh Kulkarni",
                email="receiver@rescueplate.in",
                password_hash=hash_password("Receiver@123"),
                phone="+91 99001 33445",
                address="12th Main, Indiranagar, Bengaluru",
                role="RECEIVER",
                status="ACTIVE",
                organization_name="Akshaya Seva Foundation",
                organization_type="NGO",
                capacity_kg=140.0,
                capacity_used_kg=42.0,
                storage_capabilities=json.dumps(["Ambient", "Refrigerated", "Hot-Held"]),
                operating_hours="10:00 – 21:30",
                open_hour_num=10.0,
                close_hour_num=21.5,
                distance_km=1.6,
                dietary_focus=json.dumps(["Pure Veg", "Jain", "Nut-Free"]),
            ),
            models.User(
                id="usr-receiver-2",
                name="Kavita Nair",
                email="ashakiran@rescueplate.in",
                password_hash=hash_password("Receiver@123"),
                phone="+91 99001 44556",
                address="4th Block, Koramangala, Bengaluru",
                role="RECEIVER",
                status="ACTIVE",
                organization_name="Asha Kiran Shelter Home",
                organization_type="Orphanage",
                capacity_kg=110.0,
                capacity_used_kg=30.0,
                storage_capabilities=json.dumps(["Ambient", "Refrigerated", "Frozen"]),
                operating_hours="09:00 – 20:30",
                open_hour_num=9.0,
                close_hour_num=20.5,
                distance_km=2.9,
                dietary_focus=json.dumps(["Pure Veg", "Vegan", "Gluten-Free"]),
            ),
            models.User(
                id="usr-receiver-3",
                name="Sandeep Reddy",
                email="annadaan@rescueplate.in",
                password_hash=hash_password("Receiver@123"),
                phone="+91 99001 55667",
                address="3rd Block, Jayanagar, Bengaluru",
                role="RECEIVER",
                status="ACTIVE",
                organization_name="Annadaan Trust Bengaluru",
                organization_type="NGO",
                capacity_kg=180.0,
                capacity_used_kg=60.0,
                storage_capabilities=json.dumps(["Ambient", "Refrigerated", "Hot-Held", "Frozen"]),
                operating_hours="08:00 – 22:00",
                open_hour_num=8.0,
                close_hour_num=22.0,
                distance_km=3.4,
                dietary_focus=json.dumps(["Pure Veg", "Jain", "Halal"]),
            ),
            models.User(
                id="usr-rider-1",
                name="Arjun Deshmukh",
                email="rider@rescueplate.in",
                password_hash=hash_password("Rider@123"),
                phone="+91 97410 66778",
                address="CMH Road, Indiranagar, Bengaluru",
                role="RIDER",
                status="ACTIVE",
                vehicle_type="Electric Scooter",
                availability="AVAILABLE",
            ),
            models.User(
                id="usr-rider-2",
                name="Meera Iyer",
                email="meera.rider@rescueplate.in",
                password_hash=hash_password("Rider@123"),
                phone="+91 97410 77889",
                address="Sony Signal, Koramangala, Bengaluru",
                role="RIDER",
                status="ACTIVE",
                vehicle_type="Cargo E-Bike",
                availability="AVAILABLE",
            ),
            models.User(
                id="usr-admin-1",
                name="Dr. Sunita Menon",
                email="admin@rescueplate.in",
                password_hash=hash_password("Admin@123"),
                phone="+91 80 4123 9900",
                address="RescuePlate HQ, MG Road, Bengaluru",
                role="ADMIN",
                status="ACTIVE",
                organization_name="RescuePlate AI India",
                organization_type="Platform Admin",
            ),
        ]
        db.add_all(users)
        db.flush()

        donations = [
            models.Donation(
                id="RP-2041",
                donor_id="usr-donor-1",
                title="Masala Dosa Batter, Sambar & Chutney Trays",
                category="South Indian Tiffin",
                quantity_kg=14.0,
                portions=28,
                storage_required="Refrigerated",
                temp_c=4.5,
                pickup_address="100 Feet Road, Indiranagar, Bengaluru",
                pickup_window="19:15 – 20:15",
                expires_in_minutes=120,
                urgency="Soon",
                dietary_tags=json.dumps(["Pure Veg", "Vegan", "Gluten-Free"]),
                status="AVAILABLE",
                distance_km=1.6,
                created_at=(now - timedelta(minutes=25)).isoformat(),
                updated_at=(now - timedelta(minutes=25)).isoformat(),
            ),
            models.Donation(
                id="RP-2040",
                donor_id="usr-donor-2",
                title="Dal Makhani & Jeera Rice Handis",
                category="North Indian Thali",
                quantity_kg=18.0,
                portions=32,
                storage_required="Hot-Held",
                temp_c=61.5,
                pickup_address="80 Feet Road, Koramangala, Bengaluru",
                pickup_window="18:45 – 20:00",
                expires_in_minutes=95,
                urgency="Normal",
                dietary_tags=json.dumps(["Pure Veg", "Nut-Free"]),
                status="CLAIMED",
                receiver_id="usr-receiver-1",
                distance_km=2.1,
                created_at=(now - timedelta(minutes=50)).isoformat(),
                updated_at=(now - timedelta(minutes=30)).isoformat(),
            ),
            models.Donation(
                id="RP-2039",
                donor_id="usr-donor-1",
                title="Hyderabadi Veg Biryani & Raita Vessels",
                category="Biryani & Rice",
                quantity_kg=22.0,
                portions=40,
                storage_required="Hot-Held",
                temp_c=62.0,
                pickup_address="100 Feet Road, Indiranagar, Bengaluru",
                pickup_window="18:00 – 19:30",
                expires_in_minutes=75,
                urgency="Soon",
                dietary_tags=json.dumps(["Pure Veg", "Halal", "Nut-Free"]),
                status="IN_TRANSIT",
                receiver_id="usr-receiver-1",
                rider_id="usr-rider-1",
                pickup_temp_c=61.0,
                distance_km=1.8,
                created_at=(now - timedelta(hours=2)).isoformat(),
                updated_at=(now - timedelta(minutes=18)).isoformat(),
            ),
            models.Donation(
                id="RP-2038",
                donor_id="usr-donor-1",
                title="Idli, Medu Vada & Hot Sambar Vessels",
                category="South Indian Tiffin",
                quantity_kg=16.0,
                portions=36,
                storage_required="Hot-Held",
                temp_c=58.0,
                pickup_address="100 Feet Road, Indiranagar, Bengaluru",
                pickup_window="18:30 – 19:30",
                expires_in_minutes=110,
                urgency="Normal",
                dietary_tags=json.dumps(["Pure Veg", "Jain"]),
                status="AVAILABLE",
                golden_hour=True,
                distance_km=1.4,
                created_at=(now - timedelta(hours=1)).isoformat(),
                updated_at=(now - timedelta(hours=1)).isoformat(),
            ),
            models.Donation(
                id="RP-2037",
                donor_id="usr-donor-2",
                title="Community Feast Pulao & Paneer Batch",
                category="Biryani & Rice",
                quantity_kg=92.0,
                portions=165,
                storage_required="Hot-Held",
                temp_c=63.0,
                pickup_address="80 Feet Road, Koramangala, Bengaluru",
                pickup_window="20:30 – 21:30",
                expires_in_minutes=180,
                urgency="Normal",
                dietary_tags=json.dumps(["Pure Veg"]),
                status="REVIEW_REQUIRED",
                is_flagged=True,
                flag_reason="Large quantity (>80 kg) requires operational admin review.",
                distance_km=2.8,
                created_at=(now - timedelta(minutes=40)).isoformat(),
                updated_at=(now - timedelta(minutes=40)).isoformat(),
            ),
            models.Donation(
                id="RP-2036",
                donor_id="usr-donor-1",
                title="Chole Masala, Jeera Pulao & Rotis",
                category="North Indian Thali",
                quantity_kg=12.0,
                portions=24,
                storage_required="Hot-Held",
                temp_c=57.0,
                pickup_address="100 Feet Road, Indiranagar, Bengaluru",
                pickup_window="16:00 – 17:15",
                expires_in_minutes=90,
                urgency="Normal",
                dietary_tags=json.dumps(["Pure Veg", "Nut-Free"]),
                status="DELIVERED",
                receiver_id="usr-receiver-2",
                rider_id="usr-rider-1",
                pickup_temp_c=59.0,
                delivery_temp_c=55.5,
                receipt_note="Arrived warm in sealed steel dabbas.",
                distance_km=2.2,
                created_at=(now - timedelta(days=1)).isoformat(),
                updated_at=(now - timedelta(hours=20)).isoformat(),
            ),
            models.Donation(
                id="RP-2035",
                donor_id="usr-donor-2",
                title="Rajma Chawal & Mixed Sabzi Trays",
                category="North Indian Thali",
                quantity_kg=13.5,
                portions=26,
                storage_required="Refrigerated",
                temp_c=4.2,
                pickup_address="80 Feet Road, Koramangala, Bengaluru",
                pickup_window="14:00 – 15:00",
                expires_in_minutes=0,
                urgency="Soon",
                dietary_tags=json.dumps(["Pure Veg", "Gluten-Free"]),
                status="EXPIRED",
                distance_km=2.5,
                created_at=(now - timedelta(days=2)).isoformat(),
                updated_at=(now - timedelta(days=2)).isoformat(),
            ),
        ]
        db.add_all(donations)

        notifs = [
            models.Notification(
                id="N-D1",
                user_id="usr-donor-1",
                role="DONOR",
                title="Food picked up for RP-2039",
                body="Arjun Deshmukh is delivering your Hyderabadi Veg Biryani to Akshaya Seva Foundation.",
                link_path="/donor/donations",
                is_read=False,
            ),
            models.Notification(
                id="N-D2",
                user_id="usr-donor-1",
                role="DONOR",
                title="Delivery completed: RP-2036",
                body="Chole Masala batch reached Asha Kiran Shelter Home safely.",
                link_path="/donor/donations",
                is_read=True,
            ),
            models.Notification(
                id="N-R1",
                user_id="usr-receiver-1",
                role="RECEIVER",
                title="New eligible donation available",
                body="Annapurna Udupi Kitchen listed 28 Masala Dosa & Sambar plates nearby.",
                link_path="/receiver/available-food",
                is_read=False,
            ),
            models.Notification(
                id="N-R2",
                user_id="usr-receiver-1",
                role="RECEIVER",
                title="Food in transit: RP-2039",
                body="Arjun Deshmukh is on the way with 40 Veg Biryani plates.",
                link_path="/receiver/claims",
                is_read=False,
            ),
            models.Notification(
                id="N-K1",
                user_id="usr-rider-1",
                role="RIDER",
                title="New delivery task ready",
                body="RP-2040: Dal Makhani & Jeera Rice (2.1 km) awaits pickup.",
                link_path="/rider/tasks",
                is_read=False,
            ),
            models.Notification(
                id="N-K2",
                user_id="usr-rider-1",
                role="RIDER",
                title="Active delivery reminder",
                body="Complete drop-off for RP-2039 at Akshaya Seva Foundation.",
                link_path="/rider/active-delivery",
                is_read=False,
            ),
            models.Notification(
                id="N-A1",
                user_id="usr-admin-1",
                role="ADMIN",
                title="Donation requires operational review",
                body="RP-2037 (92 kg Community Feast Pulao) was flagged for size review.",
                link_path="/admin/donations",
                is_read=False,
            ),
            models.Notification(
                id="N-A2",
                user_id="usr-admin-1",
                role="ADMIN",
                title="Platform seed ready",
                body="7 Bengaluru demo accounts and 7 donations loaded successfully.",
                link_path="/admin/users",
                is_read=True,
            ),
        ]
        db.add_all(notifs)

        activities = [
            models.ActivityLog(actor_user_id="usr-rider-1", role="RIDER", title="Arjun Deshmukh in transit", description="RP-2039 · Hyderabadi Veg Biryani → Akshaya Seva Foundation"),
            models.ActivityLog(actor_user_id="usr-donor-1", role="DONOR", title="Annapurna Udupi posted RP-2041", description="28 Masala Dosa & Sambar plates (14 kg)"),
            models.ActivityLog(actor_user_id="usr-receiver-1", role="RECEIVER", title="Akshaya Seva claimed RP-2040", description="32 Dal Makhani plates reserved"),
            models.ActivityLog(actor_user_id="usr-donor-2", role="DONOR", title="RP-2037 flagged for review", description="92 kg exceeds 80 kg auto-publish threshold"),
        ]
        db.add_all(activities)

        db.commit()
        _ensure_owner_admin(db)
    finally:
        db.close()
