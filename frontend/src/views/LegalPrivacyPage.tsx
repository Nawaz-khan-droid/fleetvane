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
  visible: { transition: { staggerChildren: 0.08 } },
} as const;

interface TOCEntry {
  id: string;
  label: string;
}

const tocEntries: TOCEntry[] = [
  { id: 'introduction', label: '1. Independent Project Identity' },
  { id: 'age-requirement', label: '2. Age Requirement (18+)' },
  { id: 'data-collected', label: '3. Data Actually Collected' },
  { id: 'personal-information', label: '3.1 Account & Consent Data' },
  { id: 'location-data', label: '3.2 Traccar GPS Telemetry' },
  { id: 'tokens', label: '3.3 Auth Tokens & Storage' },
  { id: 'security', label: '4. Security & Anti-Stalking' },
  { id: 'subprocessors', label: '5. Third-Party Sub-Processors' },
  { id: 'data-retention', label: '6. 30-Day Auto-Cleanup' },
  { id: 'dpdp-rights', label: '7. Danger Zone & DPDP Rights' },
  { id: 'contact-information', label: '8. Contact' },
];

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24">
      <h2 className={`text-xl font-bold text-slate-900 dark:text-slate-100 mb-3 ${theme.typography.h4}`}>
        {title}
      </h2>
      <div className="text-slate-600 dark:text-slate-400 leading-relaxed space-y-3">{children}</div>
    </section>
  );
}

function SubSection({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 mt-6">
      <h3 className={`text-lg font-semibold text-slate-800 dark:text-slate-200 mb-2 ${theme.typography.h5}`}>
        {title}
      </h3>
      <div className="text-slate-600 dark:text-slate-400 leading-relaxed space-y-2">{children}</div>
    </section>
  );
}

export default function LegalPrivacyPage() {
  const { navigate } = useRouter();
  const [activeSection, setActiveSection] = useState<string>('introduction');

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
    <div className={`${theme.layout.pageWrapper} ${theme.darkMode.pageBg}`}>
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
              <Calendar className="h-4 w-4" />
              <span>Last Updated: December 15, 2026 &middot; Non-Commercial Beta</span>
            </div>
            <div className="flex items-center gap-4 mb-4">
              <div className="flex items-center justify-center w-14 h-14 rounded-xl bg-emerald-100 dark:bg-emerald-900/50">
                <Shield className="h-7 w-7 text-emerald-700 dark:text-emerald-400" />
              </div>
              <div>
                <h1 className={`${theme.typography.h2} ${theme.darkMode.headingText}`}>Privacy Policy</h1>
                <p className={`text-slate-500 mt-1 ${theme.typography.caption}`}>
                  FleetVane — Independent Group Software Project (Educational &amp; Testing Beta)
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
                      <nav>
                        <ul className="space-y-0.5">
                          {tocEntries.map((entry) => (
                            <li key={entry.id}>
                              <button
                                onClick={() => scrollToSection(entry.id)}
                                className={`block w-full text-left px-3 py-1.5 rounded-md text-sm transition-colors ${
                                  entry.id === activeSection
                                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 font-medium'
                                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                                } ${entry.id.startsWith('3.') ? 'pl-6' : ''}`}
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
              <Card className="shadow-none border-slate-200 dark:border-slate-700">
                <CardContent className="pt-6 space-y-8">
                  <motion.div variants={fadeIn}>
                    <Section id="introduction" title="1. Independent Project Identity">
                      <p>
                        This application is an independent group software project developed for educational, portfolio, and testing
                        purposes by its developers. It is not operated by a registered company or commercial enterprise.
                      </p>
                      <div className="bg-slate-50 dark:bg-slate-800/50 rounded-lg p-4 mt-2 space-y-1.5">
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <p className="font-medium text-slate-800 dark:text-slate-200">Project Developers (DPDP Contact)</p>
                        </div>
                        <p className="text-sm text-slate-600 dark:text-slate-400 ml-6">
                          Nawaz Khan &middot;{' '}
                          <a href="https://github.com/Nawaz-khan-droid" target="_blank" rel="noreferrer" className="text-emerald-700 dark:text-emerald-400 hover:underline">
                            github.com/Nawaz-khan-droid
                          </a>
                        </p>
                        <p className="text-sm text-slate-600 dark:text-slate-400 ml-6">
                          Prem Palkar &middot;{' '}
                          <a href="https://github.com/premmmmmmmmmm" target="_blank" rel="noreferrer" className="text-emerald-700 dark:text-emerald-400 hover:underline">
                            github.com/premmmmmmmmmm
                          </a>
                        </p>
                        <p className="text-sm text-slate-600 dark:text-slate-400 ml-6">Jurisdiction: Maharashtra, India</p>
                        <p className="text-sm text-emerald-700 dark:text-emerald-400 ml-6 font-medium">nawazkhanwork@gmail.com</p>
                      </div>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="age-requirement" title="2. Age Requirement (18+)">
                      <p>
                        This platform is intended strictly for individuals aged <strong>18 years or older</strong>. We do not
                        knowingly collect data from minors under 18. If a minor has submitted personal data, email{' '}
                        <span className="font-medium text-emerald-700 dark:text-emerald-400">nawazkhanwork@gmail.com</span> for prompt deletion.
                      </p>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="data-collected" title="3. Data Actually Collected & Stored">
                      <SubSection id="personal-information" title="3.1 Account, Consent & Fleet Data">
                        <ul className="list-disc list-inside ml-4 space-y-1.5">
                          <li><strong>Account Data (<code>users</code>):</strong> Full name, email address, optional phone number, role (<code>CLIENT</code>, <code>DRIVER</code>, <code>MANAGER</code>, <code>ADMIN</code>), status, demo flag, <code>BCrypt</code>-hashed password, and logged signup consent (<code>terms_accepted</code>, <code>terms_accepted_at</code>, <code>terms_version</code>).</li>
                          <li><strong>Organization &amp; Driver Data (<code>companies</code>, <code>driver_profiles</code>):</strong> Organization name, resource quotas, and driver license numbers / assigned vehicle IDs.</li>
                          <li><strong>Fleet, Shipment &amp; PoD Data (<code>vehicles</code>, <code>depots</code>, <code>shipments</code>, <code>incident_reports</code>):</strong> Plate numbers, capacities, pickup/dropoff coordinates, package weight/dimensions, one-time QR pickup tokens, delay descriptions, and Proof of Delivery package photos &amp; signatures stored as Base64 text.</li>
                        </ul>
                        <p className="text-xs text-slate-500 mt-2">
                          We do not collect Aadhaar, PAN, bank account, card, or GST billing details.
                        </p>
                      </SubSection>

                      <SubSection id="location-data" title="3.2 Real-Time & Historical Traccar GPS Telemetry">
                        <p>
                          Collected via the <strong>Traccar Client</strong> mobile app (<code>/api/gps/ping</code> HTTP/HTTPS) or optional browser geolocation during active trips (<code>gps_devices</code> &amp; <code>gps_events</code>):
                        </p>
                        <ul className="list-disc list-inside ml-4 space-y-1.5">
                          <li>Unique Traccar device identifier (<code>gps_device_identifier</code>) &amp; device label</li>
                          <li>Latitude and longitude (noisy fixes with accuracy &gt; 100.0 m or invalid <code>[0,0]</code> are rejected)</li>
                          <li>Speed, bearing/heading, horizontal accuracy (meters), and server UTC timestamps</li>
                        </ul>
                        <p className="text-xs text-slate-500 mt-2">
                          Altitude and mobile battery level are not extracted or stored in the current schema.
                        </p>
                      </SubSection>

                      <SubSection id="tokens" title="3.3 Authentication Tokens & Browser Storage">
                        <ul className="list-disc list-inside ml-4 space-y-1.5">
                          <li>Short-lived 15-minute JWT access tokens held in <code>localStorage</code> (<code>fleetvane_token</code>) and cleared immediately upon logout or account deletion.</li>
                          <li>7-day refresh tokens stored SHA-256 hashed in PostgreSQL and sent as an <code>HttpOnly</code>, <code>SameSite=Lax</code> cookie.</li>
                          <li>48-hour SHA-256 hashed driver invitation tokens.</li>
                        </ul>
                      </SubSection>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="security" title="4. Security Practices & Anti-Stalking Rule">
                      <ul className="list-disc list-inside ml-4 space-y-1.5">
                        <li><strong>Password &amp; Access Security:</strong> Passwords are hashed using <code>BCrypt</code>. Database access runs strictly through authenticated Spring Boot APIs with JWT role/tenant checks and endpoint rate limiting (client-side Supabase PostgREST keys are not used).</li>
                        <li><strong>Anti-Stalking Rule:</strong> Users and administrators are strictly prohibited from installing or connecting Traccar Client on any phone or vehicle without explicit informed consent of the owner/driver. Reported abuse results in immediate suspension and telemetry deletion.</li>
                      </ul>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="subprocessors" title="5. Third-Party Sub-Processors">
                      <ul className="list-disc list-inside ml-4 space-y-1.5">
                        <li><strong>Supabase (PostgreSQL):</strong> Primary database storage for accounts, shipments, PoD, and GPS history.</li>
                        <li><strong>Render.com:</strong> Container hosting for the Java backend &amp; Next.js frontend and transient console logs.</li>
                        <li><strong>Google Maps Platform:</strong> Interactive maps and route/traffic calculation (when enabled).</li>
                        <li><strong>MapTiler / OpenStreetMap &amp; CartoDB:</strong> Leaflet map tile delivery.</li>
                        <li><strong>OSRM (<code>router.project-osrm.org</code>):</strong> External HTTP route geometry and distance computation.</li>
                        <li><strong>SendGrid (Optional):</strong> Email delivery for driver activation links if configured.</li>
                      </ul>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="data-retention" title="6. 30-Day Automatic Telemetry Cleanup & Retention">
                      <ul className="list-disc list-inside ml-4 space-y-1.5">
                        <li><strong>Automatic 30-Day Purge:</strong> A scheduled backend cleanup job automatically deletes historical <code>gps_events</code> telemetry older than <strong>30 days</strong> (as well as expired tokens) to keep Supabase storage compact and prevent stale location retention.</li>
                        <li><strong>Latest Position (<code>gps_devices</code>):</strong> Overwritten on every valid ping.</li>
                        <li><strong>Tokens &amp; Caches:</strong> Refresh tokens expire in 7 days; invite tokens in 48 hours; in-memory route corridor cache in 10 minutes.</li>
                      </ul>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="dpdp-rights" title="7. Danger Zone Deletion & India DPDP Act Rights">
                      <p>
                        Under India&apos;s Digital Personal Data Protection Act, 2023 (DPDP Act), you remain in full control of your data:
                      </p>
                      <ul className="list-disc list-inside ml-4 space-y-1.5">
                        <li><strong>Danger Zone Instant Erasure:</strong> Users can permanently erase their account and all associated telemetry records immediately via the <strong>Danger Zone in Profile / Settings</strong> (<code>DELETE /api/auth/account</code>), which cascade-deletes linked Traccar device IDs, saved routes, GPS logs, and session tokens.</li>
                        <li><strong>Email Deletion (7-Day SLA):</strong> You can also email <strong>nawazkhanwork@gmail.com</strong> from your registered email address for complete deletion within <strong>7 calendar days</strong>.</li>
                      </ul>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="contact-information" title="8. Contact">
                      <div className="bg-slate-50 dark:bg-slate-800/50 rounded-lg p-5 space-y-2">
                        <p className="font-medium text-slate-800 dark:text-slate-200">Project Developers</p>
                        <p className="text-xs text-slate-500">Nawaz Khan: https://github.com/Nawaz-khan-droid</p>
                        <p className="text-xs text-slate-500">Prem Palkar: https://github.com/premmmmmmmmmm</p>
                        <div className="flex items-center gap-2 text-sm">
                          <Mail className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <a href="mailto:nawazkhanwork@gmail.com" className="text-emerald-700 dark:text-emerald-400 hover:underline">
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
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-sm text-slate-500">FleetVane &middot; Independent Group Project</p>
          <p className="text-xs text-slate-600">nawazkhanwork@gmail.com</p>
        </div>
      </footer>
    </div>
  );
}
