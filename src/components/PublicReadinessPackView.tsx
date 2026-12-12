import { AlertCircle, ArrowLeft, CheckCircle2, ShieldAlert } from 'lucide-react';
import { formatLegalStructure, formatNaira } from '../lib/sproutEngine';
import type { SharedReadinessPack } from '../types/sprout';

interface PublicReadinessPackViewProps {
  pack: SharedReadinessPack | null;
  loading: boolean;
  error: string | null;
  onBack: () => void;
}

export function PublicReadinessPackView({
  pack,
  loading,
  error,
  onBack,
}: PublicReadinessPackViewProps) {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFB] dark:bg-[#0B0F19] text-slate-900 dark:text-slate-100">
      <header className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-4 sm:px-8 flex items-center justify-between gap-8">
        <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
          Sprout
        </span>
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Lender &amp; Investor Readiness Pack
        </span>
        <button
          type="button"
          onClick={onBack}
          className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 px-3.5 py-2 transition-colors whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Exit lender view
        </button>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-8 py-10 space-y-6">
        {loading ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-8 space-y-4">
            <div className="h-7 w-64 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
            <div className="h-24 w-full rounded bg-slate-100 dark:bg-slate-800/60 animate-pulse" />
          </div>
        ) : error || !pack ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-8 text-center space-y-3">
            <AlertCircle className="w-8 h-8 mx-auto text-slate-400" aria-hidden="true" />
            <h1 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
              Readiness Pack unavailable
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {error || 'This Readiness Pack link is inactive, revoked by the business owner, or does not exist.'}
            </p>
          </div>
        ) : (
          <>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
                <div className="space-y-1">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Consented Lender &amp; Investor Readiness Pack · {pack.sector} · {pack.location}
                  </p>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100">
                    {pack.businessName}
                  </h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {formatLegalStructure(pack.legalStructure)} ·{' '}
                    {pack.hasTin ? 'FIRS TIN Verified' : 'TIN Pending'} ·{' '}
                    {pack.hasBankAccount ? 'Dedicated Business Account' : 'Account Separation Pending'}
                  </p>
                </div>

                <div className="sm:text-right shrink-0">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Readiness Status</p>
                  <p className="font-display text-lg font-semibold text-emerald-700 dark:text-emerald-400">
                    {pack.completedActionsCount}/{pack.totalActionsCount} milestones complete
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {pack.verifiedTxCount} verified ledger entries
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-4">
                  <p className="text-xs text-slate-500 dark:text-slate-400">CAC Registration</p>
                  <p className="mt-1 font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {formatLegalStructure(pack.legalStructure)}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-4">
                  <p className="text-xs text-slate-500 dark:text-slate-400">FIRS TIN</p>
                  <p className="mt-1 font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {pack.hasTin ? 'Active / Verified' : 'Pending'}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-4">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Business Account</p>
                  <p className="mt-1 font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {pack.hasBankAccount ? 'Dedicated Account' : 'Pending'}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-4 tabular-nums">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Verified Proof</p>
                  <p className="mt-1 font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {pack.verifiedTxCount} records
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800 tabular-nums">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Logged Inflows</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-emerald-700 dark:text-emerald-400">
                    {formatNaira(pack.totalInflowNgn)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Logged Outflows</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-slate-900 dark:text-slate-100">
                    {formatNaira(pack.totalOutflowNgn)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Net Cash Flow</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-blue-600 dark:text-blue-400">
                    {formatNaira(pack.totalInflowNgn - pack.totalOutflowNgn)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                  {pack.verifiedTxCount} verified ledger entries
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                  {pack.completedActionsCount} of {pack.totalActionsCount} readiness actions completed
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 flex items-start gap-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
              <p>
                Sprout is a preparation tool, not a lender or credit bureau. Shared with owner consent; financing decisions rest with the reviewer.
              </p>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
