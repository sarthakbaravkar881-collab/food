"""
SQLite persistence layer for RescuePlate AI (Indian Edition).

Provides:
- Idempotent schema creation and demo data seeding
- Atomic conditional status transitions to prevent duplicate claims & invalid jumps
- Persistent notifications, activity feed, role settings, and landing page forms
"""

from __future__ import annotations

import json
import os
import random
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Iterator

from backend.data import (
    ACTIVITY_SEED,
    DONATIONS_SEED,
    NGO_PARTNERS_SEED,
    NOTIFICATIONS_SEED,
    ROLE_SETTINGS_SEED,
)

DEFAULT_DB_PATH = Path(__file__).resolve().parent / "rescueplate.db"
_DB_PATH: Path = Path(os.getenv("RESCUEPLATE_DB_PATH", str(DEFAULT_DB_PATH)))


class ConflictError(Exception):
    """Raised on duplicate claim or invalid workflow status transition."""


class NotFoundError(Exception):
    """Raised when a requested record does not exist."""


def configure_db_path(path: str | Path) -> None:
    global _DB_PATH
    _DB_PATH = Path(path)


def get_db_path() -> Path:
    return _DB_PATH


@contextmanager
def get_conn() -> Iterator[sqlite3.Connection]:
    _DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(_DB_PATH), timeout=15, isolation_level=None)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    try:
        yield conn
    finally:
        conn.close()


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def init_db(reset: bool = False) -> None:
    with get_conn() as conn:
        conn.execute("BEGIN IMMEDIATE;")
        if reset:
            for tbl in [
                "donations",
                "ngos",
                "notifications",
                "activity_logs",
                "role_settings",
                "registrations",
                "walkthroughs",
                "newsletter_subscribers",
            ]:
                conn.execute(f"DROP TABLE IF EXISTS {tbl};")

        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS ngos (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                neighborhood TEXT NOT NULL,
                distance_km REAL NOT NULL,
                capacity_total INTEGER NOT NULL,
                capacity_used INTEGER NOT NULL DEFAULT 0,
                storage_types TEXT NOT NULL,
                open_hours TEXT NOT NULL,
                open_hour_num REAL NOT NULL,
                close_hour_num REAL NOT NULL,
                pickup_availability TEXT NOT NULL,
                dietary_focus TEXT NOT NULL,
                contact TEXT NOT NULL
            );
            """
        )

        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS donations (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                donor TEXT NOT NULL,
                category TEXT NOT NULL,
                portions INTEGER NOT NULL,
                weight_kg REAL NOT NULL,
                temp_c REAL NOT NULL,
                window TEXT NOT NULL,
                urgency TEXT NOT NULL,
                tags TEXT NOT NULL,
                status TEXT NOT NULL,
                golden_hour INTEGER NOT NULL DEFAULT 0,
                distance_km REAL NOT NULL DEFAULT 1.6,
                receiver_id TEXT,
                receiver TEXT,
                rider TEXT,
                safety_note TEXT DEFAULT '',
                created_at TEXT NOT NULL,
                eta_min INTEGER NOT NULL DEFAULT 12,
                sort_ts REAL NOT NULL
            );
            """
        )

        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS notifications (
                id TEXT PRIMARY KEY,
                role TEXT NOT NULL,
                title TEXT NOT NULL,
                body TEXT NOT NULL,
                time_label TEXT NOT NULL,
                read INTEGER NOT NULL DEFAULT 0,
                tab TEXT NOT NULL,
                sort_ts REAL NOT NULL
            );
            """
        )

        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS activity_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                role TEXT NOT NULL,
                title TEXT NOT NULL,
                description TEXT NOT NULL,
                time_label TEXT NOT NULL,
                sort_ts REAL NOT NULL
            );
            """
        )

        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS role_settings (
                role TEXT PRIMARY KEY,
                payload TEXT NOT NULL
            );
            """
        )

        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS registrations (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                role TEXT NOT NULL,
                name TEXT NOT NULL,
                city TEXT NOT NULL,
                email TEXT NOT NULL,
                created_at TEXT NOT NULL
            );
            """
        )

        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS walkthroughs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                org TEXT NOT NULL,
                email TEXT NOT NULL,
                note TEXT DEFAULT '',
                created_at TEXT NOT NULL
            );
            """
        )

        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS newsletter_subscribers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                email TEXT UNIQUE NOT NULL,
                created_at TEXT NOT NULL
            );
            """
        )

        # Seed only if empty
        if conn.execute("SELECT COUNT(*) FROM ngos").fetchone()[0] == 0:
            for n in NGO_PARTNERS_SEED:
                conn.execute(
                    """
                    INSERT INTO ngos (
                        id, name, neighborhood, distance_km, capacity_total, capacity_used,
                        storage_types, open_hours, open_hour_num, close_hour_num,
                        pickup_availability, dietary_focus, contact
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
                    """,
                    (
                        n["id"],
                        n["name"],
                        n["neighborhood"],
                        n["distance_km"],
                        n["capacity_total"],
                        n["capacity_used"],
                        json.dumps(n["storage_types"]),
                        n["open_hours"],
                        n["open_hour_num"],
                        n["close_hour_num"],
                        n["pickup_availability"],
                        json.dumps(n["dietary_focus"]),
                        n["contact"],
                    ),
                )

        if conn.execute("SELECT COUNT(*) FROM donations").fetchone()[0] == 0:
            base_ts = datetime.now(timezone.utc).timestamp()
            for idx, d in enumerate(DONATIONS_SEED):
                conn.execute(
                    """
                    INSERT INTO donations (
                        id, title, donor, category, portions, weight_kg, temp_c, window,
                        urgency, tags, status, golden_hour, distance_km, receiver_id,
                        receiver, rider, safety_note, created_at, eta_min, sort_ts
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
                    """,
                    (
                        d["id"],
                        d["title"],
                        d["donor"],
                        d["category"],
                        d["portions"],
                        d["weight_kg"],
                        d["temp_c"],
                        d["window"],
                        d["urgency"],
                        json.dumps(d["tags"]),
                        d["status"],
                        1 if d["golden_hour"] else 0,
                        d["distance_km"],
                        d["receiver_id"],
                        d["receiver"],
                        d["rider"],
                        d["safety_note"],
                        d["created_at"],
                        d["eta_min"],
                        base_ts - idx * 60,
                    ),
                )

        if conn.execute("SELECT COUNT(*) FROM role_settings").fetchone()[0] == 0:
            for role, payload in ROLE_SETTINGS_SEED.items():
                conn.execute(
                    "INSERT INTO role_settings (role, payload) VALUES (?, ?);",
                    (role, json.dumps(payload)),
                )

        if conn.execute("SELECT COUNT(*) FROM notifications").fetchone()[0] == 0:
            base_ts = datetime.now(timezone.utc).timestamp()
            for idx, n in enumerate(NOTIFICATIONS_SEED):
                conn.execute(
                    """
                    INSERT INTO notifications (id, role, title, body, time_label, read, tab, sort_ts)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?);
                    """,
                    (
                        n["id"],
                        n["role"],
                        n["title"],
                        n["body"],
                        n["time_label"],
                        1 if n["read"] else 0,
                        n["tab"],
                        base_ts - idx * 30,
                    ),
                )

        if conn.execute("SELECT COUNT(*) FROM activity_logs").fetchone()[0] == 0:
            base_ts = datetime.now(timezone.utc).timestamp()
            for idx, a in enumerate(ACTIVITY_SEED):
                conn.execute(
                    """
                    INSERT INTO activity_logs (role, title, description, time_label, sort_ts)
                    VALUES (?, ?, ?, ?, ?);
                    """,
                    (a["role"], a["title"], a["description"], a["time_label"], base_ts - idx * 45),
                )

        conn.execute("COMMIT;")


def _row_to_donation(row: sqlite3.Row) -> dict:
    return {
        "id": row["id"],
        "title": row["title"],
        "donor": row["donor"],
        "category": row["category"],
        "portions": row["portions"],
        "weight_kg": row["weight_kg"],
        "temp_c": row["temp_c"],
        "window": row["window"],
        "urgency": row["urgency"],
        "tags": json.loads(row["tags"]),
        "status": row["status"],
        "golden_hour": bool(row["golden_hour"]),
        "distance_km": row["distance_km"],
        "receiver_id": row["receiver_id"],
        "receiver": row["receiver"],
        "rider": row["rider"],
        "safety_note": row["safety_note"] or "",
        "created_at": row["created_at"],
        "eta_min": row["eta_min"],
    }


def _row_to_ngo(row: sqlite3.Row) -> dict:
    return {
        "id": row["id"],
        "name": row["name"],
        "neighborhood": row["neighborhood"],
        "distance_km": row["distance_km"],
        "capacity_total": row["capacity_total"],
        "capacity_used": row["capacity_used"],
        "storage_types": json.loads(row["storage_types"]),
        "open_hours": row["open_hours"],
        "open_hour_num": row["open_hour_num"],
        "close_hour_num": row["close_hour_num"],
        "pickup_availability": row["pickup_availability"],
        "dietary_focus": json.loads(row["dietary_focus"]),
        "contact": row["contact"],
    }


def _add_activity(conn: sqlite3.Connection, role: str, title: str, description: str) -> None:
    conn.execute(
        "INSERT INTO activity_logs (role, title, description, time_label, sort_ts) VALUES (?, ?, ?, ?, ?);",
        (role, title, description, "Just now", datetime.now(timezone.utc).timestamp()),
    )


def _add_notification(conn: sqlite3.Connection, role: str, title: str, body: str, tab: str) -> None:
    nid = f"N-{int(datetime.now(timezone.utc).timestamp() * 1000)}-{random.randint(100, 999)}"
    conn.execute(
        "INSERT INTO notifications (id, role, title, body, time_label, read, tab, sort_ts) VALUES (?, ?, ?, ?, ?, 0, ?, ?);",
        (nid, role, title, body, "Just now", tab, datetime.now(timezone.utc).timestamp()),
    )


def _new_donation_id(conn: sqlite3.Connection) -> str:
    for _ in range(30):
        candidate = f"RP-{random.randint(1050, 9999)}"
        if not conn.execute("SELECT 1 FROM donations WHERE id = ?", (candidate,)).fetchone():
            return candidate
    return f"RP-{int(datetime.now(timezone.utc).timestamp()) % 100000}"


# -------------------- Queries --------------------

def list_ngos() -> list[dict]:
    with get_conn() as conn:
        rows = conn.execute("SELECT * FROM ngos ORDER BY distance_km ASC").fetchall()
        return [_row_to_ngo(r) for r in rows]


def list_donations(status: str | None = None, search: str | None = None) -> list[dict]:
    with get_conn() as conn:
        if status and status != "All":
            rows = conn.execute(
                "SELECT * FROM donations WHERE status = ? ORDER BY sort_ts DESC", (status,)
            ).fetchall()
        else:
            rows = conn.execute("SELECT * FROM donations ORDER BY sort_ts DESC").fetchall()
        items = [_row_to_donation(r) for r in rows]
        if search and search.strip():
            q = search.strip().lower()
            items = [
                d
                for d in items
                if q in " ".join(
                    [d["id"], d["title"], d["donor"], d["category"], d["receiver"] or "", d["rider"] or "", *d["tags"]]
                ).lower()
            ]
        return items


def get_donation(donation_id: str) -> dict:
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM donations WHERE id = ?", (donation_id,)).fetchone()
        if not row:
            raise NotFoundError(f"Donation {donation_id} not found.")
        return _row_to_donation(row)


def list_activity(limit: int = 12) -> list[dict]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT id, role, title, description, time_label FROM activity_logs ORDER BY sort_ts DESC LIMIT ?",
            (limit,),
        ).fetchall()
        return [
            {
                "id": r["id"],
                "role": r["role"],
                "title": r["title"],
                "desc": r["description"],
                "time": r["time_label"],
            }
            for r in rows
        ]


def list_notifications(role: str) -> list[dict]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM notifications WHERE role = ? ORDER BY sort_ts DESC LIMIT 30", (role,)
        ).fetchall()
        return [
            {
                "id": r["id"],
                "role": r["role"],
                "title": r["title"],
                "body": r["body"],
                "time": r["time_label"],
                "read": bool(r["read"]),
                "tab": r["tab"],
            }
            for r in rows
        ]


def mark_notification_read(notif_id: str) -> None:
    with get_conn() as conn:
        conn.execute("UPDATE notifications SET read = 1 WHERE id = ?", (notif_id,))


def mark_all_notifications_read(role: str) -> None:
    with get_conn() as conn:
        conn.execute("UPDATE notifications SET read = 1 WHERE role = ?", (role,))


def clear_read_notifications(role: str) -> None:
    with get_conn() as conn:
        conn.execute("DELETE FROM notifications WHERE role = ? AND read = 1", (role,))


def get_settings(role: str) -> dict:
    with get_conn() as conn:
        row = conn.execute("SELECT payload FROM role_settings WHERE role = ?", (role,)).fetchone()
        if not row:
            raise NotFoundError(f"Settings for role '{role}' not found.")
        return json.loads(row["payload"])


def update_settings(role: str, updates: dict) -> dict:
    with get_conn() as conn:
        conn.execute("BEGIN IMMEDIATE;")
        row = conn.execute("SELECT payload FROM role_settings WHERE role = ?", (role,)).fetchone()
        if not row:
            conn.execute("ROLLBACK;")
            raise NotFoundError(f"Settings for role '{role}' not found.")
        current = json.loads(row["payload"])
        current.update({k: v for k, v in updates.items() if v is not None})
        conn.execute(
            "UPDATE role_settings SET payload = ? WHERE role = ?",
            (json.dumps(current), role),
        )
        # Keep NGO capacity_total synced if Receiver updates it
        if role == "receiver" and "capacity_total" in updates and updates["capacity_total"] is not None:
            ngo_id = current.get("ngo_id", "NGO-01")
            conn.execute(
                "UPDATE ngos SET capacity_total = ? WHERE id = ?",
                (int(updates["capacity_total"]), ngo_id),
            )
        conn.execute("COMMIT;")
        return current


# -------------------- Mutations (Strict State Machine + Atomic Locking) --------------------

def create_donation(payload: dict) -> dict:
    with get_conn() as conn:
        conn.execute("BEGIN IMMEDIATE;")
        donor_row = conn.execute("SELECT payload FROM role_settings WHERE role = 'donor'").fetchone()
        donor_org = json.loads(donor_row["payload"])["org"] if donor_row else "Annapurna Udupi Kitchen"

        don_id = _new_donation_id(conn)
        ts = datetime.now(timezone.utc).timestamp()
        tags = payload.get("tags") or ["Pure Veg"]
        donor_name = payload.get("donor") or donor_org

        conn.execute(
            """
            INSERT INTO donations (
                id, title, donor, category, portions, weight_kg, temp_c, window,
                urgency, tags, status, golden_hour, distance_km, receiver_id,
                receiver, rider, safety_note, created_at, eta_min, sort_ts
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'available', 0, ?, NULL, NULL, NULL, '', 'Just now', 12, ?);
            """,
            (
                don_id,
                payload["title"].strip(),
                donor_name,
                payload["category"],
                int(payload["portions"]),
                float(payload["weight_kg"]),
                float(payload["temp_c"]),
                payload["window"].strip(),
                payload["urgency"],
                json.dumps(tags),
                float(payload.get("distance_km", 1.6)),
                ts,
            ),
        )
        _add_activity(conn, "donor", f"{donor_name} posted {don_id}", f"{payload['title']} · {payload['portions']} plates ({payload['weight_kg']} kg)")
        _add_notification(conn, "receiver", f"New surplus: {payload['title']}", f"{payload['portions']} plates from {donor_name} available now.", "browse")
        row = conn.execute("SELECT * FROM donations WHERE id = ?", (don_id,)).fetchone()
        conn.execute("COMMIT;")
        return _row_to_donation(row)


def update_donation(donation_id: str, updates: dict) -> dict:
    with get_conn() as conn:
        conn.execute("BEGIN IMMEDIATE;")
        row = conn.execute("SELECT * FROM donations WHERE id = ?", (donation_id,)).fetchone()
        if not row:
            conn.execute("ROLLBACK;")
            raise NotFoundError(f"Donation {donation_id} not found.")
        if row["status"] != "available":
            conn.execute("ROLLBACK;")
            raise ConflictError(f"Only available donations can be edited (current status: {row['status']}).")

        merged = _row_to_donation(row)
        for key in ["title", "category", "portions", "weight_kg", "temp_c", "window", "urgency", "tags", "golden_hour"]:
            if key in updates and updates[key] is not None:
                merged[key] = updates[key]

        conn.execute(
            """
            UPDATE donations SET
                title = ?, category = ?, portions = ?, weight_kg = ?, temp_c = ?,
                window = ?, urgency = ?, tags = ?, golden_hour = ?
            WHERE id = ? AND status = 'available';
            """,
            (
                merged["title"],
                merged["category"],
                int(merged["portions"]),
                float(merged["weight_kg"]),
                float(merged["temp_c"]),
                merged["window"],
                merged["urgency"],
                json.dumps(merged["tags"]),
                1 if merged["golden_hour"] else 0,
                donation_id,
            ),
        )
        _add_activity(conn, "donor", f"Updated {donation_id}", f"{merged['title']} ({merged['portions']} plates)")
        updated = conn.execute("SELECT * FROM donations WHERE id = ?", (donation_id,)).fetchone()
        conn.execute("COMMIT;")
        return _row_to_donation(updated)


def delete_donation(donation_id: str) -> None:
    with get_conn() as conn:
        conn.execute("BEGIN IMMEDIATE;")
        row = conn.execute("SELECT status FROM donations WHERE id = ?", (donation_id,)).fetchone()
        if not row:
            conn.execute("ROLLBACK;")
            raise NotFoundError(f"Donation {donation_id} not found.")
        if row["status"] != "available":
            conn.execute("ROLLBACK;")
            raise ConflictError(f"Cannot remove {donation_id} after it has been {row['status']}.")
        conn.execute("DELETE FROM donations WHERE id = ? AND status = 'available'", (donation_id,))
        _add_activity(conn, "donor", f"Removed listing {donation_id}", "Unclaimed surplus withdrawn by donor")
        conn.execute("COMMIT;")


def claim_donation(donation_id: str, receiver_id: str | None = None, receiver_name: str | None = None) -> dict:
    with get_conn() as conn:
        conn.execute("BEGIN IMMEDIATE;")
        row = conn.execute("SELECT * FROM donations WHERE id = ?", (donation_id,)).fetchone()
        if not row:
            conn.execute("ROLLBACK;")
            raise NotFoundError(f"Donation {donation_id} not found.")

        if not receiver_name:
            rec_settings = json.loads(conn.execute("SELECT payload FROM role_settings WHERE role = 'receiver'").fetchone()["payload"])
            receiver_name = rec_settings["org"]
            receiver_id = receiver_id or rec_settings.get("ngo_id", "NGO-01")

        # Atomic conditional update prevents race-condition duplicate claims
        cur = conn.execute(
            """
            UPDATE donations
            SET status = 'claimed', receiver_id = ?, receiver = ?
            WHERE id = ? AND status = 'available';
            """,
            (receiver_id, receiver_name, donation_id),
        )
        if cur.rowcount == 0:
            conn.execute("ROLLBACK;")
            raise ConflictError(f"Donation {donation_id} is already '{row['status']}' and cannot be claimed again.")

        if receiver_id:
            conn.execute(
                "UPDATE ngos SET capacity_used = MIN(capacity_total, capacity_used + ?) WHERE id = ?",
                (row["portions"], receiver_id),
            )

        _add_activity(conn, "receiver", f"{receiver_name} claimed {donation_id}", f"{row['portions']} plates from {row['donor']}")
        _add_notification(conn, "donor", f"Surplus {donation_id} claimed!", f"{receiver_name} reserved {row['portions']} plates.", "pickups")
        _add_notification(conn, "rider", f"New pickup ready: {donation_id}", f"{row['donor']} → {receiver_name} ({row['distance_km']} km).", "runs")
        updated = conn.execute("SELECT * FROM donations WHERE id = ?", (donation_id,)).fetchone()
        conn.execute("COMMIT;")
        return _row_to_donation(updated)


def release_donation(donation_id: str) -> dict:
    with get_conn() as conn:
        conn.execute("BEGIN IMMEDIATE;")
        row = conn.execute("SELECT * FROM donations WHERE id = ?", (donation_id,)).fetchone()
        if not row:
            conn.execute("ROLLBACK;")
            raise NotFoundError(f"Donation {donation_id} not found.")
        cur = conn.execute(
            """
            UPDATE donations
            SET status = 'available', receiver_id = NULL, receiver = NULL, rider = NULL
            WHERE id = ? AND status = 'claimed';
            """,
            (donation_id,),
        )
        if cur.rowcount == 0:
            conn.execute("ROLLBACK;")
            raise ConflictError(f"Only 'claimed' donations can be released (current: '{row['status']}').")
        if row["receiver_id"]:
            conn.execute(
                "UPDATE ngos SET capacity_used = MAX(0, capacity_used - ?) WHERE id = ?",
                (row["portions"], row["receiver_id"]),
            )
        _add_activity(conn, "receiver", f"Released claim on {donation_id}", "Returned to available pool")
        updated = conn.execute("SELECT * FROM donations WHERE id = ?", (donation_id,)).fetchone()
        conn.execute("COMMIT;")
        return _row_to_donation(updated)


def accept_run(donation_id: str, rider_name: str | None = None) -> dict:
    with get_conn() as conn:
        conn.execute("BEGIN IMMEDIATE;")
        row = conn.execute("SELECT * FROM donations WHERE id = ?", (donation_id,)).fetchone()
        if not row:
            conn.execute("ROLLBACK;")
            raise NotFoundError(f"Donation {donation_id} not found.")
        if not rider_name:
            rider_settings = json.loads(conn.execute("SELECT payload FROM role_settings WHERE role = 'rider'").fetchone()["payload"])
            rider_name = rider_settings["name"]

        cur = conn.execute(
            "UPDATE donations SET status = 'assigned', rider = ? WHERE id = ? AND status = 'claimed';",
            (rider_name, donation_id),
        )
        if cur.rowcount == 0:
            conn.execute("ROLLBACK;")
            raise ConflictError(f"Run {donation_id} must be 'claimed' before rider assignment (current: '{row['status']}').")

        _add_activity(conn, "rider", f"{rider_name} accepted {donation_id}", f"{row['donor']} → {row['receiver']}")
        _add_notification(conn, "donor", f"Rider assigned for {donation_id}", f"{rider_name} is heading to your kitchen.", "pickups")
        _add_notification(conn, "receiver", f"Rider assigned for {donation_id}", f"{rider_name} accepted your pickup run.", "incoming")
        updated = conn.execute("SELECT * FROM donations WHERE id = ?", (donation_id,)).fetchone()
        conn.execute("COMMIT;")
        return _row_to_donation(updated)


def return_run_to_queue(donation_id: str) -> dict:
    with get_conn() as conn:
        conn.execute("BEGIN IMMEDIATE;")
        row = conn.execute("SELECT * FROM donations WHERE id = ?", (donation_id,)).fetchone()
        if not row:
            conn.execute("ROLLBACK;")
            raise NotFoundError(f"Donation {donation_id} not found.")
        cur = conn.execute(
            "UPDATE donations SET status = 'claimed', rider = NULL WHERE id = ? AND status IN ('assigned', 'transit');",
            (donation_id,),
        )
        if cur.rowcount == 0:
            conn.execute("ROLLBACK;")
            raise ConflictError(f"Run {donation_id} cannot be returned from status '{row['status']}'.")
        _add_activity(conn, "rider", f"Returned {donation_id} to open queue", "Available for nearby riders")
        updated = conn.execute("SELECT * FROM donations WHERE id = ?", (donation_id,)).fetchone()
        conn.execute("COMMIT;")
        return _row_to_donation(updated)


def pickup_run(donation_id: str, temp_c: float | None = None) -> dict:
    with get_conn() as conn:
        conn.execute("BEGIN IMMEDIATE;")
        row = conn.execute("SELECT * FROM donations WHERE id = ?", (donation_id,)).fetchone()
        if not row:
            conn.execute("ROLLBACK;")
            raise NotFoundError(f"Donation {donation_id} not found.")
        new_temp = float(temp_c) if temp_c is not None else float(row["temp_c"])
        cur = conn.execute(
            "UPDATE donations SET status = 'transit', temp_c = ? WHERE id = ? AND status = 'assigned';",
            (new_temp, donation_id),
        )
        if cur.rowcount == 0:
            conn.execute("ROLLBACK;")
            raise ConflictError(f"Run {donation_id} must be 'assigned' before pickup (current: '{row['status']}').")
        _add_activity(conn, "rider", f"Picked up {donation_id}", f"In transit to {row['receiver']} ({new_temp}°C)")
        _add_notification(conn, "receiver", f"{donation_id} is on the way!", f"{row['rider']} picked up {row['portions']} plates ({new_temp}°C).", "incoming")
        updated = conn.execute("SELECT * FROM donations WHERE id = ?", (donation_id,)).fetchone()
        conn.execute("COMMIT;")
        return _row_to_donation(updated)


def deliver_run(donation_id: str) -> dict:
    with get_conn() as conn:
        conn.execute("BEGIN IMMEDIATE;")
        row = conn.execute("SELECT * FROM donations WHERE id = ?", (donation_id,)).fetchone()
        if not row:
            conn.execute("ROLLBACK;")
            raise NotFoundError(f"Donation {donation_id} not found.")
        cur = conn.execute(
            "UPDATE donations SET status = 'delivered' WHERE id = ? AND status = 'transit';",
            (donation_id,),
        )
        if cur.rowcount == 0:
            conn.execute("ROLLBACK;")
            raise ConflictError(f"Run {donation_id} must be 'transit' before delivery (current: '{row['status']}').")

        # Log +0.3 volunteer hours
        rider_row = conn.execute("SELECT payload FROM role_settings WHERE role = 'rider'").fetchone()
        if rider_row:
            rp = json.loads(rider_row["payload"])
            rp["total_hours"] = round(float(rp.get("total_hours", 0)) + 0.3, 1)
            conn.execute("UPDATE role_settings SET payload = ? WHERE role = 'rider'", (json.dumps(rp),))

        _add_activity(conn, "rider", f"Delivered {donation_id}", f"Dropped off at {row['receiver']}")
        _add_notification(conn, "receiver", f"{donation_id} delivered — please verify", "Log arrival temperature to finalize FSSAI receipt.", "incoming")
        _add_notification(conn, "donor", f"{donation_id} delivered safely", f"{row['portions']} plates reached {row['receiver']}.", "pickups")
        updated = conn.execute("SELECT * FROM donations WHERE id = ?", (donation_id,)).fetchone()
        conn.execute("COMMIT;")
        return _row_to_donation(updated)


def verify_donation(donation_id: str, temp_c: float, note: str = "") -> dict:
    with get_conn() as conn:
        conn.execute("BEGIN IMMEDIATE;")
        row = conn.execute("SELECT * FROM donations WHERE id = ?", (donation_id,)).fetchone()
        if not row:
            conn.execute("ROLLBACK;")
            raise NotFoundError(f"Donation {donation_id} not found.")
        cur = conn.execute(
            "UPDATE donations SET status = 'verified', temp_c = ?, safety_note = ? WHERE id = ? AND status = 'delivered';",
            (float(temp_c), note.strip(), donation_id),
        )
        if cur.rowcount == 0:
            conn.execute("ROLLBACK;")
            raise ConflictError(f"Donation {donation_id} must be 'delivered' before verification (current: '{row['status']}').")

        if row["receiver_id"]:
            conn.execute(
                "UPDATE ngos SET capacity_used = MAX(0, capacity_used - ?) WHERE id = ?",
                (row["portions"], row["receiver_id"]),
            )
        _add_activity(conn, "receiver", f"Verified receipt for {donation_id}", f"{row['portions']} plates logged safe at {temp_c}°C")
        _add_notification(conn, "donor", f"80G Receipt verified for {donation_id}", f"{row['receiver']} confirmed safe arrival at {temp_c}°C.", "impact")
        updated = conn.execute("SELECT * FROM donations WHERE id = ?", (donation_id,)).fetchone()
        conn.execute("COMMIT;")
        return _row_to_donation(updated)


def assign_matched_ngo(payload: dict) -> dict:
    with get_conn() as conn:
        conn.execute("BEGIN IMMEDIATE;")
        ngo_row = conn.execute("SELECT * FROM ngos WHERE id = ?", (payload["ngo_id"],)).fetchone()
        if not ngo_row:
            conn.execute("ROLLBACK;")
            raise NotFoundError(f"NGO {payload['ngo_id']} not found.")
        ngo = _row_to_ngo(ngo_row)
        available_slots = ngo["capacity_total"] - ngo["capacity_used"]
        qty = int(payload["quantity_portions"])
        if qty > available_slots:
            conn.execute("ROLLBACK;")
            raise ConflictError(f"{ngo['name']} only has {available_slots} open slots for {qty} plates.")

        donor_org = json.loads(conn.execute("SELECT payload FROM role_settings WHERE role = 'donor'").fetchone()["payload"])["org"]
        storage = payload["storage_required"]
        default_temp = {"Hot-Held": 62.0, "Frozen": -18.0, "Ambient": 20.0, "Refrigerated": 4.0}.get(storage, 4.0)
        don_id = _new_donation_id(conn)
        ts = datetime.now(timezone.utc).timestamp()

        conn.execute(
            """
            INSERT INTO donations (
                id, title, donor, category, portions, weight_kg, temp_c, window,
                urgency, tags, status, golden_hour, distance_km, receiver_id,
                receiver, rider, safety_note, created_at, eta_min, sort_ts
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'claimed', 0, ?, ?, ?, NULL, '', 'Just now', ?, ?);
            """,
            (
                don_id,
                f"Matched {storage} Surplus Batch ({ngo['neighborhood'].split(',')[0]})",
                donor_org,
                "North Indian Thali" if storage == "Hot-Held" else "South Indian Tiffin",
                qty,
                round(qty * 0.55, 1),
                default_temp,
                f"{payload['pickup_time']} pickup",
                "Soon" if int(payload.get("expires_in_minutes", 90)) <= 60 else "Normal",
                json.dumps(payload.get("dietary_tags") or ["Pure Veg"]),
                ngo["distance_km"],
                ngo["id"],
                ngo["name"],
                round(ngo["distance_km"] * 4.5 + 12),
                ts,
            ),
        )
        conn.execute("UPDATE ngos SET capacity_used = MIN(capacity_total, capacity_used + ?) WHERE id = ?", (qty, ngo["id"]))
        _add_activity(conn, "donor", f"Matched {don_id} → {ngo['name']}", f"{qty} plates assigned via rule-based matching")
        _add_notification(conn, "receiver", f"Matched batch {don_id} assigned", f"{qty} plates from {donor_org} reserved for {ngo['name']}.", "incoming")
        _add_notification(conn, "rider", f"New matched pickup: {don_id}", f"{donor_org} → {ngo['name']} ({ngo['distance_km']} km).", "runs")
        row = conn.execute("SELECT * FROM donations WHERE id = ?", (don_id,)).fetchone()
        conn.execute("COMMIT;")
        return _row_to_donation(row)


# -------------------- Analytics & Landing Page Forms --------------------

def compute_analytics(role: str = "donor", range_key: str = "30d") -> dict:
    with get_conn() as conn:
        rows = [_row_to_donation(r) for r in conn.execute("SELECT * FROM donations").fetchall()]
        ngo_row = conn.execute("SELECT * FROM ngos WHERE id = 'NGO-01'").fetchone()
        ngo = _row_to_ngo(ngo_row) if ngo_row else {"capacity_total": 140, "capacity_used": 68}
        rider_settings = json.loads(conn.execute("SELECT payload FROM role_settings WHERE role = 'rider'").fetchone()["payload"])

    verified_meals = sum(d["portions"] for d in rows if d["status"] == "verified")
    delivered_meals = sum(d["portions"] for d in rows if d["status"] in ("delivered", "verified"))
    total_listed_meals = sum(d["portions"] for d in rows)
    total_weight_kg = round(sum(d["weight_kg"] for d in rows), 1)
    active_listings = sum(1 for d in rows if d["status"] in ("available", "claimed", "assigned", "transit"))
    available_count = sum(1 for d in rows if d["status"] == "available")
    claimed_count = sum(1 for d in rows if d["status"] == "claimed")
    incoming_count = sum(1 for d in rows if d["status"] in ("claimed", "assigned", "transit", "delivered"))
    open_slots = max(0, ngo["capacity_total"] - ngo["capacity_used"])

    # Historical baseline (synthetic) + live SQLite meals so every action visibly moves KPIs!
    historical_base_meals = 412
    meals_rescued = historical_base_meals + delivered_meals
    co2e_kg = round(meals_rescued * 0.76)
    water_litres = meals_rescued * 620
    tax_value_inr = round(meals_rescued * 120)

    categories = ["South Indian Tiffin", "North Indian Thali", "Biryani & Rice", "Sweets & Snacks"]
    cat_breakdown = [
        {
            "label": cat,
            "value": sum(d["portions"] for d in rows if d["category"] == cat),
        }
        for cat in categories
    ]

    if range_key == "7d":
        labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
        primary_series = [52, 61, 58, 66, 74, 82, max(10, delivered_meals)]
        secondary_series = [60, 68, 64, 72, 82, 90, max(14, total_listed_meals // 2)]
    elif range_key == "90d":
        labels = ["Oct", "Nov", "Dec"]
        primary_series = [360, 412, meals_rescued]
        secondary_series = [395, 450, meals_rescued + available_count * 12]
    else:
        labels = ["Wk 1", "Wk 2", "Wk 3", "Wk 4"]
        primary_series = [94, 112, 128, max(20, delivered_meals + 46)]
        secondary_series = [108, 124, 140, max(28, total_listed_meals)]

    return {
        "role": role,
        "range": range_key,
        "currency": "INR",
        "is_synthetic_baseline": True,
        "kpis": {
            "meals_rescued": meals_rescued,
            "verified_meals": verified_meals,
            "delivered_meals": delivered_meals,
            "total_listed_meals": total_listed_meals,
            "total_weight_kg": total_weight_kg,
            "active_listings": active_listings,
            "available_count": available_count,
            "claimed_count": claimed_count,
            "incoming_count": incoming_count,
            "co2e_kg": co2e_kg,
            "water_litres": water_litres,
            "tax_value_inr": tax_value_inr,
            "open_slots": open_slots,
            "capacity_total": ngo["capacity_total"],
            "rider_hours": rider_settings.get("total_hours", 32.5),
            "completed_runs": sum(1 for d in rows if d["status"] in ("delivered", "verified")),
        },
        "chart": {
            "labels": labels,
            "primary": primary_series,
            "secondary": secondary_series,
        },
        "categories": cat_breakdown,
    }


def save_registration(role: str, name: str, city: str, email: str) -> dict:
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO registrations (role, name, city, email, created_at) VALUES (?, ?, ?, ?, ?);",
            (role, name.strip(), city.strip(), email.strip().lower(), _now_iso()),
        )
    role_map = {"restaurant": "donor", "donor": "donor", "shelter": "receiver", "receiver": "receiver", "courier": "rider", "rider": "rider", "diner": "donor"}
    return {"status": "registered", "dashboard_role": role_map.get(role, "donor"), "email": email.strip().lower()}


def save_walkthrough(name: str, org: str, email: str, note: str) -> dict:
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO walkthroughs (name, org, email, note, created_at) VALUES (?, ?, ?, ?, ?);",
            (name.strip(), org.strip(), email.strip().lower(), note.strip(), _now_iso()),
        )
    return {"status": "requested", "email": email.strip().lower()}


def save_newsletter(email: str) -> dict:
    with get_conn() as conn:
        conn.execute(
            "INSERT OR IGNORE INTO newsletter_subscribers (email, created_at) VALUES (?, ?);",
            (email.strip().lower(), _now_iso()),
        )
    return {"status": "subscribed", "email": email.strip().lower()}
