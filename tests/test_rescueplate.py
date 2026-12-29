"""
Test-Driven Development (TDD) test suite for RescuePlate AI (Indian Edition).

Covers:
- Indian localization across demo kitchens, NGOs, dishes, and currency metadata
- Explainable food demand forecasting (estimate)
- Rule-based smart NGO matching (100-point rubric)
- Complete donation lifecycle: create -> claim -> assign -> pickup -> deliver -> verify
- Duplicate claim prevention (HTTP 409)
- Strict state machine transition guards (HTTP 409)
- Analytics live updates, notifications, settings, CSV export, and demo reset
- Landing page form persistence & validation
"""

from __future__ import annotations

import os
import tempfile
from pathlib import Path

import pytest
from fastapi.testclient import TestClient


@pytest.fixture()
def client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    """Create an isolated FastAPI TestClient backed by a fresh temporary SQLite DB."""
    db_file = tmp_path / "test_rescueplate.db"
    monkeypatch.setenv("RESCUEPLATE_DB_PATH", str(db_file))

    from backend import database, main

    database.configure_db_path(str(db_file))
    database.init_db(reset=True)

    with TestClient(main.app) as test_client:
        yield test_client


def test_health_and_static_routes(client: TestClient):
    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["currency"] == "INR"
    assert body["region"] == "Bengaluru, India"

    assert client.get("/").status_code == 200
    assert client.get("/dashboard.html").status_code == 200
    assert client.get("/nonexistent-file.xyz").status_code == 404


def test_indian_seed_data_loaded(client: TestClient):
    profiles = client.get("/api/forecast/profiles").json()["profiles"]
    ids = {p["id"] for p in profiles}
    assert {"annapurna-udupi", "spice-route", "vidyapeeth-mess"}.issubset(ids)

    ngos = client.get("/api/ngos").json()["ngos"]
    ngo_names = {n["name"] for n in ngos}
    assert "Akshaya Seva Foundation" in ngo_names
    assert "Asha Kiran Shelter Home" in ngo_names
    assert len(ngos) >= 6

    donations = client.get("/api/donations").json()["donations"]
    assert len(donations) >= 6
    titles = " ".join(d["title"] for d in donations)
    assert any(k in titles for k in ["Dal Makhani", "Masala Dosa", "Veg Biryani", "Idli"])


def test_forecast_is_explainable_estimate(client: TestClient):
    res = client.post(
        "/api/forecast",
        json={
            "profile_id": "annapurna-udupi",
            "expected_attendance": 210,
            "day_of_week": "Saturday",
            "safety_buffer_pct": 8,
            "weather": "Monsoon",
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["is_estimate"] is True
    assert data["predicted_qty"] > 0
    assert data["suggested_prep_qty"] >= data["predicted_qty"]
    assert data["estimated_surplus_qty"] == data["suggested_prep_qty"] - data["predicted_qty"]
    assert len(data["explanation"]) >= 5
    assert "accuracy" not in data
    assert "confidence" not in data


def test_ngo_matching_rule_based_100pt_rubric(client: TestClient):
    res = client.post(
        "/api/match-ngos",
        json={
            "quantity_portions": 35,
            "storage_required": "Frozen",
            "expires_in_minutes": 90,
            "pickup_time": "18:30",
            "dietary_tags": ["Pure Veg", "Jain"],
            "max_distance_km": 12,
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["recommendation_type"] == "rule_based"
    assert sum(data["rubric"].values()) == 100

    recs = data["recommendations"]
    assert len(recs) >= 6
    scores = [r["score"] for r in recs]
    assert scores == sorted(scores, reverse=True)

    for r in recs:
        bd = r["breakdown"]
        bd_total = sum(v["earned"] for v in bd.values())
        assert bd_total == r["score"]
        assert 0 <= r["score"] <= 100
        assert r["reasons"] or r["warnings"]

    # Freezer-capable NGO should outrank ambient-only paused NGO
    assert "Frozen" in recs[0]["storage_types"]


def test_full_donation_lifecycle_and_analytics(client: TestClient):
    before = client.get("/api/analytics?role=donor&range=30d").json()
    before_meals = before["kpis"]["meals_rescued"]

    # 1. Donor creates Indian surplus donation
    create = client.post(
        "/api/donations",
        json={
            "title": "Paneer Butter Masala & Tandoori Roti Trays",
            "category": "North Indian Thali",
            "portions": 30,
            "weight_kg": 16.5,
            "temp_c": 62.0,
            "window": "7:30 – 8:30 PM",
            "urgency": "Soon",
            "tags": ["Pure Veg", "Nut-Free"],
        },
    )
    assert create.status_code == 201
    don = create.json()
    don_id = don["id"]
    assert don["status"] == "available"

    # 2. Cannot skip straight to transit or deliver before claiming
    assert client.post(f"/api/donations/{don_id}/pickup", json={"temp_c": 60}).status_code == 409
    assert client.post(f"/api/donations/{don_id}/deliver").status_code == 409
    assert client.post(f"/api/donations/{don_id}/accept").status_code == 409

    # 3. Receiver claims donation
    claim1 = client.post(
        f"/api/donations/{don_id}/claim",
        json={"receiver_id": "NGO-01", "receiver_name": "Akshaya Seva Foundation"},
    )
    assert claim1.status_code == 200
    assert claim1.json()["status"] == "claimed"

    # 4. DUPLICATE claim must fail with 409 Conflict!
    claim2 = client.post(
        f"/api/donations/{don_id}/claim",
        json={"receiver_id": "NGO-02", "receiver_name": "Asha Kiran Shelter Home"},
    )
    assert claim2.status_code == 409

    # 5. Cannot delete a claimed donation
    assert client.delete(f"/api/donations/{don_id}").status_code == 409

    # 6. Cannot jump straight from claimed to delivered or verified
    assert client.post(f"/api/donations/{don_id}/deliver").status_code == 409
    assert client.post(f"/api/donations/{don_id}/verify", json={"temp_c": 58}).status_code == 409

    # 7. Receiver releases and re-claims to verify capacity & status reset
    rel = client.post(f"/api/donations/{don_id}/release")
    assert rel.status_code == 200
    assert rel.json()["status"] == "available"

    claim3 = client.post(
        f"/api/donations/{don_id}/claim",
        json={"receiver_id": "NGO-01", "receiver_name": "Akshaya Seva Foundation"},
    )
    assert claim3.status_code == 200

    # 8. Rider accepts -> picks up -> delivers
    acc = client.post(f"/api/donations/{don_id}/accept", json={"rider_name": "Arjun Deshmukh"})
    assert acc.status_code == 200
    assert acc.json()["status"] == "assigned"

    # Duplicate accept blocked
    assert client.post(f"/api/donations/{don_id}/accept", json={"rider_name": "Other Rider"}).status_code == 409

    pick = client.post(f"/api/donations/{don_id}/pickup", json={"temp_c": 59.5})
    assert pick.status_code == 200
    assert pick.json()["status"] == "transit"

    deliv = client.post(f"/api/donations/{don_id}/deliver")
    assert deliv.status_code == 200
    assert deliv.json()["status"] == "delivered"

    # 9. Receiver verifies receipt & arrival temperature
    ver = client.post(
        f"/api/donations/{don_id}/verify",
        json={"temp_c": 56.0, "note": "Sealed steel vessels arrived warm"},
    )
    assert ver.status_code == 200
    assert ver.json()["status"] == "verified"

    # Re-verify blocked
    assert client.post(f"/api/donations/{don_id}/verify", json={"temp_c": 55.0}).status_code == 409

    # 10. Analytics reflect the newly verified 30 meals!
    after = client.get("/api/analytics?role=donor&range=30d").json()
    assert after["kpis"]["meals_rescued"] == before_meals + 30


def test_donor_edit_golden_hour_and_delete_available(client: TestClient):
    create = client.post(
        "/api/donations",
        json={
            "title": "Poha & Upma Morning Trays",
            "category": "South Indian Tiffin",
            "portions": 18,
            "weight_kg": 9.0,
            "temp_c": 45.0,
            "window": "11:00 – 12:00 PM",
            "urgency": "Normal",
            "tags": ["Pure Veg", "Vegan"],
        },
    )
    don_id = create.json()["id"]

    upd = client.patch(f"/api/donations/{don_id}", json={"golden_hour": True, "portions": 20})
    assert upd.status_code == 200
    assert upd.json()["golden_hour"] is True
    assert upd.json()["portions"] == 20

    delete = client.delete(f"/api/donations/{don_id}")
    assert delete.status_code == 200


def test_assign_matched_ngo_creates_claimed_donation(client: TestClient):
    res = client.post(
        "/api/donations/assign-matched",
        json={
            "ngo_id": "NGO-01",
            "quantity_portions": 28,
            "storage_required": "Refrigerated",
            "pickup_time": "19:00",
            "expires_in_minutes": 60,
            "dietary_tags": ["Pure Veg", "Jain"],
        },
    )
    assert res.status_code == 201
    data = res.json()
    assert data["status"] == "claimed"
    assert data["receiver"] == "Akshaya Seva Foundation"


def test_notifications_settings_csv_and_reset(client: TestClient):
    notifs = client.get("/api/notifications?role=donor").json()["notifications"]
    assert len(notifs) >= 1
    assert client.post("/api/notifications/mark-all-read?role=donor").status_code == 200
    unread = [n for n in client.get("/api/notifications?role=donor").json()["notifications"] if not n["read"]]
    assert len(unread) == 0
    assert client.delete("/api/notifications/clear-read?role=donor").status_code == 200

    # Settings update persists
    put_res = client.put(
        "/api/settings/receiver",
        json={"capacity_total": 180, "pickup_window": "4:30 – 9:00 PM", "dietary_prefs": ["Pure Veg", "Jain"]},
    )
    assert put_res.status_code == 200
    assert client.get("/api/settings/receiver").json()["capacity_total"] == 180

    # CSV export includes real rows
    csv_res = client.get("/api/export/csv")
    assert csv_res.status_code == 200
    assert "Dal Makhani" in csv_res.text or "Masala Dosa" in csv_res.text

    # Demo reset restores defaults
    assert client.post("/api/demo/reset").status_code == 200
    assert client.get("/api/settings/receiver").json()["capacity_total"] == 140


def test_landing_page_forms_validate_and_persist(client: TestClient):
    assert client.post("/api/auth/register", json={"role": "donor", "name": "A", "city": "Bengaluru", "email": "bad-email"}).status_code == 422

    reg = client.post(
        "/api/auth/register",
        json={"role": "donor", "name": "Meera Iyer", "city": "Bengaluru", "email": "meera@annapurna.in"},
    )
    assert reg.status_code == 201
    assert reg.json()["dashboard_role"] == "donor"

    wt = client.post(
        "/api/walkthrough",
        json={"name": "Vikram Rao", "org": "Annadaan Trust", "email": "vikram@annadaan.in", "note": "Need evening pickups"},
    )
    assert wt.status_code == 201

    nl = client.post("/api/newsletter", json={"email": "priya@spiceroute.in"})
    assert nl.status_code == 201

    si = client.post("/api/auth/signin", json={"email": "meera@annapurna.in", "password": "secret"})
    assert si.status_code == 200
    assert si.json()["dashboard_role"] == "donor"
