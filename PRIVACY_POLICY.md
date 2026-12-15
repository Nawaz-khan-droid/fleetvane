# Privacy Policy — [APP_NAME] (FleetVane Beta)

**Last Updated:** December 15, 2026  
**Project Status:** Personal / Hobby Beta Software (Non-Commercial)

---

## 1. Independent Developer Identity

**[APP_NAME]** ("the Project", "we", "us") is an independent, non-corporate software engineering and beta-testing project developed and operated by **[DEVELOPER_NAME]**, an individual developer based in **Maharashtra, India**.

This project is **not** operated by a registered company or commercial entity. For privacy questions, consent withdrawal, or data deletion requests, contact:

- **Developer / Data Fiduciary Contact:** [DEVELOPER_NAME]  
- **Location:** Maharashtra, India  
- **Contact Email:** [PRIVACY_EMAIL]

---

## 2. Age Requirement (18+)

This platform is intended strictly for individuals aged **18 years or older**. We do not knowingly collect personal data from minors under 18. If you believe a minor has submitted data to [APP_NAME], please email **[PRIVACY_EMAIL]** so we can promptly delete it.

---

## 3. Data We Actually Collect & Store

Based directly on the database schema and API endpoints of [APP_NAME], we collect and store **only** the following categories of data:

### 3.1 Account & Profile Data (`users`, `driver_profiles`, `companies`)
- **Account Credentials & Identity:** Full name, email address, phone number (optional), account role (`CLIENT`, `DRIVER`, `MANAGER`, or `ADMIN`), account status (`ACTIVE` / `PENDING_ACTIVATION`), demo flag, and a `BCrypt`-hashed password (`password_hash`). We never store plaintext passwords.
- **Organization / Tenant Metadata:** Company/organization name and resource quota limits (`max_vehicles`, `max_drivers`, `max_devices`).
- **Driver Profile Data:** Driver's commercial/transport license number and linked vehicle ID (if assigned by a Manager).

*(Note: [APP_NAME] does **not** collect government identity numbers such as Aadhaar/PAN, bank/payment card details, or GST billing records.)*

### 3.2 Fleet, Shipment & Proof of Delivery Data (`vehicles`, `depots`, `shipments`, `incident_reports`)
- **Fleet & Depot Records:** Vehicle license plate number, vehicle type, model, fuel type, weight/volume capacity (`capacity`, `max_volume_m3`), operational status (`AVAILABLE`, `IN_USE`, `MAINTENANCE`), depot addresses, and coordinates.
- **Consignment / Shipment Records:** Pickup and delivery addresses and lat/lng coordinates, parcel weight and dimensions (`length_cm`, `width_cm`, `height_cm`, `volume_m3`), category, description, one-time QR pickup token (`qr_token`), status timestamps (`assigned_at`, `picked_up_at`, `delivered_at`, `cancelled_at`), and driver incident/delay descriptions (`incident_reports`).
- **Proof of Delivery (PoD):** Delivery confirmation package photo (`pod_photo_base64`) and recipient signature (`pod_signature_base64`) stored as Base64 text in PostgreSQL when a delivery is completed.

### 3.3 Real-Time & Historical GPS Telemetry (`gps_devices`, `gps_events`)
Telemetry is collected via the **Traccar Client** mobile application (`GET`/`POST /api/gps/ping` OsmAnd HTTP/HTTPS & JSON formats) or optional driver browser geolocation (`PUT /api/tracking/vehicles/{id}/location`) while a trip is active:
- **Unique Traccar Device Identifier** (`gps_device_identifier`) and operator-assigned label (`device_name`)
- **Coordinates:** Latitude and longitude (pings with horizontal accuracy worse than `100.0` meters or invalid `[0,0]` coordinates are ignored)
- **Motion Metrics:** Speed and bearing/heading (calculated from consecutive coordinates if omitted)
- **Signal Accuracy & Timestamps:** Horizontal GPS accuracy in meters (`last_accuracy` on `gps_devices`) and server UTC timestamps (`last_location_update` on `gps_devices`, `recorded_at` on `gps_events`)

*(Note: Our current ingestion controller and schema do **not** extract or store altitude or mobile battery level.)*

### 3.4 Authentication Tokens & Browser Storage
- **Access Token (JWT):** Short-lived stateless JWT (`15 minutes`) stored in browser `localStorage` (`fv_token`) solely for authenticated API/WebSocket requests.
- **Refresh Token (`refresh_tokens`):** Long-lived opaque token stored hashed (SHA-256) in PostgreSQL and transmitted as an `HttpOnly` cookie (`refresh_token`, `SameSite=Lax`) for `7 days`.
- **Driver Invitation Tokens (`invitation_tokens`):** Stored SHA-256 hashed with a `48-hour` expiration window.

---

## 4. Lawful Use, Testing/Simulation Scope & Consent Requirement

[APP_NAME] is a **beta fleet-coordination, testing, and simulation tool** (including simulated demo vehicles strictly isolated to the demo company).

**Strict Anti-Stalking & Consent Rule:**  
Users and fleet administrators are **strictly prohibited** from installing, configuring, or linking **Traccar Client** or browser tracking on any smartphone, device, or vehicle without the **explicit, informed consent** of the device owner or driver. Using [APP_NAME] for covert surveillance, unauthorized tracking, or stalking is strictly forbidden and unlawful.

---

## 5. Third-Party Sub-Processors & Data Flow

To operate this beta project on low-cost/free-tier cloud infrastructure, limited data passes through the following services:

1. **Supabase (PostgreSQL Database):** Stores user accounts, fleet/shipment data, Proof of Delivery images/signatures, linked Traccar device metadata, and historical GPS coordinates.
2. **Render.com (Cloud Hosting):** Executes the Java backend Docker container and Next.js frontend server, and retains transient HTTP access/application console logs.
3. **Google Maps Platform:** Loads interactive maps in your browser and, when traffic corridors are requested by the backend, receives origin/destination coordinates via Google Routes API (cached in memory for `10` minutes).
4. **MapTiler & OpenStreetMap / CartoDB:** Serves Leaflet map tiles in the browser (falls back to public OpenStreetMap / CartoDB tile servers when no MapTiler key is configured).
5. **OSRM (`router.project-osrm.org`):** Public external HTTP routing API used to calculate driving distances and road route polylines from pickup, dropoff, and vehicle coordinates.
6. **SendGrid (Optional):** Used only if configured by the operator to email 48-hour driver activation links.

We do **not** sell, rent, or monetize personal data or GPS telemetry with third-party advertisers or data brokers.

---

## 6. Data Retention Policy

Based directly on how [APP_NAME] persists records:
- **Latest Device Location (`gps_devices`):** Overwritten on each valid Traccar Client ping (`last_latitude`, `last_longitude`, `last_speed`, `last_accuracy`, `last_heading`, `last_location_update`).
- **Historical Route Breadcrumbs (`gps_events`):** Valid pings linked to a vehicle are persisted in Supabase PostgreSQL (`gps_events`) and are **not** automatically deleted when a shipment transitions to `DELIVERED`. They remain stored for route review until deleted with the vehicle/company or upon user request.
- **Sessions & Tokens:** Refresh tokens expire after **7 days** (or immediately upon logout/account deletion); driver invitation tokens expire after **48 hours**; in-memory route corridor caches expire after **10 minutes** (or on container restart/spin-down).
- **Accounts & Shipment Records:** Retained in Supabase PostgreSQL until deleted via in-app deletion or email request.

---

## 7. Your Rights Under India's DPDP Act, 2023 & Data Deletion

If you are located in India, under the **Digital Personal Data Protection Act, 2023 (DPDP Act)** you have the right to access, correct, withdraw consent for, and request erasure of your personal data:

- **Withdraw Telemetry Consent Immediately:** You can stop all GPS transmission at any time by toggling off tracking in the **Traccar Client** app on your phone, revoking browser location permissions, or unlinking/deleting the device inside the Fleet Manager portal.
- **Self-Service Account Deletion:** Logged-in users can delete their own account directly from Profile settings (`DELETE /api/auth/account`), which revokes refresh tokens, unlinks GPS devices/shipments/events, removes driver profiles/shifts/incidents, and deletes the user record. Platform Admins can also delete user accounts via the Admin Console.
- **Email Deletion Requests (7-Day Fulfillment):** For complete erasure of your account, linked shipments, or historical `gps_events` associated with your trips, email **[PRIVACY_EMAIL]** from your registered address. Verified deletion requests will be fulfilled within **7 calendar days**.

---

## 8. Changes to This Policy

Because [APP_NAME] is an evolving beta project, we may update this Privacy Policy as database fields or sub-processors change. The "Last Updated" date at the top indicates the latest revision.
