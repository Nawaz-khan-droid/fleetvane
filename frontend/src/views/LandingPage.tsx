'use client';

import { useState, useRef, useCallback, useEffect, type MouseEvent } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from '@/context/RouterContext';
import { useAuth } from '@/context/AuthContext';
import t from '@/locales/en.json';
import { Button } from '@/components/ui/button';
import ThemeToggle from '@/components/shared/ThemeToggle';
import FaqSection from '@/components/shared/FaqSection';
import {
  Truck,
  MapPin,
  Shield,
  Users,
  Route,
  BarChart3,
  ArrowRight,
  Menu,
  X,
  Radio,
} from 'lucide-react';

/* ------------------------------------------------------------------ */
/*  Animation variants                                                  */
/* ------------------------------------------------------------------ */

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' as const } },
};

const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
} as const;

/* ------------------------------------------------------------------ */
/*  Static data                                                        */
/* ------------------------------------------------------------------ */

const features = [
  { icon: MapPin, title: t.landing.feature1Title, desc: t.landing.feature1Desc },
  { icon: BarChart3, title: t.landing.feature2Title, desc: t.landing.feature2Desc },
  { icon: Users, title: t.landing.feature3Title, desc: t.landing.feature3Desc },
  { icon: Route, title: t.landing.feature4Title, desc: t.landing.feature4Desc },
  { icon: Shield, title: t.landing.feature5Title, desc: t.landing.feature5Desc },
  { icon: Truck, title: t.landing.feature6Title, desc: t.landing.feature6Desc },
];

const vehicles = [
  { img: '/vehicle-van.png', name: t.landing.vehicle1Name, desc: t.landing.vehicle1Desc, accent: 'border-b-4 border-b-blue-500' },
  { img: '/vehicle-hauler.png', name: t.landing.vehicle2Name, desc: t.landing.vehicle2Desc, accent: 'border-b-4 border-b-indigo-500' },
  { img: '/vehicle-hauler.png', name: t.landing.vehicle3Name, desc: t.landing.vehicle3Desc, accent: 'border-b-4 border-b-slate-500' },
];

function SpringBootIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 2 3.5 7v10L12 22l8.5-5V7L12 2Z" />
      <path d="M12 7v5" />
      <path d="M8.8 9.2a4.5 4.5 0 1 0 6.4 0" />
    </svg>
  );
}

function SupabaseIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M13 2 4.5 13.5h6.5L10 22l9.5-11.5H13V2Z" />
    </svg>
  );
}

function OsrmIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="6" cy="18" r="2.5" />
      <circle cx="18" cy="6" r="2.5" />
      <path d="M8.5 18H13a3 3 0 0 0 3-3V9.5a2 2 0 0 1 2-2" />
      <path d="M6 15.5V9a3 3 0 0 1 3-3h6.5" />
    </svg>
  );
}

function TraccarIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="2.5" />
      <path d="M16.24 7.76a6 6 0 0 1 0 8.49" />
      <path d="M7.76 16.24a6 6 0 0 1 0-8.49" />
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
      <path d="M4.93 19.07a10 10 0 0 1 0-14.14" />
    </svg>
  );
}

function MapsIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20V6.5Z" />
      <path d="M9 4v13.5" />
      <path d="M15 6.5V20" />
    </svg>
  );
}

const poweredByTools = [
  { name: 'Spring Boot (Java)', Icon: SpringBootIcon },
  { name: 'Supabase', Icon: SupabaseIcon },
  { name: 'OSRM', Icon: OsrmIcon },
  { name: 'Traccar', Icon: TraccarIcon },
  { name: 'Leaflet & Google Maps', Icon: MapsIcon },
];

const TRACCAR_PLAY_STORE_URL =
  'https://play.google.com/store/apps/details?id=org.traccar.client&pcampaignid=web_share';

const platformCapabilities = [
  {
    icon: Radio,
    tag: 'Traccar Telemetry',
    title: 'Periodic GPS Telemetry',
    desc: 'Connect mobile devices via Traccar Client to ingest and visualize vehicle coordinates, speed, and movement history in a unified dashboard.',
    linkHref: TRACCAR_PLAY_STORE_URL,
    linkLabel: 'Get Traccar Client ↗',
  },
  {
    icon: Route,
    tag: 'OSRM Engine',
    title: 'Smart OSRM Route Calculation',
    desc: 'Generate multi-waypoint routes, distance estimates, and path visualizations powered by Open Source Routing Machine (OSRM).',
  },
  {
    icon: Shield,
    tag: 'Privacy & RBAC',
    title: 'Secure Fleet & Driver Workspace',
    desc: 'Manage vehicles, organize test routes, and control account data with built-in authentication and self-service privacy controls.',
  },
];

const footerColumns = [
  { heading: t.footer.company, links: [t.nav.about, t.footer.contact] },
  { heading: t.footer.legal, links: [t.footer.privacyPolicy, t.footer.termsOfService] },
];

/* ------------------------------------------------------------------ */
/*  3D Tilt Card Component                                            */
/* ------------------------------------------------------------------ */

function TiltCard({ img, name, desc, accent, onContactClick }: { img: string; name: string; desc: string; accent: string; onContactClick?: () => void }) {
  const ref = useRef<HTMLDivElement>(null);

  const onMove = useCallback((e: MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const { left, top, width, height } = el.getBoundingClientRect();
    const x = e.clientX - left;
    const y = e.clientY - top;
    const rotateX = ((y - height / 2) / (height / 2)) * -6;
    const rotateY = ((x - width / 2) / (width / 2)) * 6;
    el.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02,1.02,1.02)`;
  }, []);

  const onLeave = useCallback(() => {
    if (ref.current) ref.current.style.transform = 'perspective(1000px) rotateX(0) rotateY(0) scale3d(1,1,1)';
  }, []);

  return (
    <motion.div
      ref={ref}
      variants={fadeUp}
      whileInView="visible"
      initial="hidden"
      viewport={{ once: true, amount: 0.2 }}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      onClick={onContactClick}
      className={`rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm hover:shadow-md transition-all duration-300 cursor-pointer ${accent}`}
      style={{ transition: 'transform 0.3s ease-out' }}
    >
      <div className="relative h-48 sm:h-56 overflow-hidden bg-slate-100 dark:bg-slate-800">
        <img src={img} alt={`${name} commercial fleet vehicle`} className="w-full h-full object-cover transition-transform duration-500 hover:scale-105" />
      </div>
      <div className="p-6">
        <h3 className="text-xl font-bold text-slate-900 dark:text-white font-serif">{name}</h3>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed font-sans">{desc}</p>
      </div>
    </motion.div>
  );
}

/* ================================================================== */
/*  Main LandingPage                                                   */
import { DemoModal } from '../components/DemoModal';

/* ================================================================== */

export default function LandingPage() {
  const { navigate } = useRouter();
  const { login } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  const scrollTo = useCallback((id: string) => {
    setMobileOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(docHeight > 0 ? (scrollTop / docHeight) * 100 : 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const openContactSales = useCallback(() => {
    const subject = encodeURIComponent('FleetVane Project Inquiry');
    const body = encodeURIComponent('Hello,\n\nI would like to reach out regarding the FleetVane project.\n\nThank you!');
    window.open(`https://mail.google.com/mail/?view=cm&fs=1&to=nawazkhanwork@gmail.com&su=${subject}&body=${body}`, '_blank');
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#020617] text-slate-900 dark:text-slate-100 font-sans">
      {/* Top scroll progress indicator */}
      <div
        className="fixed top-0 left-0 h-1 bg-blue-600 z-[60] transition-all duration-75 ease-out"
        style={{ width: `${scrollProgress}%` }}
        aria-label="Page reading progress"
        role="progressbar"
        aria-valuenow={Math.round(scrollProgress)}
        aria-valuemin={0}
        aria-valuemax={100}
      />

      {/* Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-slate-200 dark:border-slate-800/80 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <button
              type="button"
              onClick={() => navigate('/')}
              aria-label="Go to FleetVane home page"
              className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
            >
              <img src="/logo.png" alt="FleetVane platform logo" className="w-8 h-8 object-contain shadow-sm rounded-xl" />
              <span className="font-serif tracking-tight">{t.brand.name}</span>
            </button>

            <div className="hidden lg:flex items-center gap-6">
              <button type="button" onClick={() => scrollTo('features')} className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                {t.nav.features}
              </button>
              <a
                href="/about"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/about');
                }}
                className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
              >
                {t.nav.about}
              </a>
              <button type="button" onClick={() => scrollTo('contact')} className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                {t.nav.contact}
              </button>
              <div className="h-4 w-px bg-slate-300 dark:bg-slate-700 mx-2" />
              <ThemeToggle className="text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800" />
              <Button variant="ghost" className="text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl font-medium" onClick={() => navigate('/login')}>
                Login / Sign Up
              </Button>
              <Button className="bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-sm px-6" onClick={() => setDemoOpen(true)}>
                Try Live Demo
              </Button>
            </div>

            <button
              type="button"
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden bg-white dark:bg-[#0F172A] border-b border-slate-200 dark:border-slate-800 px-4 pt-3 pb-6 space-y-3 shadow-lg"
          >
            <button type="button" onClick={() => scrollTo('features')} className="block w-full text-left py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600">{t.nav.features}</button>
            <a
              href="/about"
              onClick={(e) => {
                e.preventDefault();
                navigate('/about');
                setMobileOpen(false);
              }}
              className="block w-full text-left py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600"
            >
              {t.nav.about}
            </a>
            <button type="button" onClick={() => scrollTo('contact')} className="block w-full text-left py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600">{t.nav.contact}</button>
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-col gap-2">
              <Button variant="outline" className="w-full border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl" onClick={() => { navigate('/login'); setMobileOpen(false); }}>
                Login / Sign Up
              </Button>
              <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-sm" onClick={() => { setDemoOpen(true); setMobileOpen(false); }}>
                Try Live Demo
              </Button>
            </div>
          </motion.div>
        )}
      </nav>
      <DemoModal isOpen={demoOpen} onClose={() => setDemoOpen(false)} />

      <main className="flex-1 pt-16">
        {/* Hero Section */}
        <section className="relative bg-[#F8FAFC] dark:bg-[#020617] border-b border-slate-200 dark:border-slate-800 py-24 md:py-32 overflow-hidden">
          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              initial="hidden"
              animate="visible"
              variants={stagger}
              className="text-center max-w-3xl mx-auto space-y-8"
            >
              <motion.h1 variants={fadeUp} className="text-4xl sm:text-5xl md:text-6xl font-serif font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.1]">
                {t.landing.heroTitle}
              </motion.h1>

              <motion.p variants={fadeUp} className="text-lg sm:text-xl text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl mx-auto font-sans">
                {t.landing.heroSubtitle}
              </motion.p>

              <motion.div variants={fadeUp} className="flex flex-col sm:flex-row justify-center items-center gap-3 pt-4">
                <Button size="lg" onClick={() => navigate('/signup')} className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-10 py-6 text-lg rounded-xl shadow-sm transition-transform active:scale-95 flex items-center justify-center gap-2">
                  {t.landing.heroCta}
                  <ArrowRight className="w-5 h-5" />
                </Button>
                <Button size="lg" variant="outline" onClick={() => setDemoOpen(true)} className="border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold px-7 py-6 text-base rounded-xl shadow-sm">
                  Try Live Demo
                </Button>
              </motion.div>
            </motion.div>

            {/* Powered By Marquee */}
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.3 }}
              variants={fadeUp}
              className="mt-16 text-center space-y-4"
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-400 dark:text-slate-500">
                POWERED BY
              </p>

              <div className="powered-marquee-viewport py-1">
                <div className="powered-marquee-track">
                  <ul className="powered-marquee-group list-none m-0 p-0">
                    {poweredByTools.map(({ name, Icon }) => (
                      <li
                        key={name}
                        className="inline-flex items-center gap-2.5 whitespace-nowrap text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors select-none"
                      >
                        <Icon />
                        <span>{name}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="powered-marquee-group" aria-hidden="true">
                    {poweredByTools.map(({ name, Icon }) => (
                      <span
                        key={`${name}-dup`}
                        className="inline-flex items-center gap-2.5 whitespace-nowrap text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors select-none"
                      >
                        <Icon />
                        <span>{name}</span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Feature Section */}
        <section id="features" className="py-24 md:py-32 bg-white dark:bg-[#0F172A] border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              variants={stagger}
              className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-start"
            >
              {/* Sticky Heading Column */}
              <div className="lg:col-span-5 lg:sticky lg:top-32 space-y-6">
                <motion.h2 variants={fadeUp} className="text-3xl md:text-5xl font-serif font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight">
                  {t.landing.featuresTitle}
                </motion.h2>
                <motion.p variants={fadeUp} className="text-lg text-slate-600 dark:text-slate-300 leading-relaxed font-sans">
                  {t.landing.featuresSubtitle}
                </motion.p>
              </div>

              {/* Scrolling Feature List */}
              <div className="lg:col-span-7 space-y-12">
                {features.map((f) => {
                  const Icon = f.icon;
                  return (
                    <motion.div key={f.title} variants={fadeUp} className="flex gap-6 group">
                      <div className="w-16 h-16 rounded-xl bg-slate-50 dark:bg-[#020617] border border-slate-200 dark:border-slate-800 flex items-center justify-center shrink-0 shadow-sm">
                        <Icon className="w-8 h-8 text-blue-600 dark:text-blue-500" />
                      </div>
                      <div className="pt-2">
                        <h3 className="text-2xl font-serif font-bold text-slate-900 dark:text-white mb-3">{f.title}</h3>
                        <p className="text-base text-slate-600 dark:text-slate-400 leading-relaxed font-sans max-w-xl">
                          {f.desc}
                        </p>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          </div>
        </section>

        {/* Vehicles Section */}
        <section id="fleet" className="py-24 md:py-32 bg-[#F8FAFC] dark:bg-[#020617]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              variants={stagger}
              className="text-center max-w-3xl mx-auto mb-20 space-y-6"
            >
              <motion.h2 variants={fadeUp} className="text-3xl md:text-5xl font-serif font-extrabold text-slate-900 dark:text-white tracking-tight">
                {t.landing.vehiclesTitle}
              </motion.h2>
              <motion.p variants={fadeUp} className="text-lg text-slate-600 dark:text-slate-400 leading-relaxed font-sans">
                {t.landing.vehiclesSubtitle}
              </motion.p>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {vehicles.map((v) => (
                <TiltCard key={v.name} {...v} onContactClick={() => scrollTo('contact')} />
              ))}
            </div>
          </div>
        </section>

        {/* Platform Capabilities Section */}
        <section className="py-24 md:py-32 bg-white dark:bg-[#0F172A] border-y border-slate-200 dark:border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              variants={stagger}
              className="mb-16 space-y-6 max-w-2xl"
            >
              <motion.h2 variants={fadeUp} className="text-3xl md:text-5xl font-serif font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight">
                Built for Modern Fleet Testing &amp; Route Intelligence
              </motion.h2>
            </motion.div>

            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.1 }}
              variants={stagger}
              className="grid grid-cols-1 md:grid-cols-3 gap-8"
            >
              {platformCapabilities.map((cap) => {
                const Icon = cap.icon;
                return (
                  <motion.div key={cap.title} variants={fadeUp}>
                    <div className="h-full bg-[#F8FAFC] dark:bg-[#020617] rounded-xl border border-slate-200 dark:border-slate-800 p-8 shadow-sm flex flex-col justify-between">
                      <div>
                        <div className="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400 flex items-center justify-center mb-6 shadow-xs border border-blue-200 dark:border-blue-800">
                          <Icon className="w-6 h-6" />
                        </div>
                        <h3 className="text-xl font-bold text-slate-900 dark:text-white font-serif mb-3">
                          {cap.title}
                        </h3>
                        <p className="text-slate-600 dark:text-slate-300 text-base leading-relaxed mb-6 font-sans">
                          {cap.desc}
                        </p>
                      </div>
                      <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                          {cap.tag}
                        </span>
                        {cap.linkHref && (
                          <a
                            href={cap.linkHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:underline transition-colors"
                          >
                            {cap.linkLabel}
                          </a>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          </div>
        </section>

        {/* Voice-Search & AEO/GEO FAQ Section */}
        <FaqSection id="faq" />

        {/* CTA Section */}
        <section id="contact" className="py-24 md:py-32 bg-[#0F172A] text-white">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
            <h2 className="text-4xl md:text-5xl font-serif font-extrabold tracking-tight">
              {t.landing.ctaTitle}
            </h2>
            <div className="flex justify-center pt-4">
              <Button size="lg" onClick={() => navigate('/signup')} className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-10 py-6 text-lg rounded-xl shadow-sm transition-transform active:scale-95">
                {t.landing.ctaCta}
              </Button>
            </div>
            <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto font-sans">
              {t.landing.ctaSubtitle}
            </p>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-white dark:bg-[#020617] border-t border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-12">
            <div className="col-span-2 md:col-span-1 space-y-6">
              <div className="flex items-center gap-2 text-slate-900 dark:text-white font-bold text-xl">
                <img src="/logo.png" alt="FleetVane platform logo" className="w-6 h-6 object-contain" />
                <span className="font-serif">{t.brand.name}</span>
              </div>
              <p className="text-sm text-slate-500 dark:text-slate-400 font-sans leading-relaxed">
                {t.footer.description}
              </p>
            </div>

            {footerColumns.map((col) => (
              <div key={col.heading} className="space-y-6">
                <h4 className="text-slate-900 dark:text-white font-bold text-sm tracking-wide uppercase">{col.heading}</h4>
                <ul className="space-y-4">
                  {col.links.map((link) => {
                    const isContact = link === t.footer.contact;
                    const isAbout = link === t.nav.about;
                    const isPrivacy = link === t.footer.privacyPolicy;
                    const href = isAbout ? '/about' : isPrivacy ? '/privacy' : '/terms';
                    return (
                      <li key={link}>
                        {isContact ? (
                          <button
                            type="button"
                            onClick={openContactSales}
                            aria-label="Contact developer via email"
                            className="text-sm text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors footer-link-anim text-left"
                          >
                            {link}
                          </button>
                        ) : (
                          <a
                            href={href}
                            onClick={(e) => {
                              e.preventDefault();
                              navigate(href);
                            }}
                            className="text-sm text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors footer-link-anim text-left inline-block"
                          >
                            {link}
                          </a>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>

          <div className="mt-16 pt-8 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500 dark:text-slate-500">
            <div>FleetVane &middot; Independent Group Software Project (Educational &amp; Testing Only)</div>
            <div className="flex items-center gap-8">
              <a
                href="/about"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/about');
                }}
                className="hover:text-slate-900 dark:hover:text-slate-300 transition-colors"
              >
                About
              </a>
              <button type="button" onClick={() => navigate('/privacy')} className="hover:text-slate-900 dark:hover:text-slate-300 transition-colors">Privacy Policy</button>
              <button type="button" onClick={() => navigate('/terms')} className="hover:text-slate-900 dark:hover:text-slate-300 transition-colors">Terms &amp; Disclaimer</button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
