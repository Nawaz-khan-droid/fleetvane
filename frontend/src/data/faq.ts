export interface FaqItem {
  question: string;
  answer: string;
}

export const FLEETVANE_FAQS: FaqItem[] = [
  {
    question: 'What is FleetVane?',
    answer:
      'FleetVane is a multi-tenant B2B fleet management and OSRM route intelligence platform that connects shippers, fleet managers, and drivers in one workspace for trip dispatch, route simulation, and live smartphone GPS tracking.',
  },
  {
    question: 'How does FleetVane track vehicles without GPS hardware?',
    answer:
      'Drivers install the Traccar Client app on an Android or iOS smartphone to send periodic GPS coordinates over HTTPS (/api/gps/ping), removing the need for OBD-II dongles or dedicated tracking hardware while streaming updates via WebSockets.',
  },
  {
    question: 'What roles are available in FleetVane?',
    answer:
      'FleetVane provides dedicated consoles for Fleet Managers (vehicles, depots, FTL capacity, drivers, and dispatch), Drivers (assigned trips, road routes, incidents, and Proof of Delivery capture), and Clients (cargo booking and live tracking).',
  },
  {
    question: 'How does FleetVane calculate driving routes and ETAs?',
    answer:
      'FleetVane uses Open Source Routing Machine (OSRM) road geometry to compute multi-waypoint driving paths and distance estimates, alongside optional Google Maps corridor overlays.',
  },
  {
    question: 'How does FleetVane protect location privacy and allow data deletion?',
    answer:
      'Traccar Client may only run on authorized devices with explicit consent. Historical GPS route breadcrumbs are automatically purged after 30 days, and users can permanently delete their account, linked devices, and telemetry records immediately via Danger Zone in Settings or Profile.',
  },
];
