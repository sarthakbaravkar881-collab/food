"""
Tests for Firebase Authentication integration, safe SQLite migration,
security hygiene, and preserved RBAC rules.
"""

from __future__ import annotations

import sqlite3
from pathlib import Path

import pytest
from fastapi.testclient import TestClient


@pytest.fixture()
def fb_env(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_file = tmp_path / "test_firebase.db"
    monkeypatch.setenv("RESCUEPLATE_DB_PATH", str(db_file))
    monkeypatch.setenv("RESCUEPLATE_JWT_SECRET", "test-fb-secret-2026")

    from backend import models, security, seed

    models.configure_engine(f"sqlite:///{db_file.as_posix()}")
    models.create_tables()
    seed.seed_all(reset=True)

    # Mock Firebase token verification cleanly (never calls external network in unit tests)
    fake_tokens = {
        "fb-donor-new": {"uid": "uid-donor-new", "email": "newdonor@rescueplate.in"},
        "fb-donor-link": {"uid": "uid-donor-link", "email": "donor@rescueplate.in"},
        "fb-donor-conflict": {"uid": "uid-other-attacker", "email": "donor@rescueplate.in"},
        "fb-admin-attempt": {"uid": "uid-admin-hacker", "email": "evil@hacker.in"},
        "fb-receiver": {"uid": "uid-rec-1", "email": "newngo@rescueplate.in"},
    }

    def fake_verify(tok: str):
        return fake_tokens.get(tok)

    monkeypatch.setattr(security, "verify_firebase_id_token", fake_verify)

    from backend import main

    with TestClient(main.app) as client:
        yield client, db_file


def _auth(tok: str) -> dict:
    return {"Authorization": f"Bearer {tok}"}


def test_safe_migration_preserves_existing_records(tmp_path: Path):
    """Simulate an older SQLite users table WITHOUT firebase_uid column and verify migrate_db preserves rows."""
    legacy_db = tmp_path / "legacy.db"
    conn = sqlite3.connect(str(legacy_db))
    conn.execute(
        """
        CREATE TABLE users (
            id VARCHAR(36) PRIMARY KEY,
            name VARCHAR(120) NOT NULL,
            email VARCHAR(160) UNIQUE NOT NULL,
            password_hash VARCHAR(256) NOT NULL,
            role VARCHAR(20) NOT NULL,
            status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
        );
        """
    )
    conn.execute(
        "INSERT INTO users (id, name, email, password_hash, role, status) VALUES (?, ?, ?, ?, ?, ?)",
        ("usr-legacy-1", "Legacy Donor", "legacy@kitchen.in", "scrypt$x$y", "DONOR", "ACTIVE"),
    )
    conn.commit()
    conn.close()

    from backend import models

    models.configure_engine(f"sqlite:///{legacy_db.as_posix()}")
    models.migrate_db()

    conn = sqlite3.connect(str(legacy_db))
    cols = [r[1] for r in conn.execute("PRAGMA table_info(users)").fetchall()]
    row = conn.execute("SELECT id, email, role, firebase_uid FROM users WHERE id='usr-legacy-1'").fetchone()
    conn.close()

    assert "firebase_uid" in cols
    assert row == ("usr-legacy-1", "legacy@kitchen.in", "DONOR", None)


def test_firebase_register_and_idempotency(fb_env):
    client, _ = fb_env

    # Missing/invalid token rejected
    assert client.post("/api/auth/firebase/register", json={"role": "DONOR", "name": "Test"}).status_code == 401
    assert client.post("/api/auth/firebase/register", headers=_auth("bad-token"), json={"role": "DONOR", "name": "Test"}).status_code == 401

    # Public ADMIN registration blocked (403)
    adm = client.post(
        "/api/auth/firebase/register",
        headers=_auth("fb-admin-attempt"),
        json={"role": "ADMIN", "name": "Evil Admin"},
    )
    assert adm.status_code == 403

    # Create new Donor profile via Firebase UID
    reg1 = client.post(
        "/api/auth/firebase/register",
        headers=_auth("fb-donor-new"),
        json={
            "role": "DONOR",
            "name": "Meera Iyer",
            "organization_name": "Meera Tiffins",
            "phone": "+91 98450 55555",
            "address": "Indiranagar, Bengaluru",
        },
    )
    assert reg1.status_code == 201
    assert reg1.json()["status"] == "created"
    assert reg1.json()["user"]["firebase_uid"] == "uid-donor-new"
    assert reg1.json()["user"]["role"] == "DONOR"

    # Repeated call is safe & idempotent (never creates duplicates)
    reg2 = client.post(
        "/api/auth/firebase/register",
        headers=_auth("fb-donor-new"),
        json={"role": "DONOR", "name": "Meera Iyer"},
    )
    assert reg2.status_code == 201
    assert reg2.json()["status"] == "already_linked"
    assert reg2.json()["user"]["role"] == "DONOR"  # DB role remains authoritative!

    # Existing user attempting role escalation to ADMIN is blocked (403)
    esc = client.post(
        "/api/auth/firebase/register",
        headers=_auth("fb-donor-new"),
        json={"role": "ADMIN", "name": "Meera Iyer"},
    )
    assert esc.status_code == 403


def test_firebase_links_existing_user_and_blocks_conflict(fb_env):
    client, _ = fb_env

    # Link existing seeded donor (preserves original user id 'usr-donor-1')
    linked = client.post(
        "/api/auth/firebase/register",
        headers=_auth("fb-donor-link"),
        json={"role": "DONOR", "name": "Ananya Nair"},
    )
    assert linked.status_code == 201
    assert linked.json()["status"] == "linked_existing"
    assert linked.json()["user"]["id"] == "usr-donor-1"

    # Different Firebase UID claiming the same email is rejected (409)
    conflict = client.post(
        "/api/auth/firebase/register",
        headers=_auth("fb-donor-conflict"),
        json={"role": "DONOR", "name": "Attacker"},
    )
    assert conflict.status_code == 409

    # Protected endpoints accept the verified Firebase token and enforce DB role
    me = client.get("/api/auth/me", headers=_auth("fb-donor-link"))
    assert me.status_code == 200
    assert me.json()["id"] == "usr-donor-1"
    assert me.json()["role"] == "DONOR"

    assert client.get("/api/donor/dashboard", headers=_auth("fb-donor-link")).status_code == 200
    assert client.get("/api/admin/dashboard", headers=_auth("fb-donor-link")).status_code == 403


def test_security_hygiene_service_account_and_firebase_js():
    root = Path(__file__).resolve().parent.parent

    # service-account.json MUST NOT live inside frontend/
    assert not (root / "frontend" / "service-account.json").exists()

    # .gitignore must protect secrets & .env
    gi = (root / ".gitignore").read_text(encoding="utf-8")
    assert "service-account.json" in gi
    assert ".env" in gi

    # frontend/src/firebase.js must NOT hardcode apiKey and must read import.meta.env
    fb_js = (root / "frontend" / "src" / "firebase.js").read_text(encoding="utf-8")
    assert "import.meta.env.VITE_FIREBASE_API_KEY" in fb_js
    assert "AIzaSy" not in fb_js

    # .env.example files must exist
    assert (root / "frontend" / ".env.example").exists()
    assert (root / "backend" / ".env.example").exists()


def test_firebase_google_auth_flows(fb_env, monkeypatch: pytest.MonkeyPatch):
    client, _ = fb_env
    from backend import security

    google_tokens = {
        "g-new-donor": {"uid": "g-uid-1", "email": "google.donor@gmail.com", "name": "Priya Menon"},
        "g-new-admin": {"uid": "g-uid-2", "email": "random.user@gmail.com", "name": "Random User"},
        "g-existing-donor": {"uid": "g-uid-3", "email": "donor@rescueplate.in", "name": "Ananya Nair"},
    }
    monkeypatch.setattr(security, "verify_firebase_id_token", lambda tok: google_tokens.get(tok))

    # 1. New Google user signing in on Donor portal -> auto-creates DONOR account
    res = client.post("/api/auth/firebase/google", headers=_auth("g-new-donor"), json={"expected_role": "DONOR"})
    assert res.status_code == 200
    assert res.json()["user"]["role"] == "DONOR"
    assert res.json()["redirect_url"] == "/donor/dashboard"

    # 2. Same Google user trying Receiver portal -> 403 Forbidden
    wrong = client.post("/api/auth/firebase/google", headers=_auth("g-new-donor"), json={"expected_role": "RECEIVER"})
    assert wrong.status_code == 403

    # 3. Unknown Google user trying Admin portal -> 403 Forbidden (no public Admin creation!)
    adm = client.post("/api/auth/firebase/google", headers=_auth("g-new-admin"), json={"expected_role": "ADMIN"})
    assert adm.status_code == 403

    # 4. Existing SQLite donor signing in with Google -> safely links firebase_uid & preserves ID
    link = client.post("/api/auth/firebase/google", headers=_auth("g-existing-donor"), json={"expected_role": "DONOR"})
    assert link.status_code == 200
    assert link.json()["user"]["id"] == "usr-donor-1"


def test_firebase_phone_auth_flows(fb_env, monkeypatch: pytest.MonkeyPatch):
    client, _ = fb_env
    from backend import security

    phone_tokens = {
        "p-new-rider": {"uid": "p-uid-1", "phone_number": "+919876543210"},
        "p-existing-donor": {"uid": "p-uid-2", "phone_number": "+919845011223"},
        "p-conflict-donor": {"uid": "p-uid-attacker", "phone_number": "+919845011223"},
        "p-new-admin": {"uid": "p-uid-3", "phone_number": "+919999900000"},
        "p-no-phone": {"uid": "p-uid-4"},
    }
    monkeypatch.setattr(security, "verify_firebase_id_token", lambda tok: phone_tokens.get(tok))

    # 1. Missing/invalid token rejected (401)
    assert client.post("/api/auth/firebase/phone", json={"expected_role": "RIDER"}).status_code == 401
    assert client.post("/api/auth/firebase/phone", headers=_auth("p-no-phone"), json={"expected_role": "RIDER"}).status_code == 400

    # 2. New phone user on Rider portal -> auto-creates RIDER account
    res = client.post("/api/auth/firebase/phone", headers=_auth("p-new-rider"), json={"expected_role": "RIDER"})
    assert res.status_code == 200
    body = res.json()
    assert body["user"]["role"] == "RIDER"
    assert body["user"]["phone"] == "+919876543210"
    assert body["user"]["firebase_uid"] == "p-uid-1"
    assert body["redirect_url"] == "/rider/dashboard"

    # 3. Repeated sign-in returns same account without duplicate error
    repeat = client.post("/api/auth/firebase/phone", headers=_auth("p-new-rider"), json={"expected_role": "RIDER"})
    assert repeat.status_code == 200
    assert repeat.json()["user"]["id"] == body["user"]["id"]

    # 4. Same phone user trying Donor portal -> 403 Forbidden
    wrong = client.post("/api/auth/firebase/phone", headers=_auth("p-new-rider"), json={"expected_role": "DONOR"})
    assert wrong.status_code == 403

    # 5. Unknown phone number trying Admin portal -> 403 Forbidden (no public Admin creation!)
    adm = client.post("/api/auth/firebase/phone", headers=_auth("p-new-admin"), json={"expected_role": "ADMIN"})
    assert adm.status_code == 403

    # 6. Existing SQLite donor with matching phone (+91 98450 11223) -> safely links firebase_uid & preserves ID
    link = client.post("/api/auth/firebase/phone", headers=_auth("p-existing-donor"), json={"expected_role": "DONOR"})
    assert link.status_code == 200
    assert link.json()["user"]["id"] == "usr-donor-1"

    # 7. Different Firebase UID claiming the same linked phone -> 409 Conflict
    conflict = client.post("/api/auth/firebase/phone", headers=_auth("p-conflict-donor"), json={"expected_role": "DONOR"})
    assert conflict.status_code == 409

    # 8. Protected endpoints accept the verified Firebase phone token
    me = client.get("/api/auth/me", headers=_auth("p-new-rider"))
    assert me.status_code == 200
    assert me.json()["role"] == "RIDER"
    assert client.get("/api/rider/dashboard", headers=_auth("p-new-rider")).status_code == 200
    assert client.get("/api/admin/dashboard", headers=_auth("p-new-rider")).status_code == 403
