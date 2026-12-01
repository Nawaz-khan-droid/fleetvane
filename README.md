<div align="center">
  <img src="frontend/public/logo.png" alt="FleetVane Logo" width="180" style="background: transparent;"/>
  <h1>FleetVane - Intelligent Fleet Management & Route Optimization</h1>
</div>

FleetVane is a full-stack fleet management platform: managers register vehicles and shipments, clients track deliveries, drivers follow live routes, and the backend assigns stops using a bounded nearest-vehicle/nearest-neighbor heuristic with OSRM road geometry.

| Layer    | Technology |
|----------|------------|
| Backend  | Java 21 • Spring Boot 3.4.1 • Spring Security (JWT) • Flyway (`V1`–`V17`) • H2 (dev/test) / PostgreSQL (prod) • STOMP WebSockets • Traccar GPS • Google Routes API + OSRM |
| Frontend | Next.js 16.4.6 (App Router) • React 19 • TypeScript • Tailwind CSS v4 • Zustand (Global State) • STOMP.js (Real-time tracking) • shadcn/ui • TanStack Query • Leaflet / OSM + Google Maps JS API |

---

## Repository Structure

```
.
├── backend/                     # Spring Boot modular monolith (Maven)
│   └── src/main/java/com/fleetvane/
│       ├── admin/               # Sole Admin directory, live telemetry & company quota APIs
│       ├── auth/                # JWT auth, refresh-token rotation, email activation, users
│       ├── bootstrap/           # SoleAdminBootstrap & DataInitializer (dev/demo seeds)
│       ├── fleet/               # Multi-tenant vehicles & depots (per-company quotas)
│       ├── shipment/            # Shipments + delivery state machine & PoD
│       ├── driver/              # Driver profiles & compliance shifts
│       ├── incident/            # Tenant-scoped incident alerts + live STOMP broadcast
│       ├── routing/             # RouteSolverService + Google Routes/OSRM corridor cache
│       ├── tracking/            # Traccar Client GPS ingestion (/api/gps/ping) & GpsDevices
│       ├── simulation/          # Demo-only movement simulator (strictly isDemo-isolated)
│       └── shared/              # Companies, auditing, RFC 7807 errors, rate limiting, WS auth
├── frontend/                    # Next.js 16.4.6 application
│   └── src/
│       ├── app/                 # App Router routes + API proxy handlers
│       ├── views/               # Admin / Manager / Driver / Client consoles
│       ├── components/          # UI primitives & shared widgets
│       ├── context/             # Auth (single-flight refresh) & notification providers
│       └── lib/                 # Corridor renderer, Maps loader, Directions & Auth helpers
├── .github/workflows/ci.yml     # CI: backend tests + frontend typecheck/build
├── docker-compose.yml           # Local Postgres + Backend compose setup
└── start-backend.ps1            # One-command local launchers (Windows)
```

---

## Quick Start

### Prerequisites
- **JDK 21** and **Maven 3.9+** (or use the bundled `.jdk/` + `backend/maven_extracted/` via the start script)
- **Next.js 16** (React 19 / npm 10+) for the frontend application
- No external database needed for development - the dev profile runs on file-based H2

### 1. Configure environment

Configure the backend and frontend separately. Do not commit `.env` files or
production credentials.

For the frontend, copy `frontend/example.env` to `frontend/.env.local` and fill
in:

```bash
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=...                   # map rendering
NEXT_PUBLIC_SPRING_BOOT_URL=http://localhost:8080     # backend base URL
NEXT_PUBLIC_WS_URL=ws://localhost:8080/ws-fleetvane   # STOMP WebSocket endpoint
NEXT_PUBLIC_OSRM_BASE_URL=https://router.project-osrm.org
```

For the backend, set these environment variables in your shell or IDE launch
configuration. The `dev` profile falls back to file-based H2 when PostgreSQL
variables are not provided:

```bash
JWT_SECRET=<base64-encoded secret, >=32 bytes>        # required
SPRING_DATASOURCE_URL=...                             # optional in dev
SPRING_DATASOURCE_USERNAME=...                        # optional in dev
SPRING_DATASOURCE_PASSWORD=...                        # optional in dev
CORS_ALLOWED_ORIGINS=http://localhost:3000
```

> `JWT_SECRET` is strictly validated at startup (`SecuritySanityConfig`): blank, short (<256-bit), or known-default secrets are rejected.

### 2. Run

```powershell
# Windows - one command each:
.\start-backend.ps1      # Spring Boot on :8080 (dev profile)
.\start-frontend.ps1     # Next.js on :3000
```

Or manually:

```bash
# Backend (PowerShell)
cd backend
mvn spring-boot:run "-Dspring-boot.run.profiles=dev"

# Frontend (PowerShell)
cd ..\frontend
npm ci
npm run dev
```

## Render deployment

Deploy the backend and frontend as separate Render web services. Keep all
credentials in Render environment variables; do not commit them to the
repository.

### Backend service

- Root directory: `backend`
- Runtime: Docker, using [backend/Dockerfile](backend/Dockerfile). Render
  builds the multi-stage Java 21 image and runs its `java -jar` entrypoint.
- Health check path: `/actuator/health`
- Set `SPRING_PROFILES_ACTIVE=prod` (or omit it; production is the default).
- Required variables:
  `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`,
  `SPRING_DATASOURCE_PASSWORD`, `JWT_SECRET`, and `CORS_ALLOWED_ORIGINS`.
- Optional variables:
  `OSRM_BASE_URL`, `GOOGLE_MAPS_API_KEY`, `GOOGLE_ROUTES_CACHE_TTL_MINUTES`,
  `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `SIMULATION_DEMO_COMPANY_ID`,
  `SIMULATION_DEMO_DISTANCE_PER_TICK_KM`, and the `AUTH_RATE_LIMIT_*`
  variables.
- Render supplies `PORT`; the backend listens on `${PORT}`. The Docker image's
  `EXPOSE 8080` is documentation only; the runtime port is controlled by the
  application configuration.

Use a managed PostgreSQL database such as Supabase. Do not use Hibernate
schema update in production; production validates the Flyway-managed schema.

### Frontend service

- Root directory: `frontend`
- Build command: `npm ci && npm run build`
- Environment: Next.js 16 / React 19 standalone runtime.
- Start command: `npm run start` (serves the prepared Next standalone build).
- Set `NEXT_PUBLIC_SPRING_BOOT_URL` to the public backend URL.
- Set `NEXT_PUBLIC_WS_URL` to the backend WebSocket endpoint ending in
  `/ws-fleetvane`.
- Set `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` and/or
  `NEXT_PUBLIC_MAPTILER_API_KEY` only as Render environment variables when
  those providers are enabled. No map credential is stored in source.
- Set `NEXT_PUBLIC_OSRM_BASE_URL` if using a hosted or self-hosted routing
  service; otherwise the public OSRM endpoint is used for demos.

The free Render tier is suitable for staging and demonstrations. It is not a
production SLA: services sleep, cold starts occur, and the public OSRM/tile
fallbacks are rate-limited. Use paid/dedicated hosting and a managed routing
and tile provider for sustained public traffic.

### 3. Log in

`SoleAdminBootstrap` ensures a single platform `ADMIN` exists (from `ADMIN_EMAIL` / `ADMIN_PASSWORD` or default dev credentials), while the `dev` profile seeds demo accounts via `DataInitializer`. Public registration is locked strictly to `CLIENT` (and onboarding allows `MANAGER` or `CLIENT` only — creating additional `ADMIN` accounts via any API is forbidden). DRIVER accounts are invited internally by their Fleet Manager.

---

## Route planning architecture

The active planner is intentionally bounded and synchronous:

1. The configured relational database (H2 in development or PostgreSQL in
   production) stores vehicle, shipment, weight, volume, and coordinate data.
2. `RouteSolverService` assigns each shipment to the nearest vehicle using Haversine distance.
3. Stops assigned to each vehicle are ordered with a nearest-neighbor heuristic.
4. `OsrmRoutingService` resolves ordered waypoints to road geometry and duration, with a Haversine fallback when OSRM is unavailable.
5. The synchronous API rejects problems larger than 50 vehicles or 200 shipments.

### Engineering Design & Architectural Highlights

- **Fast Heuristic Dispatching**: Leverages a nearest-vehicle and nearest-neighbor routing pipeline paired with OSRM road networks for predictable sub-second route calculation.
- **Multi-Tenant Fleet Isolation**: Enforces tenant boundary separation across vehicles, drivers, consignments, and live telemetry feeds.
- **Scalability Safeguards**: Designed for synchronous dispatch workflows of up to 50 fleet vehicles and 200 active consignments per batch, ensuring predictable response times.

---

## Security Measures

- 🔐 **JWT access tokens** (with single-flight automatic refresh on 401/pre-expiry + STOMP WebSocket expiry handling) + **refresh tokens** in HttpOnly/SameSite cookies with token-family rotation & revocation
- 🛡️ **Sole Admin & Multi-Tenant RBAC**: Strict tenant isolation (`companyId`) across MANAGER / DRIVER / CLIENT endpoints; public signup/onboarding/user-creation cannot create `ADMIN` accounts; `/api/admin/**` is restricted solely to `ADMIN`
- 📊 **Configurable Company Quotas**: Per-company limits (default 20 vehicles, 20 drivers, 20 Traccar devices, editable by Admin with active-usage validation) enforced transactionally in backend services
- 🚦 **Rate limiting**: Bucket4j per-IP protection on auth (`/api/auth/*` via `AuthRateLimitFilter`) and driver browser telemetry (`PUT /api/tracking/vehicles/{id}/location` via `TelemetryRateLimitFilter`)
- 🔒 **Security headers**: `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`
- 🌐 **CORS** restricted to configured origins
- 🐛 **RFC 7807 error responses** with correlation IDs; no stack traces leaked

---

## Testing & CI

```bash
# Backend - unit, ArchUnit module-boundary rules, and H2 repository-slice tests
cd backend && mvn test

# Frontend - strict typecheck + production build
cd frontend && npx tsc --noEmit && npm run build
```

GitHub Actions runs both suites on every push/PR to `main` (`.github/workflows/ci.yml`).

---

## Demo Simulation

The vehicle-movement simulator in `simulation/` is strictly isolated to seeded demo accounts (`isDemo = true` on `User`/`Company`): the Simulation UI toggle is hidden from real accounts and `/api/simulation/**` rejects non-demo users with `403`. Live real-world GPS telemetry arrives hardware-free from the **Traccar Client** mobile app via `POST /api/gps/ping` (mapped 1-to-1 per driver via `gps_devices`) and driver browser telemetry (`PUT /api/tracking/vehicles/{id}/location`).

---

## Real-Time Mapping & Telemetry Highlights

- **Dual-Engine Mapping**: Leaflet / OSM and Google Maps JS API both render live vehicles, Traccar mobile devices, and thick navigation-style road corridors (`#1E293B` casing + `#4285F4` highlight + directional chevrons).
- **Server-Side Corridor & Traffic Caching**: `GET /api/routes/corridor` (`RoadRouteService`) calls Google Routes API v2 (`TRAFFIC_ON_POLYLINE`) server-side with a 10-minute coordinate cache and automatic OSRM (`?overview=full&geometries=polyline`) fallback.
- **Real-Time WebSockets**: Vehicle coordinates, standalone Traccar devices, simulation ticks, shipment milestones, and manager incident alerts stream over STOMP (`/ws-fleetvane`).

## Contributors

- [**Nawaz-khan-droid**](https://github.com/Nawaz-khan-droid) —
  nawazkhanofficialac@gmail.com

---

*Developed as a capstone project.*
