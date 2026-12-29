# RescuePlate AI (India) — Role-Based Food Rescue Platform

**Good food deserves a second chance.**  
RescuePlate AI connects Indian kitchens, NGOs/orphanages, volunteer riders, and platform admins through **four completely separate, JWT-authenticated role-based portals** powered by **FastAPI + SQLAlchemy + SQLite**.

---

## Quick Start

```powershell
pip install -r backend/requirements.txt
python -m uvicorn backend.main:app --reload --port 8000
```

Open **`http://127.0.0.1:8000/`** (landing page) or **`http://127.0.0.1:8000/login`** (role selection hub).  
Interactive Swagger docs: **`http://127.0.0.1:8000/docs`**.

*(The SQLite database `backend/rescueplate_auth.db` is created and seeded automatically on first startup.)*

---

## Separate Portal URLs

| Role | Theme | Login URL | Register URL | Protected Portal Routes |
|---|---|---|---|---|
| **Role Hub** | Brand | `/login` | — | Choose role + one-click Demo Login |
| **Donor** | Green `#2E7D32` / `#E8F5E9` | `/donor/login` | `/donor/register` | `/donor/dashboard`, `/donor/donations`, `/donor/donate`, `/donor/forecast`, `/donor/profile`, `/donor/notifications` |
| **Receiver** | Orange `#EF6C00` / `#FFF3E0` | `/receiver/login` | `/receiver/register` | `/receiver/dashboard`, `/receiver/available-food`, `/receiver/claims`, `/receiver/profile`, `/receiver/notifications` |
| **Rider** | Blue `#1565C0` / `#E3F2FD` | `/rider/login` | `/rider/register` | `/rider/dashboard`, `/rider/tasks`, `/rider/active-delivery`, `/rider/history`, `/rider/profile`, `/rider/notifications` |
| **Admin** | Dark Forest `#14532D` / grey | `/admin/login` | **Not available (seeded only)** | `/admin/dashboard`, `/admin/users`, `/admin/donations`, `/admin/deliveries`, `/admin/analytics` |

Cross-role manual URL visits display a **403 Access Denied** page and are also rejected by the FastAPI backend (`403 Forbidden`).

---

## Demo Credentials (Hackathon Seeded Accounts)

| Role | Email | Password | Organization / Profile |
|---|---|---|---|
| **Donor (Primary)** | `donor@rescueplate.in` | `Donor@123` | Annapurna Udupi Kitchen (Ananya Nair) |
| **Donor 2 (IDOR test)** | `spiceroute@rescueplate.in` | `Donor@123` | Spice Route Bhojanalaya (Vikram Rao) |
| **Receiver (Primary)** | `receiver@rescueplate.in` | `Receiver@123` | Akshaya Seva Foundation (Rajesh Kulkarni) |
| **Receiver 2 (IDOR test)** | `ashakiran@rescueplate.in` | `Receiver@123` | Asha Kiran Shelter Home (Kavita Nair) |
| **Rider (Primary)** | `rider@rescueplate.in` | `Rider@123` | Arjun Deshmukh (Electric Scooter) |
| **Rider 2 (IDOR test)** | `meera.rider@rescueplate.in` | `Rider@123` | Meera Iyer (Cargo E-Bike) |
| **Admin** | `admin@rescueplate.in` | `Admin@123` | Dr. Sunita Menon (Platform Admin) |

---

## Shared Donation Status Workflow

`PENDING → REVIEW_REQUIRED (>80 kg) → AVAILABLE → CLAIMED → RIDER_ASSIGNED → PICKED_UP → IN_TRANSIT → DELIVERED` (plus `CANCELLED`, `EXPIRED`, `REJECTED`).

- **Duplicate claims & duplicate rider assignments** are blocked atomically with SQLAlchemy conditional `UPDATE` checks (`HTTP 409 Conflict`).
- **Admin review** checks operational completeness only and is **not a food safety certification**.
- **Demand forecasting** is explicitly labeled as an **estimate** (recency-weighted moving average on synthetic data).

---

## Run Tests (TDD)

```powershell
python -m pytest tests/test_rbac.py -v
```

Covers all 18 required scenarios: login per role, cross-role `403`, unauthenticated `401`, Donor/Receiver/Rider IDOR (`404`), no public admin registration, role-tampering prevention, tampered JWT rejection (`401`), duplicate claims/assignments (`409`), expired claim blocking (`409`), admin review, self-suspend protection, and all 30+ portal HTML routes.

---

## Security Architecture & Known Hackathon Limitations

- **Password hashing:** Python stdlib `hashlib.scrypt` (RFC 7914 memory-hard KDF, random 16-byte salt per user, constant-time `hmac.compare_digest`). Used instead of `bcrypt` because `bcrypt`/`passlib` are not installed in this Python environment.
- **JWT:** Standard RFC 7519 HS256 signed token with `sub`, `role`, `iss`, `iat`, `exp` (8h TTL). The backend always reloads the user from SQLAlchemy and checks both `user.status == 'ACTIVE'` and `payload['role'] == user.role`.
- **Secret management:** Configure `RESCUEPLATE_JWT_SECRET` in production; local development generates a random ephemeral key per process (tokens reset on server restart).
- **Storage limitation:** Frontend stores the Bearer JWT in `localStorage` for hackathon simplicity and clears it completely on logout. Production deployments should use `HttpOnly; Secure; SameSite=Lax` cookies, CSRF protection, refresh-token rotation, rate limiting, and HTTPS.


---

## Firebase Authentication Integration

### Security Hygiene
- **Never** place `service-account.json` inside `frontend/`. It has been moved to `backend/service-account.json` and excluded via `.gitignore`.
- **Never** commit real `.env` files. Use `frontend/.env.example` and `backend/.env.example` as templates.

### Firebase Console Setup Steps
1. Open your project in the [Firebase Console](https://console.firebase.google.com/).
2. Go to **Authentication → Sign-in method** and enable **Email/Password**.
3. Go to **Project settings → General → Your apps** (Web app) and copy values into `frontend/.env`:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
   - `VITE_FIREBASE_MEASUREMENT_ID` (optional)
4. Go to **Project settings → Service accounts → Generate new private key**, save as **`backend/service-account.json`** (or set `FIREBASE_CREDENTIALS_PATH` / `FIREBASE_PROJECT_ID` + `FIREBASE_CLIENT_EMAIL` + `FIREBASE_PRIVATE_KEY` in `backend/.env`).
5. Under **Authentication → Settings → Authorized domains**, add `127.0.0.1` and `localhost` for local testing.

### Run Tests (Firebase + Migration + RBAC)
```powershell
python -m pytest tests/test_firebase_integration.py tests/test_rbac.py -v
```
