import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CircleDashed,
  Copy,
  ExternalLink,
  FileCheck2,
  FileText,
} from 'lucide-react';
import { formatLegalStructure, formatNaira } from '../lib/sproutEngine';
import type {
  BankabilityAction,
  FinancialSummary,
  SharedReadinessPack,
  SmeBusiness,
  WorkspaceSection,
} from '../types/sprout';

interface ReadinessPackViewProps {
  business: SmeBusiness;
  summary: FinancialSummary;
  actionItems: BankabilityAction[];
  documentsCount: number;
  sharedPacks: SharedReadinessPack[];
  isDemoMode: boolean;
  onPublishPack: (existingPackId?: string) => Promise<string>;
  onTogglePackActive: (packId: string, isActive: boolean) => Promise<void>;
  onPreviewLenderView: (packId?: string) => void;
  onNavigate: (section: WorkspaceSection) => void;
}

export function ReadinessPackView({
  business,
  summary,
  actionItems,
  documentsCount,
  sharedPacks,
  isDemoMode,
  onPublishPack,
  onTogglePackActive,
  onPreviewLenderView,
  onNavigate,
}: ReadinessPackViewProps) {
  const [publishing, setPublishing] = useState(false);
  const [consentChecked, setConsentChecked] = useState(business.ndpaConsent);
  const [copiedLink, setCopiedLink] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const activePack = sharedPacks[0] ?? null;
  const completedCount = actionItems.filter((a) => a.done).length;

  const shareUrl = activePack
    ? `${window.location.origin}/?pack=${activePack.id}`
    : `${window.location.origin}/?pack=demo-preview`;

  const handlePublish = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    if (!consentChecked) {
      setErrorMsg('Please confirm consent before sharing your Readiness Pack with lenders or investors.');
      return;
    }
    setPublishing(true);
    try {
      await onPublishPack(activePack?.id);
      setStatusMsg(
        isDemoMode
          ? 'Readiness Pack preview generated. Click Preview as lender to inspect.'
          : 'Lender & Investor Readiness Pack link published and updated.'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not publish Readiness Pack.');
    } finally {
      setPublishing(false);
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setErrorMsg('Could not copy link automatically. Copy it directly from the field.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-6">
      <div className="pb-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Readiness Pack
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
            Share verified records and compliance proof with one link.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('docs')}
          className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 px-3.5 py-2 transition-colors whitespace-nowrap shrink-0"
        >
          <FileText className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
          Open Docs &amp; Templates ({documentsCount})
        </button>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-xs text-red-700 dark:text-red-300"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {statusMsg && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-lg border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-xs text-emerald-800 dark:text-emerald-300"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* What Financiers See */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
          What your Readiness Pack shares
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-[#FAFAFB] dark:bg-[#0B0F19] p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              {business.legalStructure !== 'informal' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
              ) : (
                <CircleDashed className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
              )}
              <span>Legal Status</span>
            </div>
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              {formatLegalStructure(business.legalStructure)}
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-[#FAFAFB] dark:bg-[#0B0F19] p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              {business.hasTin ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
              ) : (
                <CircleDashed className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
              )}
              <span>Tax &amp; Banking</span>
            </div>
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              {business.hasTin ? 'TIN Active' : 'No TIN'} · {business.hasBankAccount ? 'Biz Account' : 'No Biz Account'}
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-[#FAFAFB] dark:bg-[#0B0F19] p-3.5 space-y-1">
            <p className="text-xs text-slate-500 dark:text-slate-400">Verified Cash Flow</p>
            <p className="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
              {formatNaira(summary.totalInflowNgn)} in · {summary.verifiedCount} verified
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-[#FAFAFB] dark:bg-[#0B0F19] p-3.5 space-y-1">
            <p className="text-xs text-slate-500 dark:text-slate-400">Roadmap Milestones</p>
            <p className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
              {completedCount}/{actionItems.length} completed
            </p>
          </div>
        </div>
      </section>

      {/* Publish & Consent Controls */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <FileCheck2 className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Shareable Lender &amp; Investor Link
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onPreviewLenderView(activePack?.id)}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 px-3.5 py-2 transition-colors whitespace-nowrap shrink-0"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            Preview as lender
          </button>
        </div>

        <label className="flex items-start gap-3 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={consentChecked}
            onChange={(e) => setConsentChecked(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
          />
          <span>
            Under NDPA, I consent to sharing {business.name}&apos;s summary link. Revoke anytime.
          </span>
        </label>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void handlePublish()}
            disabled={publishing}
            className="min-h-[42px] inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium px-4 py-2 transition-colors whitespace-nowrap disabled:opacity-60"
          >
            {publishing
              ? 'Updating link...'
              : activePack
                ? 'Refresh Readiness Pack Link'
                : 'Generate Readiness Pack Link'}
          </button>

          {activePack && (
            <button
              type="button"
              onClick={() => void onTogglePackActive(activePack.id, !activePack.isActive)}
              className="min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 px-3.5 py-2"
            >
              {activePack.isActive ? 'Revoke lender link' : 'Re-enable lender link'}
            </button>
          )}
        </div>

        {activePack && (
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center gap-2.5">
            <input
              type="text"
              readOnly
              aria-label="Shareable readiness pack link"
              value={shareUrl}
              className="flex-1 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 font-mono text-xs text-slate-700 dark:text-slate-200"
            />
            <button
              type="button"
              onClick={() => void handleCopyUrl()}
              className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 px-3.5 py-2 whitespace-nowrap"
            >
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              {copiedLink ? 'Copied' : 'Copy link'}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
