'use client';

import { ChevronDown, HelpCircle } from 'lucide-react';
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
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-xs font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400">
            <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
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

        <div className="space-y-3">
          {FLEETVANE_FAQS.map((item, idx) => (
            <details
              key={item.question}
              open={idx === 0}
              className="group rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] shadow-xs overflow-hidden transition-colors open:border-blue-300 dark:open:border-blue-800/70"
            >
              <summary className="flex items-center justify-between gap-4 px-6 py-5 cursor-pointer list-none select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 [&::-webkit-details-marker]:hidden">
                <h3 className="text-base sm:text-lg font-serif font-bold text-slate-900 dark:text-white leading-snug text-left">
                  {item.question}
                </h3>
                <span
                  aria-hidden="true"
                  className="shrink-0 w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800/80 flex items-center justify-center text-slate-500 dark:text-slate-400 group-open:bg-blue-50 dark:group-open:bg-blue-950/60 group-open:text-blue-600 dark:group-open:text-blue-400 transition-colors"
                >
                  <ChevronDown className="w-4 h-4 transition-transform duration-200 group-open:rotate-180" />
                </span>
              </summary>
              <div className="px-6 pb-5 pt-0 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed font-sans border-t border-slate-100 dark:border-slate-800/70">
                <p className="pt-4">{item.answer}</p>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
