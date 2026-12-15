# Terms of Use & Platform Disclaimer — FleetVane

**Last Updated:** December 15, 2026  
**Project Status:** Independent Group Software Project (Educational, Portfolio & Beta Testing — Non-Commercial)

---

## IMPORTANT DISCLAIMER — READ BEFORE USING THIS PLATFORM

1. **Independent Group Project:** This application is an independent group software project developed for educational, portfolio, and testing purposes, maintained by **Nawaz Khan** (GitHub: [https://github.com/Nawaz-khan-droid](https://github.com/Nawaz-khan-droid), Contact: **nawazkhanwork@gmail.com**), based in **Maharashtra, India**. It is not operated by a registered company, corporation, or commercial enterprise.
2. **Provided "AS IS" Without Warranties:** This platform is provided strictly on an **"AS IS"** and **"AS AVAILABLE"** basis for software testing, educational, and demonstration purposes. The developer makes no guarantees regarding server uptime, Render free-tier cold-start delays (`25–45s+` after `15` minutes idle), data permanence, or uninterrupted availability.
3. **Non-Realtime / Simulated Telemetry & Routing:** GPS telemetry (received via **Traccar Client** HTTP/HTTPS `/api/gps/ping`), demo vehicle simulations (`is_demo = true`), map visuals, and OSRM / Google Routes calculations are not real-time and are intended strictly for periodic testing and route simulation. Location updates may be delayed, batched, or cached (`10`-minute route cache), and map/routing data may be inaccurate. **Never rely on this platform for live vehicle monitoring, emergency response, safety-critical dispatch, or turn-by-turn navigation.**
4. **Lawful Use & Anti-Tracking Rule:** You agree to connect **Traccar Client** only to test devices or vehicles you own or have explicit legal permission to use. Tracking any person or vehicle without their consent is strictly prohibited and is your sole legal responsibility.
5. **Data Collection & Instant Self-Service Deletion:** By creating an account and ticking the signup consent box, you consent to the collection of your name, email address, optional phone number, and test GPS telemetry data, processed using Supabase (PostgreSQL), Render.com, Google Maps / MapTiler / OSM, and OSRM (`router.project-osrm.org`). Historical `gps_events` telemetry is automatically purged after **30 days**, and you remain in full control of your data: you can permanently delete your account and associated records at any time using the **Delete Account** button in **Settings / Profile (Danger Zone)**, or by emailing **nawazkhanwork@gmail.com**.

---

## PROHIBITED USE & ACCOUNT TERMINATION

1. **Strict Prohibition on Unauthorized Tracking:** This platform is intended solely for lawful software testing, personal device tracking, and authorized fleet simulation. You must never install **Traccar Client** or transmit telemetry from any phone, vehicle, or asset without the explicit legal consent of its owner and operator. Stalking, covert surveillance, or any unlawful monitoring is strictly prohibited.
2. **No System Abuse:** You agree not to flood, scrape, reverse-engineer, or overload the platform's telemetry ingestion endpoints (`/api/gps/ping`), authentication system, quota controls, or third-party integrations (Supabase, Render, Maps APIs, and OSRM).
3. **Right to Suspend & Wipe Data:** The developer reserves the right, at sole discretion and without prior notice, to suspend or permanently terminate any account, block any device identifier, and delete associated telemetry data if misuse, illegal activity, or excessive resource abuse is suspected or reported.
4. **User Responsibility & Indemnification:** You are solely responsible for all data transmitted through your account and devices. You agree to indemnify and hold harmless **Nawaz Khan** and the project contributors from any legal claims, liabilities, or damages resulting from your misuse of the platform or violation of applicable laws.

---

## 1. Eligibility & Demo vs. Live Accounts

- You must be at least **18 years old** to register or use this platform.
- Public signup (`CLIENT`, followed by optional onboarding as a `CLIENT` or `MANAGER`) requires explicitly checking the Terms, Privacy Policy, and Disclaimer consent checkbox, which records a UTC consent timestamp in the database.
- **Live Demo Access:** Pre-loaded Manager, Client, and Driver demo accounts allow visitors/recruiters to explore maps, OSRM corridors, and simulated fleet workflows in one click without registering. Administrator accounts are restricted exclusively to private environment-configured access and are never exposed for public/demo use.

## 2. Limitation of Liability

TO THE MAXIMUM EXTENT PERMITTED UNDER APPLICABLE INDIAN LAW, IN NO EVENT SHALL **NAWAZ KHAN** OR PROJECT CONTRIBUTORS HOLD ANY LIABILITY OR BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES (INCLUDING DELIVERY DELAYS, LOST CARGO, PROPERTY DAMAGE, PERSONAL INJURY, SERVICE DOWNTIME, OR DATA LOSS) ARISING FROM USE OF OR INABILITY TO USE THIS PROJECT.

## 3. Governing Law & Contact

These Terms are governed by the laws of **India** (including the Information Technology Act, 2000 and the Digital Personal Data Protection Act, 2023), subject to the exclusive jurisdiction of courts in **Maharashtra, India**.

- **Developer / Maintainer:** Nawaz Khan  
- **GitHub:** https://github.com/Nawaz-khan-droid  
- **Location:** Maharashtra, India  
- **Email:** nawazkhanwork@gmail.com
