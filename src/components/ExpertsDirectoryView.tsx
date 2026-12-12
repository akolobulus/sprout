import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileCheck2,
  Handshake,
  ShieldCheck,
} from 'lucide-react';
import { VETTED_EXPERTS, formatNaira } from '../lib/sproutEngine';
import type { ExpertRequest, SmeBusiness, VettedExpert } from '../types/sprout';

interface ExpertsDirectoryViewProps {
  business: SmeBusiness;
  expertRequests: ExpertRequest[];
  onRequestExpert: (expert: VettedExpert, note: string) => Promise<void>;
}

type ExpertFilter = 'all' | VettedExpert['category'];

export function ExpertsDirectoryView({
  business,
  expertRequests,
  onRequestExpert,
}: ExpertsDirectoryViewProps) {
  const [filter, setFilter] = useState<ExpertFilter>('all');
  const [selectedExpert, setSelectedExpert] = useState<VettedExpert | null>(null);
  const [requestNote, setRequestNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const filteredExperts =
    filter === 'all' ? VETTED_EXPERTS : VETTED_EXPERTS.filter((e) => e.category === filter);

  const handleOpenRequest = (expert: VettedExpert) => {
    setSelectedExpert(expert);
    setErrorMsg(null);
    setStatusMsg(null);
    setRequestNote(
      `Need help with ${expert.specialty.toLowerCase()} for ${business.name} (${business.location}).`
    );
  };

  const handleSubmitRequest = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedExpert || submitting) return;
    const trimmed = requestNote.trim();
    if (!trimmed) {
      setErrorMsg('Please briefly describe what you need help with.');
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await onRequestExpert(selectedExpert, trimmed);
      setStatusMsg(
        `Request sent to ${selectedExpert.name} (${formatNaira(selectedExpert.startingPriceNgn)} starting price). We saved it in your requests below.`
      );
      setSelectedExpert(null);
      setRequestNote('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not submit expert request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-8">
      <div className="pb-5 border-b border-slate-200 dark:border-slate-800">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Vetted Experts
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
          Book verified Nigerian accountants, tax pros, and lawyers upfront.
        </p>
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

      <section aria-labelledby="vetted-pros-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Handshake className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <h2
              id="vetted-pros-heading"
              className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              Qualified Professionals (Upfront Naira Pricing)
            </h2>
          </div>

          <div
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80"
            role="tablist"
            aria-label="Filter professionals by specialty"
          >
            {(
              [
                ['all', 'All'],
                ['accounting', 'Accountants'],
                ['tax', 'Tax'],
                ['legal', 'CAC & Legal'],
                ['operations', 'HR & Ops'],
              ] as Array<[ExpertFilter, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={filter === id}
                onClick={() => setFilter(id)}
                className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  filter === id
                    ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-2xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Request Form */}
        {selectedExpert && (
          <form
            onSubmit={handleSubmitRequest}
            className="rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/40 dark:bg-blue-950/20 p-5 space-y-4"
            noValidate
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-blue-700 dark:text-blue-300">
                  Requesting review · {selectedExpert.specialty}
                </p>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  {selectedExpert.name} · Starting at {formatNaira(selectedExpert.startingPriceNgn)}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedExpert(null)}
                className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:underline"
              >
                Cancel
              </button>
            </div>

            <div>
              <label
                htmlFor="expert-request-note"
                className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1.5"
              >
                What do you need help with?
              </label>
              <textarea
                id="expert-request-note"
                rows={3}
                maxLength={500}
                value={requestNote}
                onChange={(e) => setRequestNote(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting || !requestNote.trim()}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium px-4 py-2 whitespace-nowrap disabled:opacity-60"
              >
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                {submitting ? 'Submitting request...' : 'Send consultation request'}
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredExperts.map((expert) => (
            <article
              key={expert.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                      {expert.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {expert.credential} · {expert.location}
                    </p>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <p className="text-xs text-slate-500 dark:text-slate-400">From</p>
                    <p className="font-mono text-base font-bold text-slate-900 dark:text-slate-100">
                      {formatNaira(expert.startingPriceNgn)}
                    </p>
                  </div>
                </div>

                <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
                  {expert.specialty}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {expert.handles}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  {expert.turnaround}
                </span>
                <button
                  type="button"
                  onClick={() => handleOpenRequest(expert)}
                  className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100 px-3.5 py-1.5 whitespace-nowrap transition-colors"
                >
                  Request review
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Submitted Expert Requests */}
      <section aria-labelledby="expert-requests-heading" className="space-y-3">
        <div className="flex items-center gap-2">
          <FileCheck2 className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          <h2
            id="expert-requests-heading"
            className="font-display text-base font-semibold text-slate-900 dark:text-slate-100"
          >
            Your Requests ({expertRequests.length})
          </h2>
        </div>

        {expertRequests.length === 0 ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 text-sm text-slate-500 dark:text-slate-400">
            No requests yet.
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] divide-y divide-slate-100 dark:divide-slate-800">
            {expertRequests.map((req) => (
              <div key={req.id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {req.expertName} · {req.specialty}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{req.note}</p>
                </div>
                <div className="sm:text-right shrink-0 tabular-nums">
                  <p className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                    From {formatNaira(req.startingPriceNgn)}
                  </p>
                  <p className="text-xs font-medium text-blue-600 dark:text-blue-400 capitalize">
                    Status: {req.status}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
