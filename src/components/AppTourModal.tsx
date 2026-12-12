import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  FileText,
  Handshake,
  LayoutDashboard,
  MessageSquareText,
  ReceiptText,
  X,
} from 'lucide-react';
import type { WorkspaceSection } from '../types/sprout';

interface TourStep {
  section: WorkspaceSection;
  title: string;
  eyebrow: string;
  body: string;
  icon: typeof LayoutDashboard;
}

const TOUR_STEPS: TourStep[] = [
  {
    section: 'overview',
    title: 'Daily command centre',
    eyebrow: 'Today & Tasks',
    body: 'Track daily tasks, cash-flow totals, and your next foundation fix.',
    icon: LayoutDashboard,
  },
  {
    section: 'assessment',
    title: 'Check-in & roadmap',
    eyebrow: 'Check-in & Roadmap',
    body: 'Get a prioritised plan across CAC, tax, records, contracts, and ops.',
    icon: ClipboardCheck,
  },
  {
    section: 'compliance',
    title: 'CAC & FIRS guides',
    eyebrow: 'Compliance Guide',
    body: 'Step-by-step walkthroughs for CAC, free TIN, and ₦25M tax exemption.',
    icon: BookOpenCheck,
  },
  {
    section: 'ledger',
    title: 'Bookkeeping from alerts',
    eyebrow: 'Bookkeeping & Ledger',
    body: 'Paste bank alerts or upload receipts to log verified Naira entries.',
    icon: ReceiptText,
  },
  {
    section: 'chat',
    title: 'Ask the AI copilot',
    eyebrow: 'AI Copilot',
    body: 'Get plain-language help on tax, records, plans, and contracts.',
    icon: MessageSquareText,
  },
  {
    section: 'docs',
    title: 'Draft plans & contracts',
    eyebrow: 'Docs & Templates',
    body: 'Generate Income Statements, Business Models, plans, and NDAs.',
    icon: FileText,
  },
  {
    section: 'readiness',
    title: 'Share proof safely',
    eyebrow: 'Readiness Pack',
    body: 'Send verified cash flow and status via one revocable link.',
    icon: FileCheck2,
  },
  {
    section: 'experts',
    title: 'Vetted Nigerian pros',
    eyebrow: 'Vetted Experts',
    body: 'Book verified accountants, tax advisers, and lawyers upfront.',
    icon: Handshake,
  },
];

interface AppTourModalProps {
  open: boolean;
  businessName?: string;
  onSelectSection: (section: WorkspaceSection) => void;
  onClose: () => void;
}

export function AppTourModal({
  open,
  businessName,
  onSelectSection,
  onClose,
}: AppTourModalProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const onSelectSectionRef = useRef(onSelectSection);
  onSelectSectionRef.current = onSelectSection;

  useEffect(() => {
    if (!open) return;
    setStepIndex(0);
    onSelectSectionRef.current(TOUR_STEPS[0].section);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const step = TOUR_STEPS[stepIndex];
  const Icon = step.icon;
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;
  const progressPct = Math.round(((stepIndex + 1) / TOUR_STEPS.length) * 100);

  const goTo = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(TOUR_STEPS.length - 1, nextIdx));
    setStepIndex(clamped);
    onSelectSection(TOUR_STEPS[clamped].section);
  };

  return (
    <aside
      role="dialog"
      aria-modal="false"
      aria-labelledby="app-tour-title"
      className="fixed bottom-20 right-4 left-4 sm:left-auto z-50 sm:w-[336px] rounded-xl border border-blue-200 dark:border-blue-800/80 bg-white/95 dark:bg-[#111827]/95 shadow-xl overflow-hidden backdrop-blur-xs"
    >
      {/* Progress bar */}
      <div className="h-1 w-full bg-slate-100 dark:bg-slate-800">
        <div
          className="h-full bg-blue-600 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 border border-blue-100 dark:border-blue-900/60 flex items-center justify-center shrink-0">
              <Icon className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 truncate">
                {stepIndex + 1} of {TOUR_STEPS.length} · {step.eyebrow}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {businessName ? businessName : 'Quick Menu Tour'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close app tour"
            className="min-h-[30px] min-w-[30px] flex items-center justify-center rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-1">
          <h2
            id="app-tour-title"
            className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100"
          >
            {step.title}
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {step.body}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[34px] text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white px-1.5"
          >
            Skip
          </button>

          <div className="flex items-center gap-1.5">
            {!isFirst && (
              <button
                type="button"
                onClick={() => goTo(stepIndex - 1)}
                className="min-h-[34px] inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 px-2.5 py-1 whitespace-nowrap"
              >
                <ArrowLeft className="w-3 h-3" aria-hidden="true" />
                Back
              </button>
            )}

            {isLast ? (
              <button
                type="button"
                onClick={() => {
                  onSelectSection('overview');
                  onClose();
                }}
                className="min-h-[34px] inline-flex items-center gap-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium px-3 py-1 whitespace-nowrap"
              >
                <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                Finish
              </button>
            ) : (
              <button
                type="button"
                onClick={() => goTo(stepIndex + 1)}
                className="min-h-[34px] inline-flex items-center gap-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium px-3 py-1 whitespace-nowrap"
              >
                Next
                <ArrowRight className="w-3 h-3" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
