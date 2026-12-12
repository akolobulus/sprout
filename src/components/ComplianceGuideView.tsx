import { useState } from 'react';
import { BookOpenCheck, CheckCircle2, CircleDashed, ClipboardCheck, Handshake } from 'lucide-react';
import { COMPLIANCE_GUIDES, formatLegalStructure } from '../lib/sproutEngine';
import type { SmeBusiness, WorkspaceSection } from '../types/sprout';

interface ComplianceGuideViewProps {
  business: SmeBusiness;
  onNavigate: (section: WorkspaceSection) => void;
}

export function ComplianceGuideView({ business, onNavigate }: ComplianceGuideViewProps) {
  const [openGuideId, setOpenGuideId] = useState<string>(COMPLIANCE_GUIDES[0].id);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Compliance Guide
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            CAC registration, FIRS TIN, ₦25M small-business exemption, and PAYE steps.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('experts')}
          className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 px-3.5 py-2 transition-colors whitespace-nowrap shrink-0"
        >
          <Handshake className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
          Book expert (from ₦15,000)
        </button>
      </div>

      {/* Current Status Summary for Business */}
      <section
        aria-label="Current compliance status"
        className="grid grid-cols-1 sm:grid-cols-3 gap-4"
      >
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            {business.legalStructure !== 'informal' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            ) : (
              <CircleDashed className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
            )}
            <span>CAC Registration</span>
          </div>
          <p className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            {formatLegalStructure(business.legalStructure)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            {business.hasTin ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            ) : (
              <CircleDashed className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
            )}
            <span>FIRS Tax ID (TIN)</span>
          </div>
          <p className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            {business.hasTin ? 'Active TIN recorded' : 'Pending — Free to obtain'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 flex items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Need to update?</p>
            <p className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Update profile status
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('assessment')}
            className="min-h-[36px] inline-flex items-center gap-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium px-3 py-1.5 whitespace-nowrap"
          >
            <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
            Check-in
          </button>
        </div>
      </section>

      {/* Step-by-Step Walkthrough Accordions */}
      <section aria-labelledby="walkthroughs-heading" className="space-y-4">
        <div className="flex items-center gap-2">
          <BookOpenCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          <h2
            id="walkthroughs-heading"
            className="font-display text-base font-semibold text-slate-900 dark:text-slate-100"
          >
            Step-by-Step Filing Walkthroughs
          </h2>
        </div>

        <div className="space-y-4">
          {COMPLIANCE_GUIDES.map((guide) => {
            const isOpen = openGuideId === guide.id;
            return (
              <article
                key={guide.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenGuideId(isOpen ? '' : guide.id)}
                  className="w-full px-6 py-4 text-left flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-900/40 transition-colors"
                >
                  <div>
                    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                      {guide.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {guide.appliesTo} · {guide.officialCost} · {guide.timeline}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-blue-600 dark:text-blue-400">
                    {isOpen ? 'Hide steps' : 'View steps'}
                  </span>
                </button>

                {isOpen && (
                  <div className="px-6 pb-6 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-4">
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      <span className="font-semibold text-slate-800 dark:text-slate-100">Why it matters: </span>
                      {guide.whyFinanciersCare}
                    </p>

                    <ol className="space-y-3">
                      {guide.steps.map((step, idx) => (
                        <li key={step.title} className="flex items-start gap-3">
                          <span className="mt-0.5 h-6 w-6 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 font-mono text-xs font-semibold flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <div className="space-y-0.5">
                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {step.title}
                            </p>
                            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                              {step.detail}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
