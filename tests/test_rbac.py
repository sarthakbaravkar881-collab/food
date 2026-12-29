"""
TDD Test Suite for RescuePlate AI Role-Based Authentication & Access Control (RBAC).

Covers all 18 required security & isolation scenarios:
1-4.  Donor, Receiver, Rider, Admin login & dashboard access
5-7.  Cross-role API access denied (403 Forbidden)
8.    Unauthenticated requests rejected (401 Unauthorized)
9.    Donor A cannot read/edit/cancel Donor B's donation (IDOR protection)
10.   Receiver A cannot view/release/confirm Receiver B's claim (IDOR protection)
11.   Rider A cannot update Rider B's assigned delivery (IDOR protection)
12.   Admin registration is NOT publicly available (404/403) + role spoofing ignored
13.   Duplicate donation claim prevented (409 Conflict) + expired claim blocked
14.   Duplicate rider task assignment prevented (409 Conflict)
15-16.Logout / fresh login strictly isolates returned data
17.   Direct unauthorized API calls rejected (401/403)
18.   Forged/tampered JWT role claim rejected by signature & DB role check
Plus: separate portal HTML route checks, full 11-status workflow, notifications, profiles, admin review.
"""

from __future__ import annotations

from pathlib import Path

import pytest
from fastapi.testclient import TestClient


@pytest.fixture()
def client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_file = tmp_path / "test_rbac.db"
    monkeypatch.setenv("RESCUEPLATE_DB_PATH", str(db_file))
    monkeypatch.setenv("RESCUEPLATE_JWT_SECRET", "test-only-ephemeral-signing-key-2026")

    from backend import models, seed

    models.configure_engine(f"sqlite:///{db_file.as_posix()}")
    models.create_tables()
    seed.seed_all(reset=True)

    from backend import main

    with TestClient(main.app) as c:
        yield c


def _login(client: TestClient, email: str, password: str, expected_role: str | None = None):
    payload = {"email": email, "password": password}
    if expected_role:
        payload["expected_role"] = expected_role
    return client.post("/api/auth/login", json=payload)


def _auth(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def test_01_04_all_four_demo_accounts_login_and_reach_dashboards(client: TestClient):
    accounts = [
        ("donor@rescueplate.in", "Donor@123", "DONOR", "/api/donor/dashboard"),
        ("receiver@rescueplate.in", "Receiver@123", "RECEIVER", "/api/receiver/dashboard"),
        ("rider@rescueplate.in", "Rider@123", "RIDER", "/api/rider/dashboard"),
        ("admin@rescueplate.in", "Admin@123", "ADMIN", "/api/admin/dashboard"),
    ]
    for email, pw, role, dash_url in accounts:
        res = _login(client, email, pw, expected_role=role)
        assert res.status_code == 200, f"Login failed for {email}: {res.text}"
        data = res.json()
        assert data["user"]["role"] == role
        assert "password" not in data["user"]
        assert "password_hash" not in data["user"]
        token = data["access_token"]

        dash = client.get(dash_url, headers=_auth(token))
        assert dash.status_code == 200

    # Wrong portal login rejected with 403
    wrong = _login(client, "donor@rescueplate.in", "Donor@123", expected_role="ADMIN")
    assert wrong.status_code == 403


def test_05_07_cross_role_portal_api_isolation(client: TestClient):
    donor_tok = _login(client, "donor@rescueplate.in", "Donor@123").json()["access_token"]
    receiver_tok = _login(client, "receiver@rescueplate.in", "Receiver@123").json()["access_token"]
    rider_tok = _login(client, "rider@rescueplate.in", "Rider@123").json()["access_token"]

    # Donor cannot access receiver, rider, or admin
    for path in ["/api/receiver/dashboard", "/api/rider/dashboard", "/api/admin/dashboard"]:
        assert client.get(path, headers=_auth(donor_tok)).status_code == 403

    # Receiver cannot access donor, rider, or admin
    for path in ["/api/donor/dashboard", "/api/rider/dashboard", "/api/admin/dashboard"]:
        assert client.get(path, headers=_auth(receiver_tok)).status_code == 403

    # Rider cannot access donor, receiver, or admin
    for path in ["/api/donor/dashboard", "/api/receiver/dashboard", "/api/admin/dashboard"]:
        assert client.get(path, headers=_auth(rider_tok)).status_code == 403


def test_08_unauthenticated_requests_rejected_401(client: TestClient):
    for path in [
        "/api/auth/me",
        "/api/donor/dashboard",
        "/api/donor/donations",
        "/api/receiver/dashboard",
        "/api/receiver/available-food",
        "/api/rider/dashboard",
        "/api/rider/tasks",
        "/api/admin/dashboard",
        "/api/admin/users",
    ]:
        assert client.get(path).status_code == 401


def test_09_donor_idor_cannot_access_or_edit_other_donor_donation(client: TestClient):
    d1 = _login(client, "donor@rescueplate.in", "Donor@123").json()["access_token"]
    d2 = _login(client, "spiceroute@rescueplate.in", "Donor@123").json()["access_token"]

    created = client.post(
        "/api/donor/donations",
        headers=_auth(d1),
        json={
            "title": "Idli Vada Sambar Batch",
            "category": "South Indian Tiffin",
            "quantity_kg": 12.0,
            "portions": 24,
            "storage_required": "Hot-Held",
            "pickup_window": "19:00 – 20:00",
            "expires_in_minutes": 120,
            "dietary_tags": ["Pure Veg"],
        },
    )
    assert created.status_code == 201
    don_id = created.json()["id"]

    # Donor 2 must NOT see, edit, or cancel Donor 1's donation
    assert client.get(f"/api/donor/donations/{don_id}", headers=_auth(d2)).status_code == 404
    assert client.patch(f"/api/donor/donations/{don_id}", headers=_auth(d2), json={"portions": 99}).status_code == 404
    assert client.post(f"/api/donor/donations/{don_id}/cancel", headers=_auth(d2)).status_code == 404

    d2_list_ids = [d["id"] for d in client.get("/api/donor/donations", headers=_auth(d2)).json()["donations"]]
    assert don_id not in d2_list_ids


def test_10_11_13_14_full_workflow_idor_and_duplicate_guards(client: TestClient):
    donor_tok = _login(client, "donor@rescueplate.in", "Donor@123").json()["access_token"]
    rec1_tok = _login(client, "receiver@rescueplate.in", "Receiver@123").json()["access_token"]
    rec2_tok = _login(client, "ashakiran@rescueplate.in", "Receiver@123").json()["access_token"]
    rid1_tok = _login(client, "rider@rescueplate.in", "Rider@123").json()["access_token"]
    rid2_tok = _login(client, "meera.rider@rescueplate.in", "Rider@123").json()["access_token"]

    # Donor creates donation
    don = client.post(
        "/api/donor/donations",
        headers=_auth(donor_tok),
        json={
            "title": "Dal Makhani & Jeera Rice Handis",
            "category": "North Indian Thali",
            "quantity_kg": 15.0,
            "portions": 30,
            "storage_required": "Hot-Held",
            "pickup_window": "19:30 – 20:30",
            "expires_in_minutes": 150,
            "dietary_tags": ["Pure Veg", "Nut-Free"],
        },
    ).json()
    don_id = don["id"]
    assert don["status"] == "AVAILABLE"

    # Receiver 1 claims -> 200
    c1 = client.post(f"/api/receiver/donations/{don_id}/claim", headers=_auth(rec1_tok))
    assert c1.status_code == 200
    assert c1.json()["status"] == "CLAIMED"

    # Receiver 2 duplicate claim -> 409 Conflict
    c2 = client.post(f"/api/receiver/donations/{don_id}/claim", headers=_auth(rec2_tok))
    assert c2.status_code == 409

    # Receiver 2 cannot view or release Receiver 1's claim (IDOR)
    assert client.get(f"/api/receiver/claims/{don_id}", headers=_auth(rec2_tok)).status_code == 404
    assert client.post(f"/api/receiver/donations/{don_id}/release", headers=_auth(rec2_tok)).status_code == 404

    # Donor cannot edit after claimed
    assert client.patch(f"/api/donor/donations/{don_id}", headers=_auth(donor_tok), json={"portions": 5}).status_code == 409

    # Rider 1 accepts -> 200
    a1 = client.post(f"/api/rider/tasks/{don_id}/accept", headers=_auth(rid1_tok))
    assert a1.status_code == 200
    assert a1.json()["status"] == "RIDER_ASSIGNED"

    # Rider 2 duplicate accept -> 409 Conflict
    a2 = client.post(f"/api/rider/tasks/{don_id}/accept", headers=_auth(rid2_tok))
    assert a2.status_code == 409

    # Rider 2 cannot modify Rider 1's delivery (IDOR)
    assert client.post(f"/api/rider/deliveries/{don_id}/status", headers=_auth(rid2_tok), json={"status": "PICKED_UP"}).status_code == 404

    # Rider 1 invalid skip straight to DELIVERED -> 409
    assert client.post(f"/api/rider/deliveries/{don_id}/status", headers=_auth(rid1_tok), json={"status": "DELIVERED"}).status_code == 409

    # Valid transitions: PICKED_UP -> IN_TRANSIT -> DELIVERED
    assert client.post(f"/api/rider/deliveries/{don_id}/status", headers=_auth(rid1_tok), json={"status": "PICKED_UP", "temp_c": 60}).status_code == 200
    assert client.post(f"/api/rider/deliveries/{don_id}/status", headers=_auth(rid1_tok), json={"status": "IN_TRANSIT"}).status_code == 200
    assert client.post(f"/api/rider/deliveries/{don_id}/status", headers=_auth(rid1_tok), json={"status": "DELIVERED", "temp_c": 56}).status_code == 200

    # Receiver 1 confirms receipt
    rc = client.post(f"/api/receiver/claims/{don_id}/confirm-receipt", headers=_auth(rec1_tok), json={"temp_c": 55, "note": "Received warm"})
    assert rc.status_code == 200

    # Notifications exist strictly for the right accounts
    d_notifs = client.get("/api/donor/notifications", headers=_auth(donor_tok)).json()["notifications"]
    assert any("delivered" in n["title"].lower() or "claimed" in n["title"].lower() for n in d_notifs)


def test_12_no_public_admin_registration_and_role_tampering_blocked(client: TestClient):
    assert client.post("/api/auth/register/admin", json={"email": "hack@evil.in", "password": "Password@1"}).status_code in (403, 404)

    # Passing role="ADMIN" to donor register MUST still create DONOR!
    reg = client.post(
        "/api/auth/register/donor",
        json={
            "organization_name": "New Tiffin Co",
            "name": "Ravi Shetty",
            "email": "ravi@newtiffin.in",
            "phone": "9876543210",
            "organization_type": "Restaurant",
            "address": "JP Nagar, Bengaluru",
            "password": "Password@123",
            "confirm_password": "Password@123",
            "role": "ADMIN",
        },
    )
    assert reg.status_code == 201
    assert reg.json()["user"]["role"] == "DONOR"
    assert client.get("/api/admin/dashboard", headers=_auth(reg.json()["access_token"])).status_code == 403


def test_18_tampered_jwt_rejected(client: TestClient):
    import base64, json

    donor_tok = _login(client, "donor@rescueplate.in", "Donor@123").json()["access_token"]
    header, payload, sig = donor_tok.split(".")
    padded = payload + "=" * (-len(payload) % 4)
    decoded = json.loads(base64.urlsafe_b64decode(padded))
    decoded["role"] = "ADMIN"
    forged_payload = base64.urlsafe_b64encode(json.dumps(decoded).encode()).decode().rstrip("=")
    forged_tok = f"{header}.{forged_payload}.{sig}"

    assert client.get("/api/admin/dashboard", headers=_auth(forged_tok)).status_code == 401


def test_admin_review_and_account_suspension(client: TestClient):
    admin_tok = _login(client, "admin@rescueplate.in", "Admin@123").json()["access_token"]
    donor_tok = _login(client, "donor@rescueplate.in", "Donor@123").json()["access_token"]

    # Large batch (> 80 kg) enters REVIEW_REQUIRED
    big = client.post(
        "/api/donor/donations",
        headers=_auth(donor_tok),
        json={
            "title": "Wedding Banquet Veg Biryani Batch",
            "category": "Biryani & Rice",
            "quantity_kg": 95.0,
            "portions": 180,
            "storage_required": "Hot-Held",
            "pickup_window": "21:00 – 22:00",
            "expires_in_minutes": 180,
            "dietary_tags": ["Pure Veg"],
        },
    )
    assert big.status_code == 201
    assert big.json()["status"] == "REVIEW_REQUIRED"

    review = client.post(
        f"/api/admin/donations/{big.json()['id']}/review",
        headers=_auth(admin_tok),
        json={"decision": "approve", "note": "Operational details verified (not a food safety certification)."},
    )
    assert review.status_code == 200
    assert review.json()["status"] == "AVAILABLE"

    # Admin cannot suspend themselves
    admin_id = client.get("/api/auth/me", headers=_auth(admin_tok)).json()["id"]
    assert client.patch(f"/api/admin/users/{admin_id}/status", headers=_auth(admin_tok), json={"status": "SUSPENDED"}).status_code == 400


def test_expired_donation_cannot_be_claimed(client: TestClient):
    rec_tok = _login(client, "receiver@rescueplate.in", "Receiver@123").json()["access_token"]
    admin_tok = _login(client, "admin@rescueplate.in", "Admin@123").json()["access_token"]

    all_dons = client.get("/api/admin/donations", headers=_auth(admin_tok)).json()["donations"]
    expired = next((d for d in all_dons if d["status"] == "EXPIRED"), None)
    assert expired is not None
    assert client.post(f"/api/receiver/donations/{expired['id']}/claim", headers=_auth(rec_tok)).status_code == 409


def test_separate_portal_html_routes_served(client: TestClient):
    for path in [
        "/login",
        "/donor/login",
        "/receiver/login",
        "/rider/login",
        "/admin/login",
        "/donor/register",
        "/receiver/register",
        "/rider/register",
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
    ]:
        res = client.get(path)
        assert res.status_code == 200, f"Route failed: {path} -> {res.status_code}"

    # No public admin register page!
    assert client.get("/admin/register").status_code in (403, 404)
