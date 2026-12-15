'use client';

import { HelpCircle } from 'lucide-react';
import { FLEETVANE_FAQS } from '@/data/faq';

interface FaqSectionProps {
  id?: string;
  subtitle?: string;
}

export default function FaqSection({
  id = 'faq',
  subtitle = 'Direct answers to common questions about how FleetVane works, smartphone GPS setup, routing, and data privacy.',
}: FaqSectionProps) {
  return (
    <section
      id={id}
      aria-labelledby="faq-heading"
      className="py-20 md:py-28 bg-[#F8FAFC] dark:bg-[#020617] border-t border-slate-200 dark:border-slate-800"
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-14 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-xs font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400">
            <HelpCircle className="w-3.5 h-3.5" />
            Frequently Asked Questions
          </div>
          <h2
            id="faq-heading"
            className="text-3xl md:text-4xl font-serif font-extrabold text-slate-900 dark:text-white tracking-tight"
          >
            Quick Answers About FleetVane
          </h2>
          <p className="text-base text-slate-600 dark:text-slate-400 font-sans">
            {subtitle}
          </p>
        </div>

        <dl className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {FLEETVANE_FAQS.map((item) => (
            <div
              key={item.question}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-6 shadow-xs space-y-2.5"
            >
              <dt>
                <h3 className="text-lg font-serif font-bold text-slate-900 dark:text-white leading-snug">
                  {item.question}
                </h3>
              </dt>
              <dd className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed font-sans">
                {item.answer}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
