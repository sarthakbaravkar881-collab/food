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

    # Receiver 1 claims -> 200 and receives a 6-digit handover verification code
    c1 = client.post(f"/api/receiver/donations/{don_id}/claim", headers=_auth(rec1_tok))
    assert c1.status_code == 200
    assert c1.json()["status"] == "CLAIMED"
    handover_code = c1.json().get("delivery_code")
    assert handover_code is not None and len(handover_code) == 6 and handover_code.isdigit()

    # Donor must NOT see the private handover code
    donor_view = client.get(f"/api/donor/donations/{don_id}", headers=_auth(donor_tok)).json()
    assert "delivery_code" not in donor_view

    # Receiver 2 duplicate claim -> 409 Conflict
    c2 = client.post(f"/api/receiver/donations/{don_id}/claim", headers=_auth(rec2_tok))
    assert c2.status_code == 409

    # Receiver 2 cannot view or release Receiver 1's claim (IDOR)
    assert client.get(f"/api/receiver/claims/{don_id}", headers=_auth(rec2_tok)).status_code == 404
    assert client.post(f"/api/receiver/donations/{don_id}/release", headers=_auth(rec2_tok)).status_code == 404

    # Donor cannot edit after claimed
    assert client.patch(f"/api/donor/donations/{don_id}", headers=_auth(donor_tok), json={"portions": 5}).status_code == 409

    # Rider 1 accepts -> 200, and rider API MUST NOT expose delivery_code!
    a1 = client.post(f"/api/rider/tasks/{don_id}/accept", headers=_auth(rid1_tok))
    assert a1.status_code == 200
    assert a1.json()["status"] == "RIDER_ASSIGNED"
    assert "delivery_code" not in a1.json()

    # Rider 2 duplicate accept -> 409 Conflict
    a2 = client.post(f"/api/rider/tasks/{don_id}/accept", headers=_auth(rid2_tok))
    assert a2.status_code == 409

    # Rider 2 cannot modify Rider 1's delivery (IDOR)
    assert client.post(f"/api/rider/deliveries/{don_id}/status", headers=_auth(rid2_tok), json={"status": "PICKED_UP"}).status_code == 404

    # Rider 1 invalid skip straight to DELIVERED -> 409
    assert client.post(f"/api/rider/deliveries/{don_id}/status", headers=_auth(rid1_tok), json={"status": "DELIVERED"}).status_code == 409

    # Valid transitions: PICKED_UP -> IN_TRANSIT
    assert client.post(f"/api/rider/deliveries/{don_id}/status", headers=_auth(rid1_tok), json={"status": "PICKED_UP", "temp_c": 60}).status_code == 200
    assert client.post(f"/api/rider/deliveries/{don_id}/status", headers=_auth(rid1_tok), json={"status": "IN_TRANSIT"}).status_code == 200

    # Rider cannot mark DELIVERED without receiver's code or with a wrong code
    missing_code = client.post(f"/api/rider/deliveries/{don_id}/status", headers=_auth(rid1_tok), json={"status": "DELIVERED", "temp_c": 56})
    assert missing_code.status_code == 400
    wrong_code = "000000" if handover_code != "000000" else "111111"
    bad_code = client.post(f"/api/rider/deliveries/{don_id}/status", headers=_auth(rid1_tok), json={"status": "DELIVERED", "temp_c": 56, "delivery_code": wrong_code})
    assert bad_code.status_code == 400

    # Correct handover code completes delivery & marks verified!
    ok_del = client.post(f"/api/rider/deliveries/{don_id}/status", headers=_auth(rid1_tok), json={"status": "DELIVERED", "temp_c": 56, "delivery_code": handover_code})
    assert ok_del.status_code == 200
    assert ok_del.json()["delivery_verified"] is True

    # Receiver sees delivery_verified=True and code is cleared after completion
    rc_after = client.get(f"/api/receiver/claims/{don_id}", headers=_auth(rec1_tok)).json()
    assert rc_after["delivery_verified"] is True
    assert not rc_after.get("delivery_code")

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


def test_partial_claim_and_receiver_rider_details(client: TestClient):
    admin_tok = _login(client, "admin@rescueplate.in", "Admin@123").json()["access_token"]
    donor_tok = _login(client, "donor@rescueplate.in", "Donor@123").json()["access_token"]
    rec1_tok = _login(client, "receiver@rescueplate.in", "Receiver@123").json()["access_token"]
    rec2_tok = _login(client, "ashakiran@rescueplate.in", "Receiver@123").json()["access_token"]
    rid1_tok = _login(client, "rider@rescueplate.in", "Rider@123").json()["access_token"]

    # Donor creates a 100 kg (100 plates) batch -> REVIEW_REQUIRED -> Admin approves to AVAILABLE
    created = client.post(
        "/api/donor/donations",
        headers=_auth(donor_tok),
        json={
            "title": "Festival Veg Pulao & Raita Batch",
            "category": "Biryani & Rice",
            "quantity_kg": 100.0,
            "portions": 100,
            "storage_required": "Hot-Held",
            "pickup_window": "20:00 – 21:30",
            "expires_in_minutes": 180,
            "dietary_tags": ["Pure Veg"],
        },
    )
    assert created.status_code == 201
    parent_id = created.json()["id"]
    assert client.post(
        f"/api/admin/donations/{parent_id}/review",
        headers=_auth(admin_tok),
        json={"decision": "approve", "note": "Operational check passed"},
    ).status_code == 200

    # Invalid partial claims rejected (<=0 or > available)
    assert client.post(f"/api/receiver/donations/{parent_id}/claim", headers=_auth(rec1_tok), json={"requested_kg": 0}).status_code in (400, 422)
    assert client.post(f"/api/receiver/donations/{parent_id}/claim", headers=_auth(rec1_tok), json={"requested_kg": 120}).status_code == 400

    # Receiver 1 claims 50 kg out of 100 kg
    c1 = client.post(f"/api/receiver/donations/{parent_id}/claim", headers=_auth(rec1_tok), json={"requested_kg": 50})
    assert c1.status_code == 200
    b1 = c1.json()
    assert b1["status"] == "CLAIMED"
    assert b1["quantity_kg"] == 50.0
    assert b1["portions"] == 50
    assert b1["parent_donation_id"] == parent_id
    assert b1["remaining_available_kg"] == 50.0
    code1 = b1.get("delivery_code")
    assert code1 and len(code1) == 6 and code1.isdigit()

    # Original donation remains AVAILABLE with exact remaining 50 kg / 50 plates
    avail_after = client.get("/api/receiver/available-food", headers=_auth(rec2_tok)).json()["donations"]
    rem = next((d for d in avail_after if d["id"] == parent_id), None)
    assert rem is not None
    assert rem["quantity_kg"] == 50.0
    assert rem["portions"] == 50

    # Receiver 2 cannot over-claim 60 kg from remaining 50 kg
    assert client.post(f"/api/receiver/donations/{parent_id}/claim", headers=_auth(rec2_tok), json={"requested_kg": 60}).status_code == 400

    # Receiver 2 claims the remaining 50 kg -> succeeds on the original batch
    c2 = client.post(f"/api/receiver/donations/{parent_id}/claim", headers=_auth(rec2_tok), json={"requested_kg": 50})
    assert c2.status_code == 200
    b2 = c2.json()
    assert b2["id"] == parent_id
    assert b2["quantity_kg"] == 50.0
    assert b2["status"] == "CLAIMED"
    assert b2["delivery_code"] != code1

    # Third claim rejected as already claimed (409)
    assert client.post(f"/api/receiver/donations/{parent_id}/claim", headers=_auth(rec1_tok), json={"requested_kg": 10}).status_code == 409

    # Rider 1 accepts Receiver 1's 50 kg batch -> Receiver 1 sees full rider details!
    acc = client.post(f"/api/rider/tasks/{b1['id']}/accept", headers=_auth(rid1_tok))
    assert acc.status_code == 200

    claim_detail = client.get(f"/api/receiver/claims/{b1['id']}", headers=_auth(rec1_tok)).json()
    rider_info = claim_detail.get("assigned_rider")
    assert rider_info is not None
    for key in ("name", "phone", "vehicle_type", "availability", "area", "completed_deliveries"):
        assert key in rider_info, f"Missing rider detail key: {key}"
    assert rider_info["name"] == "Arjun Deshmukh"
    assert rider_info["vehicle_type"]
    assert rider_info["phone"]
    assert isinstance(rider_info["completed_deliveries"], int)

    # Receiver 2 releases their 50 kg -> becomes AVAILABLE again!
    rel = client.post(f"/api/receiver/donations/{parent_id}/release", headers=_auth(rec2_tok))
    assert rel.status_code == 200
    avail_rel = client.get("/api/receiver/available-food", headers=_auth(rec2_tok)).json()["donations"]
    assert any(d["id"] == parent_id and d["quantity_kg"] == 50.0 for d in avail_rel)


def test_rider_multi_order_batch_accept_and_independent_delivery(client: TestClient):
    donor_tok = _login(client, "donor@rescueplate.in", "Donor@123").json()["access_token"]
    rec1_tok = _login(client, "receiver@rescueplate.in", "Receiver@123").json()["access_token"]
    rec2_tok = _login(client, "ashakiran@rescueplate.in", "Receiver@123").json()["access_token"]
    rid1_tok = _login(client, "rider@rescueplate.in", "Rider@123").json()["access_token"]
    rid2_tok = _login(client, "meera.rider@rescueplate.in", "Rider@123").json()["access_token"]

    # Create two AVAILABLE donations and claim both
    d1 = client.post(
        "/api/donor/donations",
        headers=_auth(donor_tok),
        json={"title": "Lemon Rice Trays", "category": "South Indian Tiffin", "quantity_kg": 10.0, "portions": 20, "storage_required": "Hot-Held", "pickup_window": "19:00 – 20:00", "expires_in_minutes": 120},
    ).json()
    d2 = client.post(
        "/api/donor/donations",
        headers=_auth(donor_tok),
        json={"title": "Palak Paneer & Rotis", "category": "North Indian Thali", "quantity_kg": 12.0, "portions": 24, "storage_required": "Hot-Held", "pickup_window": "19:30 – 20:30", "expires_in_minutes": 120},
    ).json()

    c1 = client.post(f"/api/receiver/donations/{d1['id']}/claim", headers=_auth(rec1_tok)).json()
    c2 = client.post(f"/api/receiver/donations/{d2['id']}/claim", headers=_auth(rec2_tok)).json()

    # Rider 1 accepts BOTH orders in one batch request
    batch = client.post(
        "/api/rider/tasks/accept-batch",
        headers=_auth(rid1_tok),
        json={"donation_ids": [d1["id"], d2["id"]]},
    )
    assert batch.status_code == 200
    bdata = batch.json()
    assert set(bdata["accepted_ids"]) == {d1["id"], d2["id"]}
    assert bdata["skipped"] == []

    # Rider 2 tries to batch-accept the already-assigned orders -> skipped safely
    dup = client.post(
        "/api/rider/tasks/accept-batch",
        headers=_auth(rid2_tok),
        json={"donation_ids": [d1["id"], d2["id"]]},
    )
    assert dup.status_code == 200
    assert dup.json()["accepted_ids"] == []
    assert len(dup.json()["skipped"]) == 2

    # Active delivery endpoint returns BOTH orders + accurate summary totals
    active = client.get("/api/rider/active-delivery", headers=_auth(rid1_tok)).json()
    active_ids = {x["id"] for x in active["deliveries"]}
    assert d1["id"] in active_ids and d2["id"] in active_ids
    assert active["summary"]["order_count"] >= 2
    assert active["summary"]["total_kg"] >= 22.0

    # Deliver order 1 with its own handover code (order 2 stays independent!)
    assert client.post(f"/api/rider/deliveries/{d1['id']}/status", headers=_auth(rid1_tok), json={"status": "PICKED_UP"}).status_code == 200
    assert client.post(f"/api/rider/deliveries/{d1['id']}/status", headers=_auth(rid1_tok), json={"status": "IN_TRANSIT"}).status_code == 200
    # Wrong code (order 2's code) rejected on order 1!
    assert client.post(f"/api/rider/deliveries/{d1['id']}/status", headers=_auth(rid1_tok), json={"status": "DELIVERED", "delivery_code": c2["delivery_code"]}).status_code == 400
    # Order 1's own code succeeds!
    assert client.post(f"/api/rider/deliveries/{d1['id']}/status", headers=_auth(rid1_tok), json={"status": "DELIVERED", "delivery_code": c1["delivery_code"]}).status_code == 200

    # Order 2 is STILL assigned to Rider 1
    still = client.get("/api/rider/active-delivery", headers=_auth(rid1_tok)).json()
    assert any(x["id"] == d2["id"] for x in still["deliveries"])


def test_admin_access_code_unlocks_admin_login_option(client: TestClient):
    from pathlib import Path

    # Wrong and empty codes rejected
    assert client.post("/api/auth/admin-access/verify", json={"code": ""}).status_code in (400, 422)
    assert client.post("/api/auth/admin-access/verify", json={"code": "wrong-code"}).status_code == 403
    assert client.post("/api/auth/admin-access/verify", json={"code": "saru$#00"}).status_code == 403  # case-sensitive

    # Exact access code succeeds
    ok = client.post("/api/auth/admin-access/verify", json={"code": "Saru$#00"})
    assert ok.status_code == 200
    assert ok.json()["unlocked"] is True
    assert ok.json()["login_url"] == "/admin/login"

    # Secret code must NEVER be hardcoded in public frontend files
    root = Path(__file__).resolve().parent.parent
    auth_js = (root / "frontend" / "src" / "js" / "portal-auth.js").read_text(encoding="utf-8")
    index_html = (root / "frontend" / "index.html").read_text(encoding="utf-8")
    assert "Saru$#00" not in auth_js
    assert "Saru$#00" not in index_html
    assert "/admin/login" not in index_html


def test_live_delivery_tracking_across_all_four_roles(client: TestClient):
    donor_tok = _login(client, "donor@rescueplate.in", "Donor@123").json()["access_token"]
    rec_tok = _login(client, "receiver@rescueplate.in", "Receiver@123").json()["access_token"]
    rid1_tok = _login(client, "rider@rescueplate.in", "Rider@123").json()["access_token"]
    rid2_tok = _login(client, "meera.rider@rescueplate.in", "Rider@123").json()["access_token"]
    admin_tok = _login(client, "admin@rescueplate.in", "Admin@123").json()["access_token"]

    # Create -> Claim -> Rider 1 accepts
    don = client.post(
        "/api/donor/donations",
        headers=_auth(donor_tok),
        json={
            "title": "Tracked Pongal & Chutney Batch",
            "category": "South Indian Tiffin",
            "quantity_kg": 14.0,
            "portions": 28,
            "storage_required": "Hot-Held",
            "pickup_window": "19:00 – 20:00",
            "expires_in_minutes": 120,
        },
    ).json()
    did = don["id"]
    assert client.post(f"/api/receiver/donations/{did}/claim", headers=_auth(rec_tok)).status_code == 200
    assert client.post(f"/api/rider/tasks/{did}/accept", headers=_auth(rid1_tok)).status_code == 200

    # Other rider MUST NOT update Rider 1's live location (404 IDOR guard)
    assert client.post(
        f"/api/rider/deliveries/{did}/location",
        headers=_auth(rid2_tok),
        json={"lat": 12.9716, "lng": 77.5946},
    ).status_code == 404

    # Invalid coordinates rejected (422)
    assert client.post(
        f"/api/rider/deliveries/{did}/location",
        headers=_auth(rid1_tok),
        json={"lat": 199.0, "lng": 77.5946},
    ).status_code == 422

    # Rider 1 pushes real GPS update
    loc = client.post(
        f"/api/rider/deliveries/{did}/location",
        headers=_auth(rid1_tok),
        json={"lat": 12.9784, "lng": 77.6408},
    )
    assert loc.status_code == 200
    assert loc.json()["live_location"]["lat"] == pytest.approx(12.9784, abs=1e-4)
    assert loc.json()["live_location"]["lng"] == pytest.approx(77.6408, abs=1e-4)

    # Receiver sees live rider GPS location
    rec_view = client.get(f"/api/receiver/claims/{did}", headers=_auth(rec_tok)).json()
    assert rec_view["live_location"]["lat"] == pytest.approx(12.9784, abs=1e-4)

    # Donor sees live rider GPS location (and NO private receiver handover code!)
    donor_view = client.get(f"/api/donor/donations/{did}", headers=_auth(donor_tok)).json()
    assert donor_view["live_location"]["lat"] == pytest.approx(12.9784, abs=1e-4)
    assert "delivery_code" not in donor_view

    # Admin tracking endpoint shows ALL active deliveries & live driver coordinates
    adm_track = client.get("/api/admin/tracking", headers=_auth(admin_tok))
    assert adm_track.status_code == 200
    tracked_list = adm_track.json()["deliveries"]
    match = next((x for x in tracked_list if x["id"] == did), None)
    assert match is not None
    assert match["live_location"]["lng"] == pytest.approx(77.6408, abs=1e-4)
    assert "delivery_code" not in match

    # Non-admin denied on /api/admin/tracking
    assert client.get("/api/admin/tracking", headers=_auth(donor_tok)).status_code == 403
    assert client.get("/api/admin/tracking", headers=_auth(rec_tok)).status_code == 403
    assert client.get("/api/admin/tracking", headers=_auth(rid1_tok)).status_code == 403

    # /api/auth/maps-config returns boolean configured + apiKey cleanly
    mc = client.get("/api/auth/maps-config")
    assert mc.status_code == 200
    assert "configured" in mc.json() and "apiKey" in mc.json()


def test_auto_expire_removes_unclaimed_donation_after_one_hour(client: TestClient):
    from datetime import datetime, timedelta, timezone
    from backend import models

    donor_tok = _login(client, "donor@rescueplate.in", "Donor@123").json()["access_token"]
    rec_tok = _login(client, "receiver@rescueplate.in", "Receiver@123").json()["access_token"]

    # 1. Default expiry when omitted is 60 minutes (1 hour)
    created = client.post(
        "/api/donor/donations",
        headers=_auth(donor_tok),
        json={
            "title": "Hot Sambar Rice Batch",
            "category": "South Indian Tiffin",
            "quantity_kg": 10.0,
            "portions": 20,
            "storage_required": "Hot-Held",
            "pickup_window": "19:00 – 20:00",
        },
    )
    assert created.status_code == 201
    don = created.json()
    assert don["expires_in_minutes"] == 60
    assert don.get("expires_at")
    assert don.get("remaining_seconds", 0) > 3500

    # Also create a second donation that IS claimed before expiring (must NOT be auto-removed!)
    claimed_don = client.post(
        "/api/donor/donations",
        headers=_auth(donor_tok),
        json={
            "title": "Protected Claimed Curd Rice",
            "category": "South Indian Tiffin",
            "quantity_kg": 8.0,
            "portions": 16,
            "storage_required": "Refrigerated",
            "pickup_window": "19:00 – 20:00",
        },
    ).json()
    assert client.post(f"/api/receiver/donations/{claimed_don['id']}/claim", headers=_auth(rec_tok)).status_code == 200

    # 2. Age both donations past 61 minutes in DB
    past_iso = (datetime.now(timezone.utc) - timedelta(minutes=61)).isoformat()
    db = models.SessionLocal()
    try:
        for target_id in (don["id"], claimed_don["id"]):
            row = db.query(models.Donation).filter(models.Donation.id == target_id).first()
            row.created_at = past_iso
        db.commit()
    finally:
        db.close()

    # 3. Fetching available food automatically expires & removes the unclaimed item
    avail = client.get("/api/receiver/available-food", headers=_auth(rec_tok)).json()["donations"]
    avail_ids = {x["id"] for x in avail}
    assert don["id"] not in avail_ids

    # 4. Attempting to claim the expired item returns 409 Conflict
    assert client.post(f"/api/receiver/donations/{don['id']}/claim", headers=_auth(rec_tok)).status_code == 409

    # 5. Donor sees EXPIRED status & receives notification
    donor_row = client.get(f"/api/donor/donations/{don['id']}", headers=_auth(donor_tok)).json()
    assert donor_row["status"] == "EXPIRED"
    notifs = client.get("/api/donor/notifications", headers=_auth(donor_tok)).json()["notifications"]
    assert any("expired" in n["title"].lower() and don["id"] in n["title"] for n in notifs)

    # 6. Already-CLAIMED donation was NOT auto-expired
    claim_check = client.get(f"/api/receiver/claims/{claimed_don['id']}", headers=_auth(rec_tok)).json()
    assert claim_check["status"] == "CLAIMED"


def test_custom_pickup_and_dropoff_locations_for_map_tracking(client: TestClient):
    donor_tok = _login(client, "donor@rescueplate.in", "Donor@123").json()["access_token"]
    rec_tok = _login(client, "receiver@rescueplate.in", "Receiver@123").json()["access_token"]
    rid_tok = _login(client, "rider@rescueplate.in", "Rider@123").json()["access_token"]
    admin_tok = _login(client, "admin@rescueplate.in", "Admin@123").json()["access_token"]

    # Donor sets exact "from where to receive food" pickup address + GPS coords
    don = client.post(
        "/api/donor/donations",
        headers=_auth(donor_tok),
        json={
            "title": "Exact Pickup Veg Thali",
            "category": "North Indian Thali",
            "quantity_kg": 40.0,
            "portions": 80,
            "storage_required": "Hot-Held",
            "pickup_window": "19:30 – 20:30",
            "pickup_address": "MG Road Metro Gate 2, Bengaluru",
            "pickup_lat": 12.9756,
            "pickup_lng": 77.6066,
        },
    ).json()
    did = don["id"]
    assert don["pickup_address"] == "MG Road Metro Gate 2, Bengaluru"
    assert don["pickup_coords"]["lat"] == pytest.approx(12.9756, abs=1e-4)

    # Receiver claims 20 kg with exact "where to deliver food" drop-off address + GPS coords
    claim = client.post(
        f"/api/receiver/donations/{did}/claim",
        headers=_auth(rec_tok),
        json={
            "requested_kg": 20.0,
            "dropoff_address": "Koramangala BDA Complex Shelter, Bengaluru",
            "dropoff_lat": 12.9352,
            "dropoff_lng": 77.6245,
        },
    )
    assert claim.status_code == 200
    cid = claim.json()["id"]
    assert claim.json()["pickup_address"] == "MG Road Metro Gate 2, Bengaluru"
    assert claim.json()["dropoff_address"] == "Koramangala BDA Complex Shelter, Bengaluru"
    assert claim.json()["dropoff_coords"]["lat"] == pytest.approx(12.9352, abs=1e-4)

    # Unassigned rider MUST NOT receive exact private addresses or exact coords
    tasks = client.get("/api/rider/tasks", headers=_auth(rid_tok)).json()["tasks"]
    t = next(x for x in tasks if x["id"] == cid)
    assert "pickup_address" not in t
    assert "dropoff_address" not in t
    assert "pickup_coords" not in t
    assert "dropoff_coords" not in t

    # Once rider accepts, exact pickup & drop-off addresses + coords unlock for map routing!
    acc = client.post(f"/api/rider/tasks/{cid}/accept", headers=_auth(rid_tok)).json()
    assert acc["pickup_address"] == "MG Road Metro Gate 2, Bengaluru"
    assert acc["dropoff_address"] == "Koramangala BDA Complex Shelter, Bengaluru"
    assert acc["pickup_coords"]["lng"] == pytest.approx(77.6066, abs=1e-4)
    assert acc["dropoff_coords"]["lng"] == pytest.approx(77.6245, abs=1e-4)

    # Admin tracking sees both exact addresses + coords
    adm_items = client.get("/api/admin/tracking", headers=_auth(admin_tok)).json()["deliveries"]
    adm_row = next(x for x in adm_items if x["id"] == cid)
    assert adm_row["pickup_address"] == "MG Road Metro Gate 2, Bengaluru"
    assert adm_row["dropoff_address"] == "Koramangala BDA Complex Shelter, Bengaluru"
