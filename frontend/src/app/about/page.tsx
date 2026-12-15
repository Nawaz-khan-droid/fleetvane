import type { Metadata } from 'next';
import AboutPage from '@/views/AboutPage';

export const metadata: Metadata = {
  title: 'About FleetVane — B2B Fleet Architecture, Workflows & Roadmap',
  description:
    'Learn how FleetVane streamlines B2B fleet management with multi-tenant Manager, Driver, and Client consoles, smartphone GPS telemetry via Traccar Client, and OSRM route calculation.',
  alternates: {
    canonical: '/about',
  },
  openGraph: {
    title: 'About FleetVane — Multi-Tenant B2B Fleet Architecture',
    description:
      'Discover FleetVane workflows, problem statement, hardware-free Traccar GPS streaming, OSRM routing, and future roadmap.',
    type: 'website',
    url: '/about',
    images: ['/hero-fleet.png'],
  },
};

export default function AboutRoutePage() {
  const aboutJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    name: 'About FleetVane',
    description:
      'Overview of FleetVane, an educational multi-tenant B2B fleet coordination platform built with Spring Boot and Next.js using Traccar Client GPS telemetry and OSRM routing.',
    mainEntity: {
      '@type': 'SoftwareApplication',
      name: 'FleetVane',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web, Android (Traccar Client)',
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(aboutJsonLd) }}
      />
      <AboutPage />
    </>
  );
}
