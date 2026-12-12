import { useEffect, useState, type DragEvent, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  BookOpenCheck,
  Check,
  CheckCircle2,
  ClipboardCheck,
  GripVertical,
  MessageSquareText,
  Plus,
  Sparkles,
} from 'lucide-react';
import { assessBusinessFromConversation } from '../lib/sproutApi';
import { formatNaira } from '../lib/sproutEngine';
import {
  BUSINESS_NAME_MAX_LENGTH,
  LOCATION_MAX_LENGTH,
  SECTOR_MAX_LENGTH,
  type BankabilityAction,
  type BusinessAssessmentInput,
  type BusinessStage,
  type FundingGoal,
  type LegalStructure,
  type MonthlyRevenueBand,
  type RecordKeepingMethod,
  type SmeBusiness,
  type WorkspaceSection,
} from '../types/sprout';

interface AssessmentPlanViewProps {
  business: SmeBusiness | null;
  creatingNew: boolean;
  actionItems: BankabilityAction[];
  onSubmitAssessment: (input: BusinessAssessmentInput, isNew: boolean) => Promise<void>;
  onToggleAction: (itemId: string, nextDone: boolean) => Promise<void>;
  onReorderAction?: (draggedId: string, targetId: string) => Promise<void>;
  onMoveActionStep?: (itemId: string, direction: 'up' | 'down') => Promise<void>;
  onChangeActionPriority?: (itemId: string, priority: 1 | 2 | 3) => Promise<void>;
  onLoadSampleBusiness?: () => Promise<void>;
  onCancelNew?: () => void;
  onNavigate?: (section: WorkspaceSection) => void;
}

type AssessmentTab = 'roadmap' | 'checkin';

const DEFAULT_FORM: BusinessAssessmentInput = {
  name: '',
  sector: 'Retail & Textiles',
  location: 'Surulere, Lagos',
  businessStage: 'registered_sme',
  legalStructure: 'informal',
  hasTin: false,
  hasBankAccount: false,
  hasContracts: false,
  hasOperationsDocs: false,
  recordKeepingMethod: 'whatsapp_alerts',
  monthlyRevenueBand: '250k_1m',
  fundingGoal: 'working_capital',
  ndpaConsent: true,
};

export function AssessmentPlanView({
  business,
  creatingNew,
  actionItems,
  onSubmitAssessment,
  onToggleAction,
  onReorderAction,
  onMoveActionStep,
  onChangeActionPriority,
  onLoadSampleBusiness,
  onCancelNew,
  onNavigate,
}: AssessmentPlanViewProps) {
  const isNewMode = creatingNew || !business;
  const [activeTab, setActiveTab] = useState<AssessmentTab>(isNewMode ? 'checkin' : 'roadmap');
  const [form, setForm] = useState<BusinessAssessmentInput>(DEFAULT_FORM);
  const [conversationInput, setConversationInput] = useState('');
  const [analyzingConversation, setAnalyzingConversation] = useState(false);
  const [aiReflection, setAiReflection] = useState<{ summary: string; gaps: string[] } | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [seedingSample, setSeedingSample] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isNewMode) {
      setForm(DEFAULT_FORM);
      setActiveTab('checkin');
    } else if (business) {
      setForm({
        name: business.name,
        sector: business.sector,
        location: business.location,
        businessStage: business.businessStage ?? 'registered_sme',
        legalStructure: business.legalStructure,
        hasTin: business.hasTin,
        hasBankAccount: business.hasBankAccount,
        hasContracts: Boolean(business.hasContracts),
        hasOperationsDocs: Boolean(business.hasOperationsDocs),
        recordKeepingMethod: business.recordKeepingMethod,
        monthlyRevenueBand: business.monthlyRevenueBand,
        fundingGoal: business.fundingGoal,
        ndpaConsent: business.ndpaConsent,
      });
    }
    setErrorMsg(null);
    setSuccessMsg(null);
  }, [business, isNewMode]);

  const handleAnalyzeConversation = async () => {
    const text = conversationInput.trim();
    if (!text || analyzingConversation) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setAnalyzingConversation(true);
    try {
      const result = await assessBusinessFromConversation({
        description: text,
        currentProfile: form,
      });
      setForm((prev) => ({
        ...prev,
        ...result.assessment,
      }));
      setAiReflection({
        summary: result.empatheticSummary,
        gaps: result.topGapsFound,
      });
      setSuccessMsg('Sprout pre-filled your profile from your story. Review below and save when ready.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not analyze description.');
    } finally {
      setAnalyzingConversation(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!form.name.trim()) {
      setErrorMsg('Please enter your business or trading name.');
      return;
    }
    if (!form.location.trim()) {
      setErrorMsg('Please enter your city and state (e.g. Surulere, Lagos).');
      return;
    }
    if (!form.ndpaConsent) {
      setErrorMsg('Please confirm NDPA consent so Sprout can process records you submit.');
      return;
    }

    setSaving(true);
    try {
      await onSubmitAssessment(form, isNewMode);
      setSuccessMsg(
        isNewMode
          ? 'Business profile created and personalised roadmap generated.'
          : 'Profile updated and personalised roadmap refreshed.'
      );
      if (!isNewMode) setActiveTab('roadmap');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save assessment.');
    } finally {
      setSaving(false);
    }
  };

  const handleSeedSample = async () => {
    if (!onLoadSampleBusiness) return;
    setErrorMsg(null);
    setSeedingSample(true);
    try {
      await onLoadSampleBusiness();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not load sample SME.');
    } finally {
      setSeedingSample(false);
    }
  };

  const openActionItems = actionItems.filter((a) => !a.done);
  const completedCount = actionItems.filter((a) => a.done).length;

  const handleDragStart = (e: DragEvent<HTMLLIElement>, itemId: string) => {
    setDraggedId(itemId);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', itemId);
  };

  const handleDragOver = (e: DragEvent<HTMLLIElement>, targetId: string) => {
    if (!draggedId || draggedId === targetId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverId !== targetId) {
      setDragOverId(targetId);
    }
  };

  const handleDrop = async (e: DragEvent<HTMLLIElement>, targetId: string) => {
    e.preventDefault();
    const sourceId = draggedId || e.dataTransfer.getData('text/plain');
    setDraggedId(null);
    setDragOverId(null);
    if (!sourceId || sourceId === targetId || !onReorderAction) return;
    try {
      await onReorderAction(sourceId, targetId);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not reorder roadmap.');
    }
  };

  const handleDragEnd = () => {
    setDraggedId(null);
    setDragOverId(null);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {isNewMode ? 'Business Check-in' : 'Check-in & Roadmap'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Spot gaps across registration, tax, records, contracts, and ops.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isNewMode && onLoadSampleBusiness && (
            <button
              type="button"
              onClick={handleSeedSample}
              disabled={seedingSample}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 px-3.5 py-2 transition-colors whitespace-nowrap disabled:opacity-60"
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
              {seedingSample ? 'Loading sample...' : 'Load sample Lagos SME'}
            </button>
          )}
          {creatingNew && onCancelNew && (
            <button
              type="button"
              onClick={onCancelNew}
              className="min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 px-3.5 py-2"
            >
              Cancel
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80"
          role="tablist"
          aria-label="Roadmap and check-in views"
        >
          {!isNewMode && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'roadmap'}
              onClick={() => setActiveTab('roadmap')}
              className={`min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                activeTab === 'roadmap'
                  ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
              Prioritised Roadmap ({completedCount}/{actionItems.length})
            </button>
          )}
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'checkin'}
            onClick={() => setActiveTab('checkin')}
            className={`min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              activeTab === 'checkin'
                ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-2xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <MessageSquareText className="w-3.5 h-3.5" aria-hidden="true" />
            Business Check-in
          </button>
        </div>

        {onNavigate && (
          <button
            type="button"
            onClick={() => onNavigate('compliance')}
            className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 px-3 py-1.5 whitespace-nowrap"
          >
            <BookOpenCheck className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
            Open CAC &amp; Tax Compliance Guide
          </button>
        )}
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-lg border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-2.5 text-xs text-emerald-800 dark:text-emerald-300"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* TAB 1: Prioritised Roadmap */}
      {activeTab === 'roadmap' && !isNewMode && (
        <section
          aria-labelledby="gap-plan-heading"
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden"
        >
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <h2
                id="gap-plan-heading"
                className="font-display text-base font-semibold text-slate-900 dark:text-slate-100"
              >
                Priority Roadmap
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Drag rows to reorder priorities
              </span>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('checkin')}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
            >
              Edit profile
            </button>
          </div>

          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {actionItems.map((item) => {
              const openIdx = openActionItems.findIndex((a) => a.id === item.id);
              const isDragging = draggedId === item.id;
              const isDragTarget = dragOverId === item.id && draggedId !== item.id;

              return (
                <li
                  key={item.id}
                  draggable={!item.done && Boolean(onReorderAction)}
                  onDragStart={(e) => handleDragStart(e, item.id)}
                  onDragOver={(e) => handleDragOver(e, item.id)}
                  onDrop={(e) => void handleDrop(e, item.id)}
                  onDragEnd={handleDragEnd}
                  className={`px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3 transition-colors ${
                    item.done ? 'bg-slate-50/60 dark:bg-slate-900/30' : ''
                  } ${isDragging ? 'opacity-50 bg-blue-50/40 dark:bg-blue-950/20' : ''} ${
                    isDragTarget
                      ? 'border-t-2 border-t-blue-600 bg-blue-50/50 dark:bg-blue-950/30'
                      : ''
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    {!item.done && onReorderAction && (
                      <span
                        title="Drag to reorder"
                        aria-hidden="true"
                        className="mt-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-grab active:cursor-grabbing shrink-0"
                      >
                        <GripVertical className="w-4 h-4" />
                      </span>
                    )}

                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={item.done}
                      aria-label={`Mark "${item.title}" as ${item.done ? 'incomplete' : 'completed'}`}
                      onClick={() => void onToggleAction(item.id, !item.done)}
                      className={`mt-0.5 h-5 w-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                        item.done
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:border-blue-500'
                      }`}
                    >
                      {item.done && <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />}
                    </button>

                    <div className="min-w-0 space-y-1">
                      <p
                        className={`text-sm font-medium ${
                          item.done
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {item.title}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        {item.whyItMatters}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {item.category} ·{' '}
                        <span className="font-mono">
                          {item.estimatedCostNgn === 0 ? 'Free' : formatNaira(item.estimatedCostNgn)}
                        </span>{' '}
                        · {item.estimatedTime}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 pl-7 sm:pl-0">
                    {item.done ? (
                      <span className="font-mono text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                        Completed
                      </span>
                    ) : (
                      <>
                        {onMoveActionStep && (
                          <div className="inline-flex items-center gap-0.5">
                            <button
                              type="button"
                              disabled={openIdx <= 0}
                              onClick={() => void onMoveActionStep(item.id, 'up')}
                              aria-label={`Move "${item.title}" up`}
                              className="min-h-[30px] min-w-[30px] flex items-center justify-center rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white disabled:opacity-35"
                            >
                              <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              disabled={openIdx === -1 || openIdx >= openActionItems.length - 1}
                              onClick={() => void onMoveActionStep(item.id, 'down')}
                              aria-label={`Move "${item.title}" down`}
                              className="min-h-[30px] min-w-[30px] flex items-center justify-center rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white disabled:opacity-35"
                            >
                              <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        )}

                        {onChangeActionPriority ? (
                          <select
                            aria-label={`Priority for "${item.title}"`}
                            value={item.priority}
                            onChange={(e) =>
                              void onChangeActionPriority(
                                item.id,
                                Number(e.target.value) as 1 | 2 | 3
                              )
                            }
                            className="min-h-[30px] rounded border border-slate-200 dark:border-slate-700 bg-[#FAFAFB] dark:bg-[#0B0F19] px-2 py-0.5 font-mono text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600 tabular-nums"
                          >
                            <option value={1}>Priority 1</option>
                            <option value={2}>Priority 2</option>
                            <option value={3}>Priority 3</option>
                          </select>
                        ) : (
                          <span className="font-mono text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                            Priority {item.priority}
                          </span>
                        )}
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* TAB 2: Conversational Check-in & Profile Form */}
      {activeTab === 'checkin' && (
        <div className="space-y-6">
          {/* Plain-language AI Copilot Check-in */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4">
            <div className="space-y-1">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Describe your business (optional)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Sprout pre-fills the form below from a quick summary.
              </p>
            </div>

            <div className="space-y-2.5">
              <label htmlFor="conversational-checkin-input" className="sr-only">
                Describe your business in plain language
              </label>
              <textarea
                id="conversational-checkin-input"
                rows={2}
                value={conversationInput}
                onChange={(e) => setConversationInput(e.target.value)}
                placeholder="e.g. Skincare startup in Yaba making ₦600k/mo on OPay, CAC Business Name, no TIN yet..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-[#FAFAFB] dark:bg-[#0B0F19] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setConversationInput(
                      'We are an early-stage food & logistics startup in Lekki doing about ₦1.8M monthly through Moniepoint and bank transfers. We have a CAC Business Name and dedicated bank account, no TIN or formal supplier contracts yet, and want to raise seed capital or BOI equipment finance.'
                    )
                  }
                  className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Insert sample founder story
                </button>
                <button
                  type="button"
                  disabled={analyzingConversation || !conversationInput.trim()}
                  onClick={() => void handleAnalyzeConversation()}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100 px-3.5 py-2 whitespace-nowrap disabled:opacity-60"
                >
                  <Sparkles className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
                  {analyzingConversation ? 'Analyzing with AI Copilot...' : 'Pre-fill profile with AI Copilot'}
                </button>
              </div>
            </div>

            {aiReflection && (
              <div className="rounded-lg border border-blue-200 dark:border-blue-900/70 bg-blue-50/40 dark:bg-blue-950/20 p-4 space-y-2 text-xs">
                <p className="font-medium text-slate-900 dark:text-slate-100">
                  {aiReflection.summary}
                </p>
                {aiReflection.gaps.length > 0 && (
                  <p className="text-slate-600 dark:text-slate-300">
                    Key gaps spotted: {aiReflection.gaps.join(' · ')}
                  </p>
                )}
              </div>
            )}
          </section>

          {/* Structured Check-in Form */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-5"
          >
            {/* Stage Selector Cards */}
            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
                Which best describes your stage right now?
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(
                  [
                    [
                      'informal_trader',
                      'Micro / Informal Trade',
                      'Selling via WhatsApp, market stall, or POS',
                    ],
                    [
                      'registered_sme',
                      'Growing SME',
                      'Established shop, service, or factory team',
                    ],
                    [
                      'growth_startup',
                      'Early-Stage Startup',
                      'Scaling product aiming for grants or equity',
                    ],
                  ] as Array<[BusinessStage, string, string]>
                ).map(([stageId, title, desc]) => {
                  const selected = form.businessStage === stageId;
                  return (
                    <button
                      key={stageId}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, businessStage: stageId }))}
                      className={`rounded-lg border p-3.5 text-left transition-colors ${
                        selected
                          ? 'border-blue-600 bg-blue-50/60 dark:bg-blue-950/30'
                          : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-1">
                <label
                  htmlFor="biz-name"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1.5"
                >
                  Business or trading name
                </label>
                <input
                  id="biz-name"
                  type="text"
                  maxLength={BUSINESS_NAME_MAX_LENGTH}
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Amina's Adire & Fabrics"
                  className="w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label
                  htmlFor="biz-sector"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1.5"
                >
                  Sector
                </label>
                <select
                  id="biz-sector"
                  value={form.sector}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, sector: e.target.value.slice(0, SECTOR_MAX_LENGTH) }))
                  }
                  className="w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="Retail & Textiles">Retail &amp; Textiles</option>
                  <option value="Food & Hospitality">Food &amp; Hospitality</option>
                  <option value="Services & Consulting">Services &amp; Consulting</option>
                  <option value="Technology & Digital">Technology &amp; Digital</option>
                  <option value="Light Manufacturing">Light Manufacturing</option>
                  <option value="Agric & Logistics">Agric &amp; Logistics</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="biz-location"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1.5"
                >
                  City &amp; State
                </label>
                <input
                  id="biz-location"
                  type="text"
                  maxLength={LOCATION_MAX_LENGTH}
                  value={form.location}
                  onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                  placeholder="e.g. Surulere, Lagos"
                  className="w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label
                  htmlFor="biz-legal"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1.5"
                >
                  CAC Registration
                </label>
                <select
                  id="biz-legal"
                  value={form.legalStructure}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, legalStructure: e.target.value as LegalStructure }))
                  }
                  className="w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="informal">Not yet registered</option>
                  <option value="cac_business_name">CAC Business Name</option>
                  <option value="cac_ltd">CAC Limited Liability (Ltd)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="biz-records"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1.5"
                >
                  Current record method
                </label>
                <select
                  id="biz-records"
                  value={form.recordKeepingMethod}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      recordKeepingMethod: e.target.value as RecordKeepingMethod,
                    }))
                  }
                  className="w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="whatsapp_alerts">WhatsApp / Bank Alerts</option>
                  <option value="pos_slips">POS Terminal Slips</option>
                  <option value="notebooks">Paper Notebooks</option>
                  <option value="spreadsheets">Spreadsheets</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="biz-revenue"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1.5"
                >
                  Monthly turnover
                </label>
                <select
                  id="biz-revenue"
                  value={form.monthlyRevenueBand}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      monthlyRevenueBand: e.target.value as MonthlyRevenueBand,
                    }))
                  }
                  className="w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="under_250k">Under ₦250,000</option>
                  <option value="250k_1m">₦250,000 – ₦1,000,000</option>
                  <option value="1m_5m">₦1,000,000 – ₦5,000,000</option>
                  <option value="over_5m">Above ₦5,000,000</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="biz-goal"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1.5"
                >
                  Primary funding goal
                </label>
                <select
                  id="biz-goal"
                  value={form.fundingGoal}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, fundingGoal: e.target.value as FundingGoal }))
                  }
                  className="w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="working_capital">Working Capital Loan</option>
                  <option value="inventory">Inventory / Stock Expansion</option>
                  <option value="equipment">Equipment Purchase</option>
                  <option value="contract_readiness">Corporate / Grant Readiness</option>
                  <option value="seed_investment">Angel / Seed Investment</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <label className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-200 cursor-pointer min-h-[40px]">
                <input
                  type="checkbox"
                  checked={form.hasTin}
                  onChange={(e) => setForm((f) => ({ ...f, hasTin: e.target.checked }))}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                />
                <span>Active FIRS Tax ID (TIN)</span>
              </label>

              <label className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-200 cursor-pointer min-h-[40px]">
                <input
                  type="checkbox"
                  checked={form.hasBankAccount}
                  onChange={(e) => setForm((f) => ({ ...f, hasBankAccount: e.target.checked }))}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                />
                <span>Dedicated business bank account</span>
              </label>

              <label className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-200 cursor-pointer min-h-[40px]">
                <input
                  type="checkbox"
                  checked={form.hasContracts}
                  onChange={(e) => setForm((f) => ({ ...f, hasContracts: e.target.checked }))}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                />
                <span>Written client or supplier contracts</span>
              </label>

              <label className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-200 cursor-pointer min-h-[40px]">
                <input
                  type="checkbox"
                  checked={form.hasOperationsDocs}
                  onChange={(e) => setForm((f) => ({ ...f, hasOperationsDocs: e.target.checked }))}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                />
                <span>Documented inventory or staff SOPs</span>
              </label>
            </div>

            <label className="flex items-start gap-3 text-xs text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={form.ndpaConsent}
                onChange={(e) => setForm((f) => ({ ...f, ndpaConsent: e.target.checked }))}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
              />
              <span>
                Under NDPA, I consent to Sprout processing only the alerts, receipts, and records I submit.
              </span>
            </label>

            <div className="flex items-center justify-end">
              <button
                type="submit"
                disabled={saving}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-5 py-2.5 transition-colors whitespace-nowrap disabled:opacity-60"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                {saving
                  ? 'Saving...'
                  : isNewMode
                    ? 'Generate Roadmap & Create Business'
                    : 'Save Profile & Update Roadmap'}
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
}
