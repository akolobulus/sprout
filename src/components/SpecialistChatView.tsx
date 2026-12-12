import { useState, type FormEvent } from 'react';
import { AlertCircle, Send, ShieldAlert } from 'lucide-react';
import { askSproutSpecialist } from '../lib/sproutApi';
import type {
  ChatMessage,
  ConfidenceLevel,
  FinancialSummary,
  SmeBusiness,
  SpecialistRole,
} from '../types/sprout';

interface SpecialistChatViewProps {
  business: SmeBusiness;
  summary: FinancialSummary;
  messages: ChatMessage[];
  onSaveMessage: (msg: {
    role: 'user' | 'assistant';
    text: string;
    specialist: SpecialistRole;
    confidence: ConfidenceLevel;
    citations: string[];
  }) => Promise<void>;
}

const SPECIALISTS: Array<{ id: SpecialistRole; label: string }> = [
  { id: 'router', label: 'Auto Router' },
  { id: 'bookkeeping', label: 'Bookkeeping' },
  { id: 'compliance', label: 'CAC & Tax' },
  { id: 'planning', label: 'Business Plan' },
  { id: 'contracts', label: 'Contracts' },
  { id: 'readiness', label: 'Funding Readiness' },
];

const STARTER_PROMPTS = [
  'CAC & FIRS TIN checklist',
  'What proof do lenders check?',
  'Draft a supply or founder contract',
  'Build a 12-month growth plan',
];

function formatSpecialistLabel(role: SpecialistRole): string {
  const found = SPECIALISTS.find((s) => s.id === role);
  return found ? `${found.label} Specialist` : 'Sprout Copilot';
}

export function SpecialistChatView({
  business,
  summary,
  messages,
  onSaveMessage,
}: SpecialistChatViewProps) {
  const [selectedSpecialist, setSelectedSpecialist] = useState<SpecialistRole>('router');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || sending) return;

    setErrorMsg(null);
    setInput('');
    setSending(true);

    try {
      await onSaveMessage({
        role: 'user',
        text: trimmed,
        specialist: selectedSpecialist,
        confidence: 'high',
        citations: [],
      });

      const res = await askSproutSpecialist({
        message: trimmed,
        specialistOverride: selectedSpecialist,
        business,
        financialSummary: summary,
        history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
      });

      await onSaveMessage({
        role: 'assistant',
        text: res.reply,
        specialist: res.specialist,
        confidence: res.confidence,
        citations: res.citations,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach Sprout AI specialist.');
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendPrompt(input);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-5 flex flex-col min-h-[calc(100vh-4rem)]">
      <div className="pb-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            AI Copilot
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Plain-language help for bookkeeping, CAC, tax, plans, and contracts.
          </p>
        </div>

        <div
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80"
          role="tablist"
          aria-label="Specialist model router"
        >
          {SPECIALISTS.map((spec) => {
            const active = selectedSpecialist === spec.id;
            return (
              <button
                key={spec.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedSpecialist(spec.id)}
                className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-2xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {spec.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Starter Prompts */}
      <div className="flex flex-wrap gap-2">
        {STARTER_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={sending}
            onClick={() => void sendPrompt(prompt)}
            className="text-left rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-slate-800 px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 transition-colors disabled:opacity-50"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Messages Container */}
      <div className="flex-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-6 space-y-4 overflow-y-auto max-h-[520px]">
        {messages.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Ask Sprout a question about {business.name} or pick one of the starter prompts above.
          </p>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`rounded-lg border p-4 space-y-2 ${
                msg.role === 'user'
                  ? 'border-blue-200 dark:border-blue-900/60 bg-blue-50/50 dark:bg-blue-950/20 ml-4 sm:ml-12'
                  : 'border-slate-200 dark:border-slate-800 bg-[#FAFAFB] dark:bg-[#0B0F19] mr-4 sm:mr-12'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {msg.role === 'user' ? 'You' : `Sprout · ${formatSpecialistLabel(msg.specialist)}`}
                </span>
                {msg.role === 'assistant' && msg.confidence === 'review_recommended' && (
                  <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-medium">
                    <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                    Human review recommended (₦35,000 add-on)
                  </span>
                )}
              </div>

              <div className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                {msg.text}
              </div>

              {msg.role === 'assistant' && msg.citations.length > 0 && (
                <p className="pt-2 border-t border-slate-200/70 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  Sources: {msg.citations.join(' · ')}
                </p>
              )}
            </div>
          ))
        )}

        {sending && (
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-[#FAFAFB] dark:bg-[#0B0F19] p-4 mr-12 text-xs text-slate-500 dark:text-slate-400">
            Routing to specialist model and preparing guidance...
          </div>
        )}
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

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="flex gap-2.5" noValidate>
        <label htmlFor="sprout-chat-input" className="sr-only">
          Ask Sprout specialist agent
        </label>
        <input
          id="sprout-chat-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about CAC, FIRS tax, bookkeeping ratios, business plans, or contracts..."
          className="flex-1 min-h-[44px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="min-h-[44px] inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
          Send
        </button>
      </form>
    </div>
  );
}
