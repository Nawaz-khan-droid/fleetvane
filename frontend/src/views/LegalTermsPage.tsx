'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from '@/context/RouterContext';
import { theme } from '@/constants/theme';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { FileText, ArrowLeft, Calendar, Mail, AlertTriangle } from 'lucide-react';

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
  { id: 'acceptance', label: '1. Acceptance of Terms' },
  { id: 'platform-nature', label: '2. Nature of the Platform' },
  { id: 'eligibility', label: '3. Eligibility & Accounts' },
  { id: 'acceptable-use', label: '4. Lawful Use & Anti-Tracking' },
  { id: 'user-content', label: '5. User Data & Responsibility' },
  { id: 'third-party', label: '6. Third-Party Services' },
  { id: 'ip', label: '7. Intellectual Property' },
  { id: 'suspension', label: '8. Suspension & Termination' },
  { id: 'warranties', label: '9. Disclaimer of Warranties' },
  { id: 'liability', label: '10. Limitation of Liability' },
  { id: 'indemnification', label: '11. Indemnification' },
  { id: 'compliance', label: '12. Compliance with Laws' },
  { id: 'governing-law', label: '13. Governing Law & Disputes' },
  { id: 'changes', label: '14. Changes & General Terms' },
  { id: 'contact', label: '15. Contact Information' },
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
              <Calendar className="h-4 w-4 shrink-0" />
              <span>Effective Date: December 19, 2026 &middot; Version 2.0</span>
            </div>
            <div className="flex items-start sm:items-center gap-4 mb-2">
              <div className="flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-amber-100 dark:bg-amber-900/40 shrink-0">
                <FileText className="h-6 w-6 sm:h-7 sm:w-7 text-amber-700 dark:text-amber-400" />
              </div>
              <div className="min-w-0">
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  Terms of Use &amp; Platform Disclaimer
                </h1>
                <p className={`text-slate-500 mt-1 ${theme.typography.caption}`}>
                  Governing access to and use of the FleetVane web application and related services.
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
                      <nav aria-label="Terms of Use Table of Contents">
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
              <Card className="shadow-none border-slate-200 dark:border-slate-700 min-w-0 overflow-hidden">
                <CardContent className="pt-6 space-y-8 min-w-0">
                  <motion.div variants={fadeIn} className="min-w-0">
                    {/* Prominent Key Notice */}
                    <div className="rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/80 dark:bg-amber-950/25 p-4 sm:p-5 mb-8 text-sm text-slate-800 dark:text-slate-200 break-words [overflow-wrap:anywhere]">
                      <div className="flex items-start gap-3">
                        <AlertTriangle className="h-5 w-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                        <div className="space-y-2">
                          <p className="font-semibold text-amber-900 dark:text-amber-200">
                            Important Notice — Please Read Carefully
                          </p>
                          <p className="leading-relaxed">
                            FleetVane is an independent software project provided strictly on an &ldquo;AS IS&rdquo; and &ldquo;AS AVAILABLE&rdquo; basis for
                            informational, educational, demonstration, and evaluation purposes. It is <strong>not</strong> intended for emergency response,
                            safety-critical dispatch, regulatory record-keeping, or live turn-by-turn vehicle navigation. By accessing or using FleetVane,
                            you agree to assume all risks associated with your use of the platform.
                          </p>
                        </div>
                      </div>
                    </div>

                    <Section id="acceptance" title="1. Acceptance of Terms">
                      <p>
                        These Terms of Use (&ldquo;Terms&rdquo;) form a legally binding agreement between you (&ldquo;User,&rdquo; &ldquo;you,&rdquo; or &ldquo;your&rdquo;) and
                        the independent developers and operators of FleetVane (&ldquo;FleetVane,&rdquo; &ldquo;we,&rdquo; &ldquo;us,&rdquo; or &ldquo;our&rdquo;). By visiting,
                        registering for, accessing, or using the FleetVane website, portals, mobile tracking integrations, or related features (collectively,
                        the &ldquo;Platform&rdquo;), you acknowledge that you have read, understood, and agree to be bound by these Terms and our{' '}
                        <button
                          type="button"
                          onClick={() => navigate('/privacy')}
                          className="text-emerald-700 dark:text-emerald-400 font-medium hover:underline"
                        >
                          Privacy Policy
                        </button>.
                      </p>
                      <p>
                        If you do not agree to every provision of these Terms, you must immediately cease accessing and using the Platform.
                        If you access the Platform on behalf of an organization or business, you represent and warrant that you have full legal authority
                        to bind that organization to these Terms.
                      </p>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="platform-nature" title="2. Nature of the Platform &amp; Service Limitations">
                      <p>
                        FleetVane is an independent, non-commercial software project created by Nawaz Khan and Prem Palkar. It is not operated by a
                        registered corporation, licensed logistics carrier, emergency service, or certified telecommunications provider.
                      </p>
                      <ul className="list-disc list-inside space-y-2 ml-1">
                        <li>
                          <strong>No Service-Level Guarantees:</strong> We make no commitments regarding continuous uptime, response times, latency,
                          data permanence, or uninterrupted availability. Features may experience delays, interruptions, resets, or modifications
                          without prior notice.
                        </li>
                        <li>
                          <strong>Approximate Location &amp; Routing Data:</strong> Location coordinates, map layers, route paths, distance calculations,
                          and estimated arrival times may be delayed, incomplete, simulated, or inaccurate. Never rely on the Platform for safety-critical
                          decisions, emergency dispatch, legal proof of custody, or active road navigation.
                        </li>
                        <li>
                          <strong>Demonstration Environments:</strong> Optional demonstration accounts contain illustrative sample data and simulated
                          movements strictly for product evaluation. Demonstration data should not be treated as real-world operational information.
                        </li>
                      </ul>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="eligibility" title="3. Eligibility, Accounts &amp; Security">
                      <ul className="list-disc list-inside space-y-2 ml-1">
                        <li>
                          <strong>Minimum Age:</strong> You must be at least <strong>18 years of age</strong> and legally capable of entering into a
                          binding agreement under applicable law to create an account or submit data to the Platform.
                        </li>
                        <li>
                          <strong>Accurate Information:</strong> You agree to provide accurate, current, and complete information during registration
                          and to keep your account information up to date.
                        </li>
                        <li>
                          <strong>Credential Confidentiality:</strong> You are solely responsible for safeguarding your login credentials, invitation
                          links, and connected device identifiers, and for all activity conducted under your account. Notify us immediately at{' '}
                          <a href="mailto:nawazkhanwork@gmail.com" className="text-emerald-700 dark:text-emerald-400 hover:underline break-all">
                            nawazkhanwork@gmail.com
                          </a>{' '}
                          if you suspect unauthorized access or misuse.
                        </li>
                      </ul>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="acceptable-use" title="4. Acceptable Use, Anti-Tracking &amp; Prohibited Conduct">
                      <p>You agree to use the Platform strictly for lawful, authorized purposes. Without limitation, you must <strong>not</strong>:</p>
                      <ol className="list-decimal list-inside space-y-2 ml-1">
                        <li>
                          <strong>Unauthorized Tracking or Surveillance:</strong> Connect, install, configure, or transmit location telemetry from any
                          phone, vehicle, asset, or individual without the explicit, documented legal consent of its owner and operator. Stalking,
                          covert monitoring, harassment, or any unlawful surveillance is strictly prohibited.
                        </li>
                        <li>
                          <strong>Violation of Laws or Rights:</strong> Use the Platform in any manner that violates local, national, or international
                          laws, regulations, privacy mandates, employment laws, transportation rules, or third-party rights.
                        </li>
                        <li>
                          <strong>Security &amp; Infrastructure Abuse:</strong> Attempt to probe, scan, disrupt, overload, scrape, reverse-engineer,
                          circumvent access controls, introduce malware, or interfere with the Platform or any third-party service provider supporting it.
                        </li>
                        <li>
                          <strong>Misrepresentation &amp; Fraud:</strong> Impersonate any person or entity, submit fraudulent shipment or incident records,
                          or use the Platform to conduct unauthorized commercial brokerage or deceptive activities.
                        </li>
                        <li>
                          <strong>Unsafe Reliance:</strong> Use the Platform while operating a moving vehicle or rely on Platform outputs in violation
                          of road-safety laws.
                        </li>
                      </ol>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="user-content" title="5. User-Submitted Data &amp; Sole Responsibility">
                      <p>
                        You retain ownership of the lawful data, shipment records, location coordinates, photos, signatures, and notes you submit to the
                        Platform (&ldquo;User Data&rdquo;). By submitting User Data, you grant us a limited, non-exclusive, royalty-free right to host,
                        process, display, and transmit such data solely as necessary to operate and secure the Platform.
                      </p>
                      <p>
                        You represent and warrant that you have obtained all required notices, consents, permissions, and legal bases (including from
                        drivers, employees, contractors, and shipment recipients) prior to uploading or transmitting any personal or location data.
                        We do not verify the accuracy or legality of User Data and assume no liability for any claims arising from data you provide.
                      </p>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="third-party" title="6. Third-Party Services &amp; External Links">
                      <p>
                        The Platform integrates with or links to independent third-party services—including cloud hosting, mapping providers, routing
                        engines, optional mobile telemetry clients, and email delivery services. Your use of any third-party app, map, direction handoff,
                        or external link is governed solely by that provider&apos;s own terms and privacy policies. We do not control, endorse, or assume
                        responsibility for the availability, accuracy, security, legality, or practices of any third-party service.
                      </p>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="ip" title="7. Intellectual Property">
                      <p>
                        All software, interface designs, text, graphics, logos, branding, and other materials comprising the Platform (excluding User Data
                        and third-party trademarks or open-source components) are the intellectual property of the FleetVane developers and are protected
                        by applicable intellectual property laws. You are granted a limited, revocable, non-transferable, non-exclusive license to access
                        and use the Platform solely in accordance with these Terms.
                      </p>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="suspension" title="8. Suspension, Termination &amp; Data Removal">
                      <p>
                        We reserve the right, in our sole discretion and with or without prior notice, to suspend, restrict, or permanently terminate
                        your account, revoke access, disconnect device identifiers, and delete associated data if we reasonably believe you have
                        violated these Terms, engaged in unlawful or abusive behavior, created security or legal risk, or if the Platform is discontinued
                        or modified.
                      </p>
                      <p>
                        You may terminate your account at any time using the self-service account deletion option available within your Profile or
                        Settings page, or by submitting a request to{' '}
                        <a href="mailto:nawazkhanwork@gmail.com" className="text-emerald-700 dark:text-emerald-400 hover:underline break-all">
                          nawazkhanwork@gmail.com
                        </a>.
                        Upon termination, provisions regarding Warranties, Limitation of Liability, Indemnification, Compliance, Intellectual Property,
                        and Governing Law shall survive.
                      </p>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="warranties" title="9. Disclaimer of Warranties">
                      <p className="uppercase font-medium text-slate-800 dark:text-slate-200 text-xs sm:text-sm leading-relaxed">
                        TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW, THE PLATFORM AND ALL CONTENT, MAPS, ROUTES, TELEMETRY, ESTIMATES, AND
                        FEATURES ARE PROVIDED &ldquo;AS IS,&rdquo; &ldquo;WITH ALL FAULTS,&rdquo; AND &ldquo;AS AVAILABLE,&rdquo; WITHOUT WARRANTY OF ANY
                        KIND, WHETHER EXPRESS, IMPLIED, STATUTORY, OR OTHERWISE. WE EXPRESSLY DISCLAIM ALL IMPLIED WARRANTIES OF MERCHANTABILITY,
                        FITNESS FOR A PARTICULAR PURPOSE, TITLE, ACCURACY, RELIABILITY, QUIET ENJOYMENT, AND NON-INFRINGEMENT, AS WELL AS ANY
                        WARRANTY THAT THE PLATFORM WILL BE UNINTERRUPTED, ERROR-FREE, SECURE, OR FREE OF HARMFUL COMPONENTS.
                      </p>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="liability" title="10. Limitation of Liability">
                      <p className="uppercase font-medium text-slate-800 dark:text-slate-200 text-xs sm:text-sm leading-relaxed">
                        TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW, IN NO EVENT SHALL FLEETVANE, ITS DEVELOPERS, CONTRIBUTORS, OR OPERATORS BE
                        LIABLE TO YOU OR ANY THIRD PARTY FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, EXEMPLARY, OR PUNITIVE DAMAGES
                        OF ANY KIND—INCLUDING BUT NOT LIMITED TO LOSS OF PROFITS, REVENUE, BUSINESS, GOODWILL, CARGO, PROPERTY, DATA, OR PERSONAL
                        INJURY—ARISING OUT OF OR RELATING TO: (A) YOUR ACCESS TO, USE OF, OR INABILITY TO USE THE PLATFORM; (B) ANY INACCURACY,
                        DELAY, OR INTERRUPTION IN LOCATION, ROUTING, OR DELIVERY DATA; (C) ANY UNAUTHORIZED ACCESS TO OR ALTERATION OF YOUR DATA;
                        (D) ANY CONDUCT, CONTENT, OR TRACKING ACTIVITY OF ANY USER OR THIRD PARTY; OR (E) ANY VIOLATION OF APPLICABLE LAWS BY YOU.
                      </p>
                      <p>
                        This limitation applies regardless of the legal theory asserted (contract, tort, negligence, strict liability, or otherwise),
                        even if we have been advised of the possibility of such damages. Where applicable law does not allow the complete exclusion of
                        certain liabilities, our aggregate liability shall be limited to the maximum extent permitted by law—and in all cases shall not
                        exceed the amount actually paid by you to us for access to the Platform during the twelve (12) months preceding the claim
                        (which, for free access, is zero).
                      </p>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="indemnification" title="11. Indemnification &amp; Hold Harmless">
                      <p>
                        You agree to defend, indemnify, and hold harmless FleetVane, its independent developers (Nawaz Khan and Prem Palkar),
                        contributors, and affiliates from and against any and all third-party claims, demands, lawsuits, regulatory investigations,
                        penalties, fines, judgments, settlements, losses, liabilities, damages, costs, and expenses (including reasonable legal and
                        attorneys&apos; fees) arising out of or relating to:
                      </p>
                      <ul className="list-disc list-inside space-y-2 ml-1">
                        <li>Your access to, use, or misuse of the Platform;</li>
                        <li>Your breach of any provision of these Terms or our Privacy Policy;</li>
                        <li>
                          Any violation by you (or anyone acting under your account) of any applicable law, regulation, privacy statute, employment
                          rule, or third-party right—including any allegation of unauthorized GPS tracking, surveillance, or lack of consent;
                        </li>
                        <li>Any User Data you submit, store, display, or transmit through the Platform; or</li>
                        <li>Any dispute between you and any driver, employee, client, recipient, carrier, or other third party.</li>
                      </ul>
                      <p>
                        We reserve the right to assume the exclusive defense and control of any matter otherwise subject to indemnification by you,
                        in which case you agree to cooperate fully with our defense at your own expense.
                      </p>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="compliance" title="12. Compliance with Laws &amp; Assumption of Risk">
                      <p>
                        You are solely responsible for determining whether your use of the Platform complies with all laws applicable to you in your
                        jurisdiction, including data protection, electronic privacy, telecommunications, workplace monitoring, road safety, and
                        commercial transport regulations. Nothing on the Platform constitutes legal, regulatory, safety, or compliance advice.
                        You voluntarily assume all risks arising from your reliance on the Platform or your integration of any device or external
                        service with it.
                      </p>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="governing-law" title="13. Governing Law &amp; Dispute Resolution">
                      <p>
                        These Terms and any dispute arising out of or relating to the Platform shall be governed by and construed in accordance with
                        the laws of <strong>India</strong>, including the Information Technology Act, 2000 and the Digital Personal Data Protection
                        Act, 2023 (as amended from time to time), without regard to conflict-of-law principles.
                      </p>
                      <p>
                        Before initiating formal proceedings, you agree to contact us in writing at{' '}
                        <a href="mailto:nawazkhanwork@gmail.com" className="text-emerald-700 dark:text-emerald-400 hover:underline break-all">
                          nawazkhanwork@gmail.com
                        </a>{' '}
                        to attempt good-faith informal resolution for at least 30 days. Subject to the foregoing, any unresolved disputes shall be
                        subject to the exclusive jurisdiction of the competent courts located in <strong>Maharashtra, India</strong>.
                      </p>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="changes" title="14. Modifications, Force Majeure &amp; General Provisions">
                      <ul className="list-disc list-inside space-y-2 ml-1">
                        <li>
                          <strong>Modifications to Terms:</strong> We may update these Terms at any time by posting the revised version with an updated
                          Effective Date. Your continued use of the Platform after changes take effect constitutes acceptance of the revised Terms.
                        </li>
                        <li>
                          <strong>Force Majeure:</strong> We shall not be liable for any delay or failure to perform resulting from causes beyond our
                          reasonable control, including internet outages, third-party provider failures, natural disasters, governmental actions, or
                          cyberattacks.
                        </li>
                        <li>
                          <strong>Severability &amp; Waiver:</strong> If any provision of these Terms is held invalid or unenforceable by a court of
                          competent jurisdiction, the remaining provisions shall remain in full force and effect. Failure to enforce any right shall
                          not constitute a waiver of that right.
                        </li>
                        <li>
                          <strong>Entire Agreement:</strong> These Terms, together with the Privacy Policy, constitute the entire agreement between
                          you and us regarding use of the Platform and supersede any prior understandings.
                        </li>
                      </ul>
                    </Section>

                    <Separator className="my-6" />

                    <Section id="contact" title="15. Contact Information">
                      <div className="bg-slate-50 dark:bg-slate-800/50 rounded-lg p-4 sm:p-5 space-y-2 break-words [overflow-wrap:anywhere]">
                        <p className="font-medium text-slate-800 dark:text-slate-200">FleetVane Project Team</p>
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                          Independent Developers: Nawaz Khan &amp; Prem Palkar
                        </p>
                        <p className="text-sm text-slate-600 dark:text-slate-400">Jurisdiction: Maharashtra, India</p>
                        <div className="flex items-center gap-2 text-sm min-w-0 pt-1">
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
