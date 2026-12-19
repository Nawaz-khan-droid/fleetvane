'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from '@/context/RouterContext';
import { theme } from '@/constants/theme';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Shield, ArrowLeft, Calendar, User, Mail } from 'lucide-react';

const fadeIn = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' as const } },
};

const fadeInStagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.06 } },
} as const;

interface TOCEntry {
  id: string;
  label: string;
}

const tocEntries: TOCEntry[] = [
  { id: 'overview', label: '1. Scope & Identity' },
  { id: 'age-requirement', label: '2. Eligibility (18+)' },
  { id: 'data-collected', label: '3. Information We Collect' },
  { id: 'account-data', label: '3.1 Account & Operational Data' },
  { id: 'location-data', label: '3.2 Location & Telemetry Data' },
  { id: 'storage-cookies', label: '3.3 Cookies & Browser Storage' },
  { id: 'purposes', label: '4. How We Use Information' },
  { id: 'sharing', label: '5. Sharing & Service Providers' },
  { id: 'transfers', label: '6. International Transfers' },
  { id: 'security', label: '7. Security & Risk Notice' },
  { id: 'retention', label: '8. Data Retention & Cleanup' },
  { id: 'rights', label: '9. Your Privacy Rights' },
  { id: 'changes', label: '10. Policy Updates' },
  { id: 'contact-information', label: '11. Contact & Grievance' },
];

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24">
      <h2 className={`text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100 mb-3 ${theme.typography.h4}`}>
        {title}
      </h2>
      <div className="text-sm sm:text-[15px] text-slate-600 dark:text-slate-400 leading-relaxed space-y-3 break-words [overflow-wrap:anywhere]">
        {children}
      </div>
    </section>
  );
}

function SubSection({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 mt-6">
      <h3 className={`text-base sm:text-lg font-semibold text-slate-800 dark:text-slate-200 mb-2 ${theme.typography.h5}`}>
        {title}
      </h3>
      <div className="text-sm sm:text-[15px] text-slate-600 dark:text-slate-400 leading-relaxed space-y-2 break-words [overflow-wrap:anywhere]">
        {children}
      </div>
    </section>
  );
}

export default function LegalPrivacyPage() {
  const { navigate } = useRouter();
  const [activeSection, setActiveSection] = useState<string>('overview');

  const handleIntersection = useCallback((entries: IntersectionObserverEntry[]) => {
    for (const entry of entries) {
      if (entry.isIntersecting) setActiveSection(entry.target.id);
    }
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(handleIntersection, {
      rootMargin: '-80px 0px -60% 0px',
      threshold: 0,
    });
    document.querySelectorAll('section[id]').forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [handleIntersection]);

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className={`${theme.layout.pageWrapper} ${theme.darkMode.pageBg} overflow-x-clip`}>
      <header className="border-b bg-white/80 dark:bg-slate-900/80 backdrop-blur-lg sticky top-0 z-40">
        <div className={theme.layout.container}>
          <div className="flex items-center justify-between h-16">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/')}
              className="flex items-center gap-2 text-slate-600 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-emerald-400"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Button>
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
              <span className="font-semibold text-slate-800 dark:text-slate-200 text-sm">
                Privacy Policy
              </span>
            </div>
          </div>
        </div>
      </header>

      <div className="bg-gradient-to-b from-emerald-50/70 to-transparent dark:from-emerald-950/30 dark:to-transparent border-b">
        <div className={theme.layout.container}>
          <motion.div className="py-10 md:py-14" initial="hidden" animate="visible" variants={fadeIn}>
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 text-sm font-medium mb-3">
              <Calendar className="h-4 w-4 shrink-0" />
              <span>Effective Date: December 19, 2026 &middot; Version 2.0</span>
            </div>
            <div className="flex items-start sm:items-center gap-4 mb-2">
              <div className="flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-emerald-100 dark:bg-emerald-900/50 shrink-0">
                <Shield className="h-6 w-6 sm:h-7 sm:w-7 text-emerald-700 dark:text-emerald-400" />
              </div>
              <div className="min-w-0">
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  Privacy Policy
                </h1>
                <p className={`text-slate-500 mt-1 ${theme.typography.caption}`}>
                  How FleetVane collects, uses, protects, and deletes personal and location information.
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      <main className="flex-1">
        <div className={theme.layout.container}>
          <div className="py-8 md:py-12 flex gap-8 lg:gap-12">
            <aside className="hidden lg:block w-64 shrink-0">
              <div className="sticky top-24">
                <Card className="shadow-none border-slate-200 dark:border-slate-700">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                      Table of Contents
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <ScrollArea className="max-h-[calc(100vh-200px)]">
                      <nav aria-label="Privacy Policy Table of Contents">
                        <ul className="space-y-0.5">
                          {tocEntries.map((entry) => (
                            <li key={entry.id}>
                              <button
                                onClick={() => scrollToSection(entry.id)}
                                className={`block w-full text-left px-3 py-1.5 rounded-md text-sm transition-colors ${
                                  entry.id === activeSection
                                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 font-medium'
                                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                                } ${entry.id.startsWith('3.') || ['account-data', 'location-data', 'storage-cookies'].includes(entry.id) ? 'pl-6' : ''}`}
                              >
                                {entry.label}
                              </button>
                            </li>
                          ))}
                        </ul>
                      </nav>
                    </ScrollArea>
                  </CardContent>
                </Card>
              </div>
            </aside>

            <motion.div className="flex-1 min-w-0 max-w-3xl" initial="hidden" animate="visible" variants={fadeInStagger}>
              <Card className="shadow-none border-slate-200 dark:border-slate-700 min-w-0 overflow-hidden">
                <CardContent className="pt-6 space-y-8 min-w-0">
                  <motion.div variants={fadeIn} className="min-w-0">
                    <Section id="overview" title="1. Scope &amp; Platform Identity">
                      <p>
                        This Privacy Policy explains how FleetVane (&ldquo;we,&rdquo; &ldquo;us,&rdquo; or &ldquo;our&rdquo;) handles personal data when you
                        visit our website, create an account, submit shipments, connect a mobile tracking device, or interact with any FleetVane portal.
                        FleetVane is an independent, non-commercial software project operated by its developers (Nawaz Khan and Prem Palkar) for
                        educational, demonstration, and evaluation purposes.
                      </p>
                      <p>
                        We do <strong>not</strong> sell, rent, or trade your personal information or location data to advertisers, data brokers, or
                        third parties. By using FleetVane, you consent to the data practices described in this Privacy Policy and agree to our{' '}
                        <button
                          type="button"
                          onClick={() => navigate('/terms')}
                          className="text-emerald-700 dark:text-emerald-400 font-medium hover:underline"
                        >
                          Terms of Use
                        </button>.
                      </p>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="age-requirement" title="2. Eligibility (18+ Only)">
                      <p>
                        FleetVane is intended strictly for individuals aged <strong>18 years or older</strong>. We do not knowingly collect personal
                        information from minors. If you believe a minor has provided personal data to FleetVane, please contact us immediately at{' '}
                        <a href="mailto:nawazkhanwork@gmail.com" className="text-emerald-700 dark:text-emerald-400 hover:underline break-all">
                          nawazkhanwork@gmail.com
                        </a>{' '}
                        and we will take prompt steps to delete it.
                      </p>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="data-collected" title="3. Information We Collect">
                      <p>
                        We collect only the information you actively provide or authorize a connected device to transmit in order to deliver
                        FleetVane&apos;s core functionality.
                      </p>

                      <SubSection id="account-data" title="3.1 Account, Organization &amp; Shipment Information">
                        <ul className="list-disc list-inside ml-1 space-y-1.5">
                          <li><strong>Account Details:</strong> Full name, email address, optional phone number, account role, securely hashed password, and records of your acceptance of our Terms and Privacy Policy (including timestamp and version).</li>
                          <li><strong>Organization &amp; Driver Details:</strong> Organization name, fleet vehicle details (such as plate number, type, and capacity), and driver license numbers where supplied by a fleet manager.</li>
                          <li><strong>Shipment &amp; Delivery Records:</strong> Pickup and drop-off addresses and coordinates, cargo descriptions, weights, dimensions, incident or delay reports, pickup verification codes, and optional Proof of Delivery photos or recipient signatures.</li>
                        </ul>
                        <p className="text-xs text-slate-500 mt-2">
                          We do not request or collect government identity numbers (such as Aadhaar or PAN), payment card numbers, or bank account details.
                        </p>
                      </SubSection>

                      <SubSection id="location-data" title="3.2 Location &amp; Device Telemetry">
                        <p>
                          When you choose to share browser geolocation during an active trip or link a mobile device using a compatible GPS client
                          (such as Traccar Client), the Platform may receive:
                        </p>
                        <ul className="list-disc list-inside ml-1 space-y-1.5">
                          <li>A user-defined device identifier and label;</li>
                          <li>Geographic coordinates (latitude and longitude);</li>
                          <li>Estimated speed, heading/bearing, approximate horizontal accuracy, and timestamps.</li>
                        </ul>
                        <p>
                          You are solely responsible for ensuring that you own, or have obtained explicit lawful consent from the owner and operator of,
                          any device or vehicle that transmits location information to your account.
                        </p>
                      </SubSection>

                      <SubSection id="storage-cookies" title="3.3 Essential Cookies &amp; Browser Storage">
                        <p>
                          We use essential browser storage and secure, HTTP-only session cookies solely to keep you signed in, remember interface
                          preferences (such as light or dark mode), and protect your account against unauthorized access. We do not use third-party
                          advertising trackers or cross-site behavioral profiling cookies.
                        </p>
                      </SubSection>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="purposes" title="4. How We Use Information &amp; Legal Basis">
                      <p>We process personal data based on your consent and to perform the features you request, including to:</p>
                      <ul className="list-disc list-inside ml-1 space-y-1.5">
                        <li>Create, authenticate, and manage user accounts, invitations, and role-based access;</li>
                        <li>Display shipment requests, vehicle assignments, route paths, and periodic location updates to authorized workspace members;</li>
                        <li>Record Proof of Delivery submissions, incident reports, and service notifications;</li>
                        <li>Maintain security, prevent abuse, enforce rate limits, and uphold compliance with our Terms of Use;</li>
                        <li>Respond to support, privacy, or data-erasure requests.</li>
                      </ul>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="sharing" title="5. Data Sharing &amp; Third-Party Service Providers">
                      <p>
                        We share information only with trusted third-party infrastructure providers strictly as needed to operate FleetVane, and
                        within your authorized workspace (for example, between a shipper and their assigned fleet operator for a given shipment).
                        Categories of external providers include:
                      </p>
                      <ul className="list-disc list-inside ml-1 space-y-1.5">
                        <li><strong>Cloud Database &amp; Hosting Providers:</strong> To store application records securely and serve the web application.</li>
                        <li><strong>Mapping &amp; Routing Providers:</strong> Such as Google Maps Platform, MapTiler/OpenStreetMap, and OSRM, which receive route coordinates as needed to display maps and calculate approximate paths.</li>
                        <li><strong>Email Delivery Providers:</strong> To send optional account activation or invitation messages when enabled.</li>
                      </ul>
                      <p>
                        We may also disclose information if required to do so by law, court order, subpoena, or valid governmental request, or when
                        we believe in good faith that disclosure is necessary to protect our legal rights, investigate fraud or unlawful tracking, or
                        protect the safety of any person.
                      </p>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="transfers" title="6. International Data Transfers">
                      <p>
                        Our cloud hosting, database, mapping, and routing service providers may process or store data on servers located outside
                        your country of residence (including outside India). By using FleetVane, you understand and consent to the transfer and
                        processing of your information in such jurisdictions, subject to the privacy and security practices of those providers.
                      </p>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="security" title="7. Security Safeguards &amp; Disclaimer">
                      <p>
                        We implement reasonable technical and organizational measures designed to protect your data, including encrypted password
                        hashing, authenticated API access, role- and organization-based data isolation, HTTPS transport, and automated abuse controls.
                      </p>
                      <p>
                        However, no method of electronic transmission or storage is 100% secure. You acknowledge and accept that you transmit data to
                        the Platform at your own risk, and we cannot guarantee absolute security against unauthorized access, breaches, or third-party
                        interference.
                      </p>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="retention" title="8. Data Retention &amp; Automatic Cleanup">
                      <ul className="list-disc list-inside ml-1 space-y-1.5">
                        <li><strong>Historical Location Data:</strong> Historical GPS telemetry records are automatically purged after approximately <strong>30 days</strong> to minimize stored location history.</li>
                        <li><strong>Account &amp; Operational Records:</strong> Retained while your account remains active or until you delete your account or request erasure.</li>
                        <li><strong>Authentication Sessions:</strong> Temporary session credentials and invitation links expire automatically after their configured validity period.</li>
                        <li><strong>Evaluation &amp; Demo Data:</strong> Sample data in demonstration accounts may be reset or cleared periodically without notice.</li>
                      </ul>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="rights" title="9. Your Rights (India DPDP Act &amp; Self-Service Controls)">
                      <p>
                        Subject to applicable law—including India&apos;s Digital Personal Data Protection Act, 2023 (DPDP Act)—you have the right to:
                      </p>
                      <ul className="list-disc list-inside ml-1 space-y-1.5">
                        <li>Access a summary of the personal data associated with your account;</li>
                        <li>Request correction or updating of inaccurate or incomplete personal details;</li>
                        <li>Withdraw consent for ongoing location sharing by disconnecting your GPS client or disabling browser location permissions;</li>
                        <li>
                          <strong>Delete Your Account &amp; Data:</strong> Permanently erase your account, linked device identifiers, active sessions,
                          and associated telemetry records at any time from the <strong>Account Deletion</strong> section in your Profile or Settings
                          page, or by emailing us from your registered address (requests are generally processed within <strong>7 calendar days</strong>).
                        </li>
                      </ul>
                      <p className="text-xs text-slate-500 mt-2">
                        Note: Residual copies in provider system logs or backups, if any, are overwritten according to each provider&apos;s standard retention cycle.
                      </p>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="changes" title="10. Changes to This Privacy Policy">
                      <p>
                        We may revise this Privacy Policy periodically to reflect updates to the Platform, our service providers, or applicable legal
                        requirements. Any updates will be posted on this page with a revised Effective Date. Your continued use of FleetVane after an
                        update constitutes your acknowledgment of the revised Privacy Policy.
                      </p>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="contact-information" title="11. Contact &amp; Grievance Redressal">
                      <p>
                        For questions, privacy requests, consent withdrawals, suspected unauthorized tracking reports, or grievance redressal, please
                        contact:
                      </p>
                      <div className="bg-slate-50 dark:bg-slate-800/50 rounded-lg p-4 sm:p-5 mt-2 space-y-1.5 break-words [overflow-wrap:anywhere]">
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <p className="font-medium text-slate-800 dark:text-slate-200">FleetVane Privacy Contact</p>
                        </div>
                        <p className="text-sm text-slate-600 dark:text-slate-400 sm:ml-6">
                          Independent Developers: Nawaz Khan &amp; Prem Palkar
                        </p>
                        <p className="text-sm text-slate-600 dark:text-slate-400 sm:ml-6">
                          Jurisdiction: Maharashtra, India
                        </p>
                        <div className="flex items-center gap-2 text-sm sm:ml-6 pt-1 min-w-0">
                          <Mail className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <a href="mailto:nawazkhanwork@gmail.com" className="text-emerald-700 dark:text-emerald-400 hover:underline break-all">
                            nawazkhanwork@gmail.com
                          </a>
                        </div>
                      </div>
                    </Section>
                  </motion.div>

                  <div className="pt-6 border-t">
                    <Button variant="outline" onClick={() => navigate('/')} className="flex items-center gap-2">
                      <ArrowLeft className="h-4 w-4" />
                      Back to Home
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
      </main>

      <footer className="mt-auto border-t bg-slate-900 text-slate-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row justify-between items-center gap-4 text-center sm:text-left">
          <p className="text-sm text-slate-500">FleetVane &middot; Independent Software Project</p>
          <p className="text-xs text-slate-500 break-all">nawazkhanwork@gmail.com</p>
        </div>
      </footer>
    </div>
  );
}
