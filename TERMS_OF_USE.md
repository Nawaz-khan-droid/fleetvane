# Terms of Use — [APP_NAME] (FleetVane Beta)

**Last Updated:** December 15, 2026  
**Project Status:** Personal / Hobby Beta Software (Non-Commercial)

---

## 1. Acceptance & Independent Operator Notice

By accessing or using **[APP_NAME]** ("the Software", "the Platform"), you agree to these Terms of Use.

**[APP_NAME]** is an **independent, non-commercial personal/hobby beta project** developed and maintained by **[DEVELOPER_NAME]**, based in **Maharashtra, India** (contact: **[PRIVACY_EMAIL]**). This project is **not** operated by a registered company, corporation, or commercial logistics provider.

You must be at least **18 years old** to register or use this platform. If you do not agree to these Terms, do not use the Software.

---

## 2. Purpose of the Platform (Beta & Simulation Scope)

[APP_NAME] provides role-based tools (`CLIENT`, `DRIVER`, `MANAGER`, and `ADMIN`) for experimenting with and coordinating hardware-free fleet workflows:
- Vehicle, depot, and resource-quota management
- Shipment booking, weight/volume FTL capacity checks, one-time QR pickup verification, and Proof of Delivery (photo + signature)
- Interactive map visualization using Google Maps and Leaflet (OpenStreetMap / MapTiler / CartoDB) with external OSRM / Google Routes driving corridors
- Smartphone GPS ingestion via the **Traccar Client** HTTP/HTTPS protocol (`/api/gps/ping`), alongside isolated demo vehicle simulations (`is_demo = true`)

No paid subscriptions, commercial SLAs, billing, or refund obligations apply during this beta release.

---

## 3. Lawful Use & Anti-Stalking / Telemetry Consent Policy

You agree to use [APP_NAME] strictly for lawful testing, demonstration, or authorized fleet coordination. Specifically, you must **NOT**:

1. **Covert or Unauthorized GPS Tracking:** Install, link, or run **Traccar Client** (or browser GPS forwarding) on any phone or vehicle without the **explicit, prior, informed consent** of the device owner and driver. Using this project to monitor, stalk, or track any individual without consent is strictly prohibited.
2. **Unauthorized Access & Quota/Security Abuse:** Attempt to bypass authentication, role-based tenant isolation, rate limits, or resource quotas, or upload malicious payloads to `/api/gps/ping` or Proof of Delivery endpoints.
3. **Abuse of Third-Party Routing/Tile APIs:** Scrape, automate, or flood third-party map tiles or routing endpoints (`router.project-osrm.org`, Google Maps, MapTiler) through this platform.

Accounts violating these rules may be suspended or permanently deleted without notice.

---

## 4. Beta Infrastructure & Free-Tier Limitations

This project is deployed on free/hobby-tier infrastructure (including Render.com Free Tier containers and Supabase PostgreSQL):
- Idle backend/frontend instances automatically spin down after **15 minutes** of inactivity, causing **25–45+ second cold-start delays** on the first request.
- Routes, traffic overlays, and tiles rely on external third-party APIs (Google Maps, OSRM public server `router.project-osrm.org`, MapTiler/OSM) that may rate-limit, timeout, or return fallback estimates.
- Data in beta environments may be reset, migrated, or purged during software updates. **Do not use [APP_NAME] as your sole backup for legal, tax, or commercial business records.**

---

## 5. "AS IS" Warranty Disclaimer & Navigation / Safety Liability Shield

TO THE MAXIMUM EXTENT PERMITTED UNDER APPLICABLE INDIAN LAW:

1. **Provided "AS IS" and "AS AVAILABLE":** [APP_NAME] IS PROVIDED BY [DEVELOPER_NAME] STRICTLY ON AN **"AS IS"** AND **"AS AVAILABLE"** BASIS, WITHOUT WARRANTIES OF ANY KIND—EXPRESS, IMPLIED, OR STATUTORY—INCLUDING MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, ACCURACY, OR UNINTERRUPTED UPTIME.
2. **Not for Emergency or Safety-Critical Use:** GPS coordinates, speed readings, ETAs, geofences, incident alerts, and OSRM/Google map routes are informational beta outputs only and **may suffer from GPS drift, network packet loss, Render cold-start latency, or stale cache intervals**. **YOU MUST NEVER RELY ON [APP_NAME] FOR EMERGENCY RESPONSE, LIFE-SAFETY DISPATCH, MEDICAL LOGISTICS, HAZARDOUS CARGO MONITORING, OR IN-VEHICLE TURN-BY-TURN NAVIGATION.**
3. **Driver Road Responsibility:** Drivers must always follow real-world traffic laws, road signs, bridge/weight limits, and safe driving practices—never interact with the web interface while driving.
4. **Limitation of Liability:** IN NO EVENT SHALL [DEVELOPER_NAME] BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES (INCLUDING DELIVERY DELAYS, LOST CARGO, PROPERTY DAMAGE, PERSONAL INJURY, SERVICE DOWNTIME, OR DATA LOSS) ARISING FROM YOUR USE OF OR INABILITY TO USE THIS BETA SOFTWARE.

---

## 6. Intellectual Property & User Content

All source code, UI layouts, and documentation authored for [APP_NAME] remain the work of **[DEVELOPER_NAME]** (subject to respective open-source library licenses such as Spring Boot, Next.js, Leaflet, and Traccar protocol compatibility). You retain ownership of shipment details, PoD uploads, and device data you submit, and grant us permission solely to store and render it back to authorized users within your tenant workspace.

---

## 7. Account Termination & Data Deletion

You may stop using [APP_NAME] at any time and delete your account in-app (`DELETE /api/auth/account`) or by emailing **[PRIVACY_EMAIL]** (fulfilled within **7 calendar days**). We reserve the right to modify, suspend, or shut down this personal beta project at any time.

---

## 8. Governing Law

These Terms of Use are governed by the laws of **India** (including the Information Technology Act, 2000 and the Digital Personal Data Protection Act, 2023), subject to the exclusive jurisdiction of the competent courts in **Maharashtra, India**.

---

## 9. Contact

- **Developer:** [DEVELOPER_NAME]  
- **Location:** Maharashtra, India  
- **Email:** [PRIVACY_EMAIL]
