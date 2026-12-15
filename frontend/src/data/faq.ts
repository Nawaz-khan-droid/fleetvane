export interface FaqItem {
  question: string;
  answer: string;
}

export const FLEETVANE_FAQS: FaqItem[] = [
  {
    question: 'What is FleetVane?',
    answer:
      'FleetVane is a hardware-free, multi-tenant B2B fleet management and route intelligence platform that connects shippers, fleet managers, and drivers in one workspace for shipment dispatch, OSRM road routing, and live smartphone GPS tracking.',
  },
  {
    question: 'How does FleetVane track vehicles without GPS hardware?',
    answer:
      'Drivers install the Traccar Client app on an Android or iOS smartphone and send periodic GPS coordinates over HTTPS (/api/gps/ping), eliminating OBD-II dongles and dedicated tracking hardware. Updates stream to managers and active shipment views via WebSockets.',
  },
  {
    question: 'What roles are available in FleetVane?',
    answer:
      'FleetVane supports three operational roles: Managers (manage vehicles, depots, capacity, drivers, and dispatches), Drivers (view assigned trips, follow road routes, submit incident reports, and capture Proof of Delivery), and Clients (create cargo requests and track live deliveries).',
  },
  {
    question: 'How does FleetVane calculate driving routes and ETAs?',
    answer:
      'FleetVane uses Open Source Routing Machine (OSRM) road geometry to compute multi-waypoint driving paths and distance estimates, with optional backend Google Routes traffic overlays when enabled.',
  },
  {
    question: 'Is FleetVane free to test and how do I try a live demo?',
    answer:
      'Yes. FleetVane is a non-commercial educational and testing project. You can explore pre-loaded Manager, Client, and Driver workflows in one click using Try Live Demo or create a free test account after accepting the platform terms and disclaimer.',
  },
  {
    question: 'How does FleetVane protect location privacy and delete user data?',
    answer:
      'Traccar Client may only be connected to authorized devices with explicit driver consent. Historical GPS route breadcrumbs are automatically purged after 30 days, and users can permanently delete their account, linked device identifiers, saved routes, and telemetry logs immediately via Danger Zone in Settings or Profile.',
  },
];
