# Privacy Policy — FleetVane

**Last Updated:** December 15, 2026  
**Project Status:** Independent Group Software Project (Educational, Portfolio & Beta Testing — Non-Commercial)

---

## 1. Independent Developer & Group Project Identity

**FleetVane** ("the Platform", "the Project") is an independent group software project developed for educational, portfolio, and testing purposes, maintained by **Nawaz Khan** (GitHub: [https://github.com/Nawaz-khan-droid](https://github.com/Nawaz-khan-droid)), based in **Maharashtra, India**. It is not operated by a registered corporation, registered company, or commercial enterprise.

Under India's **Digital Personal Data Protection Act, 2023 (DPDP Act)**, this project provides a transparent contact point for any data access, consent withdrawal, or erasure request:

- **Project Maintainer / Contact:** Nawaz Khan  
- **GitHub:** https://github.com/Nawaz-khan-droid  
- **Location:** Maharashtra, India  
- **Dedicated Project Email:** nawazkhanwork@gmail.com

---

## 2. Age Requirement (18+)

This platform is intended strictly for individuals aged **18 years or older**. We do not knowingly collect personal data from minors under 18. If you believe a minor has submitted data to FleetVane, email **nawazkhanwork@gmail.com** for immediate deletion.

---

## 3. Data We Actually Collect & Store

Based directly on our Spring Boot entities, API endpoints, and Flyway PostgreSQL migrations, FleetVane stores **only** the following data:

### 3.1 Account, Profile & Consent Audit Data (`users`, `driver_profiles`, `companies`)
- **Account Identity & Credentials:** Full name, email address, optional phone number, account role (`CLIENT`, `DRIVER`, `MANAGER`, or `ADMIN`), account status (`ACTIVE` / `PENDING_ACTIVATION`), demo flag (`is_demo`), and a `BCrypt`-hashed password (`password_hash`). Plaintext passwords are never stored.
- **Consent Log:** Boolean flag (`terms_accepted`), UTC timestamp (`terms_accepted_at`), and policy version (`terms_version`) recorded when a user ticks the agreement checkbox at signup.
- **Organization & Driver Metadata:** Company/organization name, configurable resource quotas (`max_vehicles`, `max_drivers`, `max_devices`), driver license number, and assigned vehicle ID.

*(FleetVane does **not** collect Aadhaar, PAN, passport/ID scans, bank account numbers, payment card details, or GST billing records.)*

### 3.2 Fleet, Shipment & Proof of Delivery Data (`vehicles`, `depots`, `shipments`, `incident_reports`)
- **Fleet & Depot Records:** License plate number, vehicle type, model, fuel label, weight/volume capacity (`capacity`, `max_volume_m3`), operational status, depot addresses, and coordinates.
- **Consignment / Shipment Records:** Pickup and delivery addresses and coordinates, parcel weight and dimensions, category, description, one-time QR pickup token (`qr_token`), lifecycle timestamps, and driver incident/delay descriptions (`incident_reports`).
- **Proof of Delivery (PoD):** Optional delivery confirmation photo (`pod_photo_base64`) and signature (`pod_signature_base64`) stored as Base64 text in PostgreSQL upon manual delivery completion.

### 3.3 Real-Time & Historical GPS Telemetry (`gps_devices`, `gps_events`)
Telemetry is ingested from **Traccar Client** (`GET`/`POST /api/gps/ping` OsmAnd HTTP/HTTPS or JSON) or optional driver browser geolocation (`PUT /api/tracking/vehicles/{id}/location`):
- **Unique Traccar Device Identifier** (`gps_device_identifier`) and operator-assigned label (`device_name`)
- **Coordinates:** Latitude and longitude (invalid `[0,0]` coordinates or noisy fixes with horizontal accuracy `> 100.0` meters are discarded)
- **Motion Metrics:** Speed and bearing/heading (derived from consecutive points if omitted)
- **Signal Accuracy & Timestamps:** Horizontal GPS accuracy in meters (`last_accuracy` on `gps_devices`) and server UTC timestamps (`last_location_update` on `gps_devices`, `recorded_at` on `gps_events`)

*(Note: FleetVane's ingestion controller and schema do **not** extract or store altitude or mobile battery level.)*

### 3.4 Authentication Tokens & Browser Storage
- **Access Token (JWT):** Short-lived stateless JWT (`15 minutes`) held in browser `localStorage` (`fleetvane_token`) for authenticated API/WebSocket calls and cleared immediately upon logout or account deletion.
- **Refresh Token (`refresh_tokens`):** Opaque token stored SHA-256 hashed in PostgreSQL and sent in an `HttpOnly`, `SameSite=Lax` cookie (`refresh_token`, `7-day` lifetime).
- **Driver Invitation Tokens (`invitation_tokens`):** Stored SHA-256 hashed with a `48-hour` expiration window.

---

## 4. Security Practices & Tenant Isolation

- **Password Hashing:** All user passwords are salted and hashed with `BCryptPasswordEncoder` before storage.
- **Backend Authorization & Tenant Isolation:** Data access is restricted through Spring Security stateless JWT authentication, role-based `@PreAuthorize` checks, HTTP rate limiting (`AuthRateLimitFilter` and `TelemetryRateLimitFilter`), and strict `companyId`, `clientId`, and `driverId` filtering in backend services. PostgreSQL is accessed exclusively via the authenticated Spring Boot backend rather than public client-side Supabase keys (PostgreSQL RLS policies are not configured in Flyway migrations).
- **Secret Management:** API keys, database credentials, JWT secrets, and sole administrator credentials are injected solely via environment variables and excluded from source control (`.gitignore`).

---

## 5. Third-Party Sub-Processors

1. **Supabase (PostgreSQL Database):** Stores user accounts, fleet/shipment records, PoD text payloads, linked Traccar device identifiers, and historical GPS coordinates.
2. **Render.com (Cloud Hosting):** Hosts the Spring Boot Docker container and Next.js server, retaining transient HTTP access and application logs.
3. **Google Maps Platform:** Renders interactive browser maps and, when backend traffic corridors are requested, receives origin/destination coordinates via Google Routes API (cached in memory for up to `10` minutes).
4. **MapTiler & OpenStreetMap / CartoDB:** Serves Leaflet map tiles in the browser.
5. **OSRM (`router.project-osrm.org`):** Public external HTTP API used for driving route geometry and distance computation.
6. **SendGrid (Optional):** Sends 48-hour driver activation emails only if configured by the operator.

We do **not** sell, rent, or share personal data or telemetry with advertisers or data brokers.

---

## 6. Data Retention & Automatic 30-Day Cleanup

- **Automatic 30-Day Telemetry & Token Cleanup (`TelemetryRetentionCleanupJob`):** A scheduled backend cleanup job periodically purges `gps_events` telemetry rows older than **30 days** (`GPS_EVENTS_RETENTION_DAYS`, keeping database storage bounded under Supabase's 500 MB free tier and ensuring stale test coordinates do not linger long-term) as well as expired `refresh_tokens` and `invitation_tokens`.
- **Latest Device Location (`gps_devices`):** Overwritten on each valid Traccar Client ping.
- **In-Memory Route Caches:** Expire after **10 minutes** (or sooner on container spin-down).

---

## 7. Instant Self-Service Account & Telemetry Deletion ("Danger Zone")

Users remain in full control of their data:
- **Stop Tracking Immediately:** Toggle off reporting in the Traccar Client app, revoke browser geolocation permissions, or unlink/delete the device in the Fleet Manager dashboard.
- **Danger Zone Instant Self-Service Deletion:** Users can permanently erase their account and all associated telemetry records immediately via the **Danger Zone** in **Profile / Settings** (`DELETE /api/auth/account`). Clicking Delete Account performs an immediate cascade cleanup across PostgreSQL—deleting the user record, linked Traccar device IDs (`gps_devices`), GPS telemetry logs (`gps_events`), saved shipment routes (`shipments`), driver profiles/shifts/incidents, tokens, and orphaned non-demo manager companies—and clears the user's JWT and refresh cookie immediately.
- **Email Deletion Requests (7-Day SLA):** You may also email **nawazkhanwork@gmail.com** from your registered email address for verification and manual deletion within **7 calendar days**.
- **Misuse Enforcement:** If suspicious tracking abuse or unauthorized monitoring is reported to **nawazkhanwork@gmail.com**, the maintainer will suspend the offending account and wipe its associated telemetry data immediately.

---

## 8. Contact

- **Developer / Maintainer:** Nawaz Khan  
- **GitHub:** https://github.com/Nawaz-khan-droid  
- **Location:** Maharashtra, India  
- **Email:** nawazkhanwork@gmail.com
