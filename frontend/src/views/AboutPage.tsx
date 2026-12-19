'use client';

import { ArrowLeft, ArrowRight, Shield, Truck, Navigation, Package, Layers, Cpu, CheckCircle2, Sparkles } from 'lucide-react';
import { useSafeRouter } from '@/context/RouterContext';
import { Button } from '@/components/ui/button';
import ThemeToggle from '@/components/shared/ThemeToggle';
import FaqSection from '@/components/shared/FaqSection';

const problemCards = [
  {
    title: 'Fragmented Fleet Workflows',
    desc: 'Manufacturers coordinate partner vehicles through scattered calls and manual follow-ups, causing slow vehicle placement, dispatch bottlenecks, and zero shared audit trail between client and transporter.',
  },
  {
    title: 'The "Where Is My Driver?" Phone Tag',
    desc: 'Dispatchers and clients lose hours calling drivers for trip progress, ETAs, and delay updates without a shared live view of active consignments.',
  },
  {
    title: 'Limited Real-Time Visibility',
    desc: 'Without periodic GPS telemetry and route context, fleet managers struggle to monitor active deliveries or respond rapidly to on-road delays and exceptions.',
  },
  {
    title: 'Underutilized Fleet Assets',
    desc: 'Poor visibility into which trucks are available versus in transit leads to unbalanced workloads, missed shipment requests, and wasted weight or volume capacity.',
  },
];

const roleConsoles = [
  {
    badge: 'MANAGER',
    badgeClass: 'bg-blue-900 text-white dark:bg-blue-700',
    title: 'Operations & Dispatch Console',
    icon: Truck,
    points: [
      { label: 'Fleet & Depots', text: 'Register vehicles, depots, weight/volume limits, and driver profiles.' },
      { label: 'Trip Dispatch', text: 'Review B2B shipment requests and assign vehicles with OSRM road guidance.' },
      { label: 'Live Oversight', text: 'Monitor mobile GPS positions, idle trucks, and driver incident reports.' },
    ],
  },
  {
    badge: 'DRIVER',
    badgeClass: 'bg-teal-700 text-white dark:bg-teal-600',
    title: 'Execution & Live Route Console',
    icon: Navigation,
    points: [
      { label: 'Assigned Trips', text: 'Follow clear pickup and drop stops with QR pickup verification and status updates.' },
      { label: 'Route Mapping', text: 'View OSRM road geometry and estimated transit paths directly on screen.' },
      { label: 'Mobile GPS & e-PoD', text: 'Report via Traccar Client smartphone GPS and capture delivery photos and signatures.' },
    ],
  },
  {
    badge: 'CLIENT',
    badgeClass: 'bg-amber-400 text-slate-950 dark:bg-amber-500',
    title: 'B2B Shipment & Tracking Console',
    icon: Package,
    points: [
      { label: 'Vehicle Requests', text: 'Submit cargo weight, dimensions, pickup, and drop coordinates to fleet companies.' },
      { label: 'Live Tracking', text: 'Follow every delivery milestone with timestamped lifecycle status updates.' },
      { label: 'Zero Phone Tag', text: 'Watch active transit progress on the map without manual status calls.' },
    ],
  },
];

const proposedSolutions = [
  {
    num: '01',
    title: 'Structured B2B Request & Audit Portal',
    desc: 'Shippers submit pickup and drop requests to selected fleet companies, recording status transitions across an end-to-end shipment audit trail.',
  },
  {
    num: '02',
    title: 'Zero-Hardware Mobile GPS Streaming',
    desc: 'Connected smartphones send periodic GPS coordinates via Traccar Client HTTP/HTTPS or active trip browser updates, streaming over WebSockets.',
  },
  {
    num: '03',
    title: 'State-Driven Trip & Incident Tracking',
    desc: 'Every consignment moves through strict lifecycle validation paired with OSRM geometry, incident alerts, and digital Proof of Delivery capture.',
  },
  {
    num: '04',
    title: 'Depot & Capacity Utilization View',
    desc: 'Fleet managers inspect available vehicles, FTL weight/volume allocations, and automatic vehicle release upon delivery completion or cancellation.',
  },
];

const futureRoadmap = [
  {
    num: '01',
    title: 'Hardware Telemetry: GPS, OBD-II & Fuel Sensors',
    desc: 'Extend ingestion beyond mobile GPS to dedicated hardware trackers, OBD-II dongles, and engine diagnostics where hardware is installed.',
  },
  {
    num: '02',
    title: 'Automated B2B Billing & Digital Challans',
    desc: 'Pair existing e-PoD capture with automated digital delivery challan PDFs, detention timers, and commercial invoice workflows.',
  },
  {
    num: '03',
    title: 'Automated Freight Bidding & SLA Analytics',
    desc: 'Allow shippers to broadcast open load requests to multiple partner fleet operators with rate comparison and SLA scorecards.',
  },
  {
    num: '04',
    title: 'Dedicated Native App & Chat Assistant',
    desc: 'Expand background offline-first mobile sync and natural-language queries so managers can check ETAs and idle capacity quickly.',
  },
];

const summaryHighlights = [
  {
    num: '01',
    title: 'Unified Full-Stack Architecture',
    desc: 'Built with Java 21 / Spring Boot 3.4.1 and Next.js 16 / React 19 in a modular-monolith architecture backed by PostgreSQL.',
  },
  {
    num: '02',
    title: 'Zero-Hardware B2B Telemetry',
    desc: 'Pairing smartphone GPS (Traccar Client), OSRM road geometry, interactive maps, and STOMP WebSockets removes hardware barriers for testing.',
  },
  {
    num: '03',
    title: 'Multi-Tenant Isolation & Privacy Controls',
    desc: 'Role-based JWT security, company-scoped WebSocket topics, 30-day automatic telemetry purging, and instant Danger Zone deletion keep user data protected.',
  },
  {
    num: '04',
    title: 'Cloud Deployment & Scaling Path',
    desc: 'Containerized with Docker for cloud free-tier evaluation and designed to scale cleanly to dedicated hosting and managed routing endpoints.',
  },
];

export default function AboutPage() {
  const { navigate } = useSafeRouter();

  const go = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    navigate(path);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#020617] text-slate-900 dark:text-slate-100 font-sans overflow-x-clip">
      {/* Top Navbar */}
      <header className="sticky top-0 z-50 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-4 min-w-0">
            <a
              href="/"
              onClick={(e) => go(e, '/')}
              className="flex items-center gap-2 text-base sm:text-lg font-bold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors shrink-0"
            >
              <img src="/logo.png" alt="FleetVane platform logo" className="w-7 h-7 sm:w-8 sm:h-8 object-contain rounded-xl shadow-xs" />
              <span className="font-serif tracking-tight">FleetVane</span>
            </a>
            <span className="hidden sm:inline-block text-slate-300 dark:text-slate-700">/</span>
            <span className="hidden sm:inline-block text-sm font-medium text-slate-500 dark:text-slate-400 truncate">
              About &amp; Architecture
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <ThemeToggle className="text-slate-600 dark:text-slate-300" />
            <a
              href="/"
              onClick={(e) => go(e, '/')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 px-2 sm:px-3 py-1.5 rounded-lg"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Home</span>
            </a>
            <Button
              size="sm"
              onClick={() => navigate('/signup')}
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl px-3 sm:px-4 text-xs sm:text-sm"
            >
              Get Started
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero / Project Overview */}
        <section className="py-16 md:py-24 bg-white dark:bg-[#0F172A] border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-xs font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400">
              <Layers className="w-3.5 h-3.5" />
              Project Overview
            </div>
            <h1 className="text-3xl sm:text-5xl font-serif font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight max-w-4xl">
              Multi-Tenant B2B Fleet Coordination Without Specialized Hardware
            </h1>
            <p className="text-lg sm:text-xl text-slate-600 dark:text-slate-300 leading-relaxed max-w-4xl">
              FleetVane is a multi-tenant B2B fleet management platform connecting manufacturers
              and shippers with fleet operators to streamline shipment vehicle requests, trip dispatch, OSRM road route
              mapping, and delivery tracking via smartphone GPS telemetry in one unified workspace.
            </p>
          </div>
        </section>

        {/* Problem Statement */}
        <section aria-labelledby="problem-heading" className="py-16 md:py-24">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mb-12 space-y-3">
              <h2 id="problem-heading" className="text-2xl sm:text-4xl font-serif font-extrabold text-slate-900 dark:text-white">
                Problem Statement
              </h2>
              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400">
                B2B manufacturers and fleet operators lose time and operational visibility to manual follow-ups, idle
                vehicles, and tracking blind spots across every trip.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {problemCards.map((card) => (
                <article
                  key={card.title}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 border-l-4 border-l-blue-900 dark:border-l-blue-500 bg-white dark:bg-[#0F172A] p-6 sm:p-8 shadow-xs"
                >
                  <h3 className="text-lg font-bold font-serif text-slate-900 dark:text-white mb-2.5">{card.title}</h3>
                  <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">{card.desc}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Role-Based Architecture */}
        <section aria-labelledby="roles-heading" className="py-16 md:py-24 bg-white dark:bg-[#0F172A] border-y border-slate-200 dark:border-slate-800">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mb-12 space-y-3">
              <h2 id="roles-heading" className="text-2xl sm:text-4xl font-serif font-extrabold text-slate-900 dark:text-white">
                Three Role-Based Consoles in One Workspace
              </h2>
              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400">
                Each participant sees purpose-built screens scoped strictly to their authorized company and assignments.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {roleConsoles.map((role) => {
                const Icon = role.icon;
                return (
                  <article
                    key={role.badge}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#020617] p-6 sm:p-7 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-5">
                        <span className={`px-3 py-1 rounded-full text-xs font-bold tracking-wider ${role.badgeClass}`}>
                          {role.badge}
                        </span>
                        <Icon className="w-5 h-5 text-slate-400" />
                      </div>
                      <h3 className="text-xl font-serif font-bold text-slate-900 dark:text-white mb-4">
                        {role.title}
                      </h3>
                      <ul className="space-y-3">
                        {role.points.map((pt) => (
                          <li key={pt.label} className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                            <span className="font-semibold text-slate-900 dark:text-white">{pt.label}:</span> {pt.text}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="mt-8 rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/70 dark:bg-amber-950/20 px-5 py-4 flex items-start gap-3">
              <Shield className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
              <p className="text-sm text-slate-800 dark:text-slate-200">
                <strong>Multi-Tenant Isolation:</strong> Strict backend role verification, per-company resource quotas,
                and company-scoped WebSocket topics separate fleet operators, shippers, vehicles, drivers, and live telemetry feeds.
              </p>
            </div>
          </div>
        </section>

        {/* Proposed Solution (Live Today) */}
        <section aria-labelledby="solution-heading" className="py-16 md:py-24">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mb-12 space-y-3">
              <h2 id="solution-heading" className="text-2xl sm:text-4xl font-serif font-extrabold text-slate-900 dark:text-white">
                How FleetVane Solves It
              </h2>
              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400">
                Replacing scattered phone calls with structured shipment workflows, mobile GPS ingestion, and live capacity tracking.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {proposedSolutions.map((item) => (
                <div
                  key={item.num}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 sm:p-7 space-y-3 shadow-xs"
                >
                  <div className="flex items-center gap-3">
                    <span className="px-2.5 py-1 rounded-md bg-blue-900 text-white text-xs font-bold font-mono">
                      {item.num}
                    </span>
                    <h3 className="text-lg font-serif font-bold text-slate-900 dark:text-white">{item.title}</h3>
                  </div>
                  <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Architecture & Summary */}
        <section aria-labelledby="architecture-heading" className="py-16 md:py-24 bg-white dark:bg-[#0F172A] border-y border-slate-200 dark:border-slate-800">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mb-12 space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                <Cpu className="w-4 h-4" />
                Engineering Overview
              </div>
              <h2 id="architecture-heading" className="text-2xl sm:text-4xl font-serif font-extrabold text-slate-900 dark:text-white">
                Core Technical Stack &amp; Design
              </h2>
            </div>

            <div className="space-y-4">
              {summaryHighlights.map((row) => (
                <div
                  key={row.num}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#020617] p-5 sm:p-6 flex items-start gap-4"
                >
                  <span className="px-2.5 py-1 rounded-md bg-slate-900 dark:bg-blue-700 text-white text-xs font-bold font-mono shrink-0 mt-0.5">
                    {row.num}
                  </span>
                  <div>
                    <h3 className="text-base sm:text-lg font-bold font-serif text-slate-900 dark:text-white mb-1">
                      {row.title}
                    </h3>
                    <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">{row.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Future Scope Roadmap */}
        <section aria-labelledby="roadmap-heading" className="py-16 md:py-24">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mb-12 space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                <Sparkles className="w-4 h-4" />
                Planned Engineering Roadmap
              </div>
              <h2 id="roadmap-heading" className="text-2xl sm:text-4xl font-serif font-extrabold text-slate-900 dark:text-white">
                Future Scope
              </h2>
              <p className="text-base text-slate-600 dark:text-slate-400">
                Planned extensions beyond the current hardware-free beta to expand into full commercial logistics operations.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {futureRoadmap.map((item) => (
                <div
                  key={item.num}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 space-y-2.5"
                >
                  <div className="flex items-center gap-3">
                    <span className="px-2.5 py-1 rounded-md bg-emerald-700 text-white text-xs font-bold font-mono">
                      {item.num}
                    </span>
                    <h3 className="text-lg font-serif font-bold text-slate-900 dark:text-white">{item.title}</h3>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Voice-Search & AI Answer Engine Friendly FAQs */}
        <FaqSection id="about-faq" />

        {/* CTA Banner */}
        <section className="py-20 bg-[#0F172A] text-white">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
            <h2 className="text-3xl sm:text-4xl font-serif font-extrabold tracking-tight">
              Try FleetVane Live
            </h2>
            <p className="text-base text-slate-300 max-w-2xl mx-auto">
              Test shipment workflows, OSRM route corridors, and smartphone Traccar telemetry in minutes.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Button
                size="lg"
                onClick={() => navigate('/signup')}
                className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-8 rounded-xl gap-2"
              >
                Get Started Free
                <ArrowRight className="w-4 h-4" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => navigate('/login')}
                className="border-slate-600 bg-slate-900/50 hover:bg-slate-800 text-white font-semibold px-8 rounded-xl"
              >
                Try Live Demo
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-white dark:bg-[#020617] border-t border-slate-200 dark:border-slate-800 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-blue-600" aria-hidden="true" />
            <span>FleetVane &middot; Hardware-Free B2B Fleet &amp; Telemetry Platform</span>
          </div>
          <div className="flex items-center gap-6">
            <a href="/" onClick={(e) => go(e, '/')} className="hover:text-slate-900 dark:hover:text-white">Home</a>
            <a href="/privacy" onClick={(e) => go(e, '/privacy')} className="hover:text-slate-900 dark:hover:text-white">Privacy Policy</a>
            <a href="/terms" onClick={(e) => go(e, '/terms')} className="hover:text-slate-900 dark:hover:text-white">Terms &amp; Disclaimer</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
