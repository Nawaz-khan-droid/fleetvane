import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "next-themes";
import Providers from "./Providers";
import { FLEETVANE_FAQS } from "@/data/faq";
import { HAS_CONFIGURED_SITE_URL, METADATA_BASE, SITE_URL } from "@/lib/siteUrl";

const jsonLdGraph = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      name: "FleetVane",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web, Android (via Traccar Client)",
      url: SITE_URL,
      description:
        "Hardware-free multi-tenant B2B fleet management platform combining smartphone Traccar Client GPS telemetry, OSRM road route simulation, WebSocket updates, and digital Proof of Delivery.",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "INR",
      },
      featureList: [
        "Hardware-free mobile GPS telemetry via Traccar Client",
        "Role-based consoles for Fleet Managers, Drivers, and Clients",
        "OSRM route simulation and Leaflet / Google Maps visualization",
        "Full-truckload capacity validation and Proof of Delivery capture",
        "Automated 30-day telemetry retention and self-service Danger Zone deletion",
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: FLEETVANE_FAQS.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: faq.answer,
        },
      })),
    },
  ],
};

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  ...(METADATA_BASE ? { metadataBase: METADATA_BASE } : {}),
  manifest: '/manifest.json',
  title: {
    default: "FleetVane — Fleet Telemetry & OSRM Route Simulation Platform",
    template: "%s | FleetVane",
  },
  description:
    "Multi-tenant B2B fleet telemetry and OSRM route simulation platform connecting managers, drivers, and shippers via smartphone Traccar Client GPS and digital Proof of Delivery.",
  keywords: [
    "FleetVane",
    "fleet telemetry platform",
    "Traccar Client GPS telemetry",
    "OSRM route simulation",
    "B2B shipment tracking",
    "multi-tenant dispatch platform",
    "digital proof of delivery",
  ],
  alternates: {
    canonical: HAS_CONFIGURED_SITE_URL ? "/" : `${SITE_URL}/`,
  },
  authors: [{ name: "FleetVane Project Contributors" }],
  openGraph: {
    title: "FleetVane — Fleet Telemetry & OSRM Route Simulation Platform",
    description:
      "Streamline B2B dispatch, OSRM route calculation, smartphone Traccar GPS telemetry, and delivery tracking in one multi-tenant workspace.",
    ...(HAS_CONFIGURED_SITE_URL ? { url: SITE_URL } : {}),
    type: "website",
    siteName: "FleetVane",
    images: [
      {
        url: "/logo.png",
        width: 512,
        height: 512,
        alt: "FleetVane Fleet Telemetry Platform Logo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "FleetVane — Fleet Telemetry & OSRM Route Simulation Platform",
    description:
      "Multi-tenant B2B shipment tracking, OSRM road route simulation, and smartphone GPS telemetry without dedicated hardware.",
    images: ["/logo.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: "#047857",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground overflow-x-hidden`}
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdGraph) }}
        />
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
          <Providers>
            {children}
          </Providers>
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
