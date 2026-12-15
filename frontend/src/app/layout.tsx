import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "next-themes";
import Providers from "./Providers";
import { FLEETVANE_FAQS } from "@/data/faq";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.RENDER_EXTERNAL_URL ||
  "https://fleetvane-frontend-ms6s.onrender.com";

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
        "Hardware-free multi-tenant B2B fleet management platform combining smartphone Traccar Client GPS telemetry, OSRM road corridor routing, WebSocket updates, and digital Proof of Delivery.",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "INR",
      },
      featureList: [
        "Hardware-free mobile GPS telemetry via Traccar Client",
        "Role-based consoles for Fleet Managers, Drivers, Clients, and Admin",
        "OSRM route calculation and Leaflet / Google Maps corridor visualization",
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
  metadataBase: new URL(SITE_URL),
  manifest: '/manifest.json',
  title: {
    default: "FleetVane — Hardware-Free B2B Fleet & GPS Telemetry Platform",
    template: "%s | FleetVane",
  },
  description:
    "Hardware-free multi-tenant B2B fleet management and logistics testing platform with Traccar Client mobile GPS telemetry, OSRM road routing, WebSocket live updates, and digital Proof of Delivery.",
  keywords: [
    "FleetVane",
    "hardware-free fleet management",
    "Traccar Client GPS telemetry",
    "B2B shipment tracking",
    "OSRM route optimization",
    "multi-tenant dispatch platform",
    "digital proof of delivery",
  ],
  alternates: {
    canonical: "/",
  },
  authors: [{ name: "FleetVane Project Contributors" }],
  openGraph: {
    title: "FleetVane — Hardware-Free B2B Fleet & GPS Telemetry Platform",
    description:
      "Replace manual dispatch calls with smartphone Traccar GPS telemetry, OSRM road geometry, role-based portals, and timestamped shipment lifecycles.",
    url: SITE_URL,
    type: "website",
    siteName: "FleetVane",
    images: [
      {
        url: "/logo.png",
        width: 512,
        height: 512,
        alt: "FleetVane Platform Logo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "FleetVane — Hardware-Free B2B Fleet & GPS Telemetry Platform",
    description:
      "Multi-tenant B2B shipment tracking, OSRM road routing, and smartphone GPS telemetry without dedicated tracker hardware.",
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
            <Toaster />
          </Providers>
        </ThemeProvider>
      </body>
    </html>
  );
}
