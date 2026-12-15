import type { Metadata } from 'next';
import AboutPage from '@/views/AboutPage';
import { HAS_CONFIGURED_SITE_URL, SITE_URL } from '@/lib/siteUrl';

export const metadata: Metadata = {
  title: 'About FleetVane — Fleet Telemetry & OSRM Architecture',
  description:
    'Learn how FleetVane streamlines B2B fleet management with multi-tenant Manager, Driver, and Client consoles, smartphone GPS telemetry via Traccar Client, and OSRM route simulation.',
  alternates: {
    canonical: HAS_CONFIGURED_SITE_URL ? '/about' : `${SITE_URL}/about`,
  },
  openGraph: {
    title: 'About FleetVane — Multi-Tenant B2B Fleet Architecture',
    description:
      'Discover FleetVane workflows, problem statement, hardware-free Traccar GPS streaming, OSRM routing, and future roadmap.',
    type: 'website',
    url: HAS_CONFIGURED_SITE_URL ? '/about' : `${SITE_URL}/about`,
    images: ['/hero-fleet.png'],
  },
};

export default function AboutRoutePage() {
  const aboutJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    name: 'About FleetVane',
    url: `${SITE_URL}/about`,
    description:
      'Overview of FleetVane, a multi-tenant B2B fleet coordination platform built with Spring Boot and Next.js using Traccar Client GPS telemetry and OSRM routing.',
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
