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
  { id: 'acceptance', label: '1. Independent Beta Operator' },
  { id: 'scope', label: '2. Purpose & Beta Scope' },
  { id: 'anti-stalking', label: '3. Lawful Use & Anti-Stalking' },
  { id: 'free-tier', label: '4. Free-Tier Infrastructure Limits' },
  { id: 'as-is-disclaimer', label: '5. "AS IS" & Navigation Disclaimer' },
  { id: 'termination', label: '6. Account Deletion & Governing Law' },
  { id: 'contact', label: '7. Contact' },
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
  const [activeSection, setActiveSection] = useState<string>('acceptance');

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

      <div className="bg-gradient-to-b from-emerald-50/70 to-transparent dark:from-emerald-950/30 dark:to-transparent border-b">
        <div className={theme.layout.container}>
          <motion.div className="py-10 md:py-14" initial="hidden" animate="visible" variants={fadeIn}>
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 text-sm font-medium mb-3">
              <Calendar className="h-4 w-4" />
              <span>Last Updated: December 15, 2026 &middot; Non-Commercial Beta</span>
            </div>
            <div className="flex items-center gap-4 mb-4">
              <div className="flex items-center justify-center w-14 h-14 rounded-xl bg-emerald-100 dark:bg-emerald-900/50">
                <FileText className="h-7 w-7 text-emerald-700 dark:text-emerald-400" />
              </div>
              <div>
                <h1 className={`${theme.typography.h2} ${theme.darkMode.headingText}`}>Terms of Use</h1>
                <p className={`text-slate-500 mt-1 ${theme.typography.caption}`}>
                  [APP_NAME] — Independent Developer Beta Project (Maharashtra, India)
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
                    <Section id="acceptance" title="1. Independent Beta Operator Notice">
                      <p>
                        By accessing or using <strong>[APP_NAME]</strong>, you agree to these Terms of Use.{' '}
                        <strong>[APP_NAME]</strong> is a non-commercial, personal/hobby beta project operated by{' '}
                        <strong>[DEVELOPER_NAME]</strong>, an individual developer based in <strong>Maharashtra, India</strong> (contact:{' '}
                        <strong>[PRIVACY_EMAIL]</strong>). It is not offered by any registered company or commercial logistics provider.
                        You must be at least <strong>18 years old</strong> to use this platform.
                      </p>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="scope" title="2. Purpose & Beta Scope">
                      <p>
                        [APP_NAME] provides experimental multi-tenant fleet workflows (`CLIENT`, `DRIVER`, `MANAGER`, `ADMIN`) including
                        shipment booking, FTL capacity checks, QR pickup checks, Proof of Delivery, Google Maps / Leaflet routing corridors,
                        demo vehicle simulation, and Traccar Client HTTP/HTTPS GPS ingestion (`/api/gps/ping`). No paid plans or SLAs apply.
                      </p>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="anti-stalking" title="3. Lawful Use & Anti-Stalking Policy">
                      <ul className="list-disc list-inside ml-4 space-y-1.5">
                        <li>
                          <strong>Explicit Consent Mandatory:</strong> You are strictly prohibited from installing, linking, or running
                          Traccar Client on any smartphone or vehicle without the explicit, informed consent of the device owner and driver.
                          Covert tracking or stalking is prohibited.
                        </li>
                        <li>Do not attempt to bypass tenant isolation, rate limits, quotas, or abuse third-party map/OSRM APIs.</li>
                      </ul>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="free-tier" title="4. Free-Tier Infrastructure Limitations">
                      <p>
                        Hosted on free/hobby infrastructure (Render Free Tier + Supabase PostgreSQL), inactive instances spin down after
                        15 minutes (25–45s+ cold starts) and rely on external routing/map providers (`router.project-osrm.org`, Google Maps,
                        MapTiler/OSM) that may rate-limit or lag. Do not rely on this beta as your sole system of record.
                      </p>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="as-is-disclaimer" title='5. "AS IS" Warranty & Navigation / Emergency Disclaimer'>
                      <p className="font-medium text-slate-800 dark:text-slate-200">
                        [APP_NAME] IS PROVIDED BY [DEVELOPER_NAME] STRICTLY &quot;AS IS&quot; AND &quot;AS AVAILABLE&quot; WITHOUT ANY
                        WARRANTIES OR UPTIME GUARANTEES.
                      </p>
                      <p>
                        GPS coordinates, OSRM routes, map visuals, and ETAs may experience inaccuracies, cold-start latency, or packet loss.{' '}
                        <strong>
                          Never rely on [APP_NAME] for emergency response, life-safety dispatch, medical transport, or turn-by-turn vehicle
                          navigation.
                        </strong>{' '}
                        Drivers must always obey real-world road signs and traffic laws. [DEVELOPER_NAME] is not liable for any direct,
                        indirect, incidental, or consequential damages arising from use of this beta software.
                      </p>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="termination" title="6. Account Deletion & Governing Law">
                      <p>
                        You can delete your account anytime in Profile settings (`DELETE /api/auth/account`) or by emailing{' '}
                        <strong>[PRIVACY_EMAIL]</strong> (fulfilled within 7 calendar days). Governed by the laws of <strong>India</strong>{' '}
                        (IT Act, 2000 &amp; DPDP Act, 2023), subject to courts in <strong>Maharashtra, India</strong>.
                      </p>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="contact" title="7. Contact">
                      <div className="bg-slate-50 dark:bg-slate-800/50 rounded-lg p-5 space-y-2">
                        <p className="font-medium text-slate-800 dark:text-slate-200">[DEVELOPER_NAME] — Maharashtra, India</p>
                        <div className="flex items-center gap-2 text-sm">
                          <Mail className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <a href="mailto:[PRIVACY_EMAIL]" className="text-emerald-700 dark:text-emerald-400 hover:underline">
                            [PRIVACY_EMAIL]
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
          <p className="text-sm text-slate-500">[APP_NAME] &middot; Independent Project by [DEVELOPER_NAME]</p>
          <p className="text-xs text-slate-600">Maharashtra, India &middot; [PRIVACY_EMAIL]</p>
        </div>
      </footer>
    </div>
  );
}
