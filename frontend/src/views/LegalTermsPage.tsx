'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from '@/context/RouterContext';
import { theme } from '@/constants/theme';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { FileText, ArrowLeft, Calendar, Mail } from 'lucide-react';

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
  { id: 'disclaimer', label: 'Important Disclaimer' },
  { id: 'prohibited-use', label: 'Prohibited Use & Termination' },
  { id: 'scope', label: '1. Purpose, Demo & Eligibility' },
  { id: 'free-tier', label: '2. Free-Tier & 30-Day Retention' },
  { id: 'liability', label: '3. Limitation of Liability' },
  { id: 'governing-law', label: '4. Governing Law' },
  { id: 'contact', label: '5. Contact' },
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

export default function LegalTermsPage() {
  const { navigate } = useRouter();
  const [activeSection, setActiveSection] = useState<string>('disclaimer');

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
              <FileText className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
              <span className="font-semibold text-slate-800 dark:text-slate-200 text-sm">Terms of Use</span>
            </div>
          </div>
        </div>
      </header>

      <div className="bg-gradient-to-b from-amber-50/70 to-transparent dark:from-amber-950/20 dark:to-transparent border-b">
        <div className={theme.layout.container}>
          <motion.div className="py-10 md:py-14" initial="hidden" animate="visible" variants={fadeIn}>
            <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 text-sm font-medium mb-3">
              <Calendar className="h-4 w-4" />
              <span>Last Updated: December 15, 2026 &middot; Non-Commercial Beta</span>
            </div>
            <div className="flex items-center gap-4 mb-4">
              <div className="flex items-center justify-center w-14 h-14 rounded-xl bg-amber-100 dark:bg-amber-900/40">
                <FileText className="h-7 w-7 text-amber-700 dark:text-amber-400" />
              </div>
              <div>
                <h1 className={`${theme.typography.h2} ${theme.darkMode.headingText}`}>Terms of Use &amp; Platform Disclaimer</h1>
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
                                }`}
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
                    <Section id="disclaimer" title="IMPORTANT DISCLAIMER — READ BEFORE USING THIS PLATFORM">
                      <div className="rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/70 dark:bg-amber-950/20 p-5 space-y-3 text-sm text-slate-700 dark:text-slate-300">
                        <p>
                          <strong>1. Independent Group Project:</strong> This application is an independent group software project developed
                          for educational, portfolio, and testing purposes by <strong>Nawaz Khan</strong> (GitHub:{' '}
                          <a href="https://github.com/Nawaz-khan-droid" target="_blank" rel="noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline">
                            https://github.com/Nawaz-khan-droid
                          </a>
                          ) &amp; <strong>Prem Palkar</strong> (GitHub:{' '}
                          <a href="https://github.com/premmmmmmmmmm" target="_blank" rel="noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline">
                            https://github.com/premmmmmmmmmm
                          </a>
                          ) (Contact: <strong>nawazkhanwork@gmail.com</strong>). It is not operated by a registered company or commercial enterprise.
                        </p>
                        <p>
                          <strong>2. Provided &quot;AS IS&quot; Without Warranties:</strong> This platform is provided strictly on an &quot;AS IS&quot; and
                          &quot;AS AVAILABLE&quot; basis for software testing, educational, and demonstration purposes. The developer makes no guarantees
                          regarding server uptime, cold-start delays, data permanence, or uninterrupted availability.
                        </p>
                        <p>
                          <strong>3. Non-Realtime / Simulated Telemetry &amp; Routing:</strong> GPS telemetry (received via Traccar Client), map visuals,
                          and OSRM / Google route calculations are not real-time and are intended strictly for periodic testing and route simulation.
                          Location updates may be delayed, batched, or cached, and map/routing data may be inaccurate. <strong>Never rely on this
                          platform for live vehicle monitoring, emergency response, safety-critical dispatch, or turn-by-turn navigation.</strong>
                        </p>
                        <p>
                          <strong>4. Lawful Use &amp; Anti-Tracking Rule:</strong> You agree to connect Traccar Client only to test devices or vehicles
                          you own or have explicit legal permission to use. Tracking any person or vehicle without their consent is strictly prohibited
                          and is your sole legal responsibility.
                        </p>
                        <p>
                          <strong>5. Data Collection &amp; Instant Self-Service Deletion:</strong> By creating an account, you consent to the collection
                          of your name, email address, optional phone number, and test GPS telemetry data, which are processed using Supabase, Render,
                          our Maps provider, and OSRM. Users can permanently erase their account and all associated telemetry records immediately via the{' '}
                          <strong>Danger Zone in Settings / Profile</strong> (<code>DELETE /api/auth/account</code>), or by emailing{' '}
                          <strong>nawazkhanwork@gmail.com</strong>.
                        </p>
                      </div>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="prohibited-use" title="PROHIBITED USE & ACCOUNT TERMINATION">
                      <ol className="list-decimal list-inside space-y-2.5 text-sm">
                        <li>
                          <strong>Strict Prohibition on Unauthorized Tracking:</strong> This platform is intended solely for lawful software
                          testing, personal device tracking, and authorized fleet simulation. You must never install Traccar Client or transmit
                          telemetry from any phone, vehicle, or asset without the explicit legal consent of its owner and operator. Stalking, covert
                          surveillance, or any unlawful monitoring is strictly prohibited.
                        </li>
                        <li>
                          <strong>No System Abuse:</strong> You agree not to flood, scrape, reverse-engineer, or overload the platform&apos;s telemetry
                          ingestion endpoints (<code>/api/gps/ping</code>), authentication system, or third-party integrations (Supabase, Render, Maps API, and OSRM).
                        </li>
                        <li>
                          <strong>Right to Suspend &amp; Wipe Data:</strong> The developer reserves the right, at sole discretion and without prior
                          notice, to suspend or permanently terminate any account, block any device identifier, and delete associated telemetry data if
                          misuse, illegal activity, or excessive resource abuse is suspected or reported.
                        </li>
                        <li>
                          <strong>User Responsibility &amp; Indemnification:</strong> You are solely responsible for all data transmitted through your
                          account and devices. You agree to indemnify and hold harmless the <strong>Developer</strong> and contributors from any legal claims, liabilities,
                          or damages resulting from your misuse of the platform or violation of applicable laws.
                        </li>
                      </ol>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="scope" title="1. Purpose, Live Demo & Eligibility">
                      <p>
                        You must be at least <strong>18 years old</strong> to create an account. Demo accounts allow visitors and
                        recruiters to explore FleetVane workflows cleanly in one click, while real public signups require explicit acceptance of these Terms
                        and Disclaimer (logged with a UTC consent timestamp). Administrator credentials are private to deployment configuration and never
                        exposed for public demo use.
                      </p>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="free-tier" title="2. Free-Tier Infrastructure & 30-Day Telemetry Cleanup">
                      <p>
                        Hosted on free/hobby infrastructure (Render Free Tier + Supabase PostgreSQL), inactive instances spin down after
                        15 minutes (25–45s+ cold starts). Historical <code>gps_events</code> test telemetry is automatically purged after{' '}
                        <strong>30 days</strong> to keep free-tier storage bounded. Do not use this beta as a commercial system of record.
                      </p>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="liability" title="3. Limitation of Liability">
                      <p className="font-medium text-slate-800 dark:text-slate-200">
                        TO THE MAXIMUM EXTENT PERMITTED UNDER INDIAN LAW, DEVELOPER AND CONTRIBUTORS HOLD NO LIABILITY FOR ANY DIRECT,
                        INDIRECT, INCIDENTAL, SPECIAL, OR CONSEQUENTIAL DAMAGES ARISING FROM USE OR DOWNTIME OF THIS PROJECT.
                      </p>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="governing-law" title="4. Governing Law">
                      <p>
                        Governed by the laws of <strong>India</strong> (IT Act, 2000 &amp; DPDP Act, 2023), subject to the exclusive jurisdiction of
                        courts in <strong>Maharashtra, India</strong>.
                      </p>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="contact" title="5. Contact">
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
