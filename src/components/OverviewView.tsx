import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  CheckSquare,
  CircleDashed,
  ClipboardCheck,
  FileText,
  Handshake,
  MessageSquareText,
  Plus,
  ReceiptText,
  Trash2,
} from 'lucide-react';
import { formatBusinessStage, formatLegalStructure, formatNaira } from '../lib/sproutEngine';
import {
  DAILY_TASK_MAX_LENGTH,
  type BankabilityAction,
  type DailyTask,
  type DailyTaskCategory,
  type FinancialSummary,
  type LedgerTransaction,
  type SmeBusiness,
  type WorkspaceSection,
} from '../types/sprout';

interface OverviewViewProps {
  business: SmeBusiness;
  nextTip: string;
  summary: FinancialSummary;
  actionItems: BankabilityAction[];
  dailyTasks: DailyTask[];
  transactions: LedgerTransaction[];
  documentsCount: number;
  onNavigate: (section: WorkspaceSection) => void;
  onToggleAction: (itemId: string, nextDone: boolean) => Promise<void>;
  onAddDailyTask: (input: {
    title: string;
    dueLabel: string;
    category: DailyTaskCategory;
  }) => Promise<void>;
  onToggleDailyTask: (taskId: string, nextDone: boolean) => Promise<void>;
  onDeleteDailyTask: (taskId: string) => Promise<void>;
  hasSavedBusiness?: boolean;
}

export function OverviewView({
  business,
  nextTip,
  summary,
  actionItems,
  dailyTasks,
  transactions,
  documentsCount,
  onNavigate,
  onToggleAction,
  onAddDailyTask,
  onToggleDailyTask,
  onDeleteDailyTask,
  hasSavedBusiness = true,
}: OverviewViewProps) {
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskCategory, setNewTaskCategory] = useState<DailyTaskCategory>('records');
  const [addingTask, setAddingTask] = useState(false);
  const [taskError, setTaskError] = useState<string | null>(null);

  const openActions = actionItems.filter((a) => !a.done).slice(0, 3);
  const completedActionsCount = actionItems.filter((a) => a.done).length;
  const recentTxs = transactions.slice(0, 4);
  const pendingDailyCount = dailyTasks.filter((t) => !t.done).length;

  const foundations = [
    {
      label: 'CAC Registration',
      ready: business.legalStructure !== 'informal',
      detail: formatLegalStructure(business.legalStructure),
      section: 'compliance' as WorkspaceSection,
    },
    {
      label: 'FIRS Tax ID (TIN)',
      ready: business.hasTin,
      detail: business.hasTin ? 'Active' : 'Missing',
      section: 'compliance' as WorkspaceSection,
    },
    {
      label: 'Business Account',
      ready: business.hasBankAccount,
      detail: business.hasBankAccount ? 'Separated' : 'Still mixed',
      section: 'assessment' as WorkspaceSection,
    },
    {
      label: 'Verified Records',
      ready: summary.verifiedCount >= 4,
      detail: `${summary.verifiedCount} verified entries`,
      section: 'ledger' as WorkspaceSection,
    },
    {
      label: 'Docs & Contracts',
      ready: Boolean(business.hasContracts) || documentsCount > 0,
      detail: `${documentsCount} saved ${documentsCount === 1 ? 'draft' : 'drafts'}`,
      section: 'docs' as WorkspaceSection,
    },
  ];
  const readyCount = foundations.filter((f) => f.ready).length;

  const handleCreateTask = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newTaskTitle.trim();
    if (!trimmed || addingTask) return;
    setTaskError(null);
    setAddingTask(true);
    try {
      await onAddDailyTask({
        title: trimmed,
        dueLabel: 'Today',
        category: newTaskCategory,
      });
      setNewTaskTitle('');
    } catch (err) {
      setTaskError(err instanceof Error ? err.message : 'Could not add task.');
    } finally {
      setAddingTask(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {formatBusinessStage(business.businessStage ?? 'registered_sme')} · {business.sector} · {business.location}
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {business.name}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('ledger')}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium px-3.5 py-2 transition-colors whitespace-nowrap"
          >
            <ReceiptText className="w-3.5 h-3.5" aria-hidden="true" />
            Log transfer alert
          </button>
        </div>
      </div>

      {/* Foundation Readiness Checklist & Next Step */}
      <section
        aria-labelledby="foundations-heading"
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="space-y-1">
            <h2
              id="foundations-heading"
              className="font-display text-base font-semibold text-slate-900 dark:text-slate-100"
            >
              Business Foundations
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              Next: {nextTip}
            </p>
          </div>
          <div className="sm:text-right shrink-0">
            <p className="font-mono text-sm font-semibold text-blue-600 dark:text-blue-400 tabular-nums">
              {readyCount}/{foundations.length} ready
            </p>
            {actionItems.length > 0 && (
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {completedActionsCount}/{actionItems.length} roadmap done
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          {foundations.map((f) => (
            <button
              key={f.label}
              type="button"
              onClick={() => onNavigate(f.section)}
              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-[#FAFAFB] dark:bg-[#0B0F19] hover:border-blue-400 dark:hover:border-blue-600 p-3 text-left transition-colors space-y-1"
            >
              <div className="flex items-center gap-1.5">
                {f.ready ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                ) : (
                  <CircleDashed className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
                )}
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {f.label}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate pl-5">
                {f.detail}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Today's Daily Tasks */}
      <section
        aria-labelledby="daily-tasks-heading"
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <h2
              id="daily-tasks-heading"
              className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100"
            >
              Today&apos;s Business Tasks
            </h2>
          </div>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            {pendingDailyCount} open
          </span>
        </div>

        <form
          onSubmit={handleCreateTask}
          className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 bg-[#FAFAFB] dark:bg-[#0B0F19] flex flex-col sm:flex-row gap-2.5"
          noValidate
        >
          <label htmlFor="new-daily-task" className="sr-only">
            Add a daily business task
          </label>
          <input
            id="new-daily-task"
            type="text"
            maxLength={DAILY_TASK_MAX_LENGTH}
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
            placeholder="Add a task for today..."
            className="flex-1 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <div className="flex items-center gap-2">
            <select
              aria-label="Task category"
              value={newTaskCategory}
              onChange={(e) => setNewTaskCategory(e.target.value as DailyTaskCategory)}
              className="min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="records">Records</option>
              <option value="sales">Sales</option>
              <option value="compliance">Compliance</option>
              <option value="operations">Operations</option>
            </select>
            <button
              type="submit"
              disabled={addingTask || !newTaskTitle.trim()}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium px-3.5 py-2 whitespace-nowrap disabled:opacity-60"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add task
            </button>
          </div>
        </form>

        {taskError && (
          <p className="px-5 py-2 text-xs text-red-600 dark:text-red-400" role="alert">
            {taskError}
          </p>
        )}

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {dailyTasks.length === 0 ? (
            <p className="px-5 py-5 text-sm text-slate-500 dark:text-slate-400">
              No daily tasks yet. Add one above.
            </p>
          ) : (
            dailyTasks.map((task) => (
              <div
                key={task.id}
                className="px-5 py-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={task.done}
                    aria-label={`Mark "${task.title}" as ${task.done ? 'incomplete' : 'completed'}`}
                    onClick={() => void onToggleDailyTask(task.id, !task.done)}
                    className={`mt-0.5 h-5 w-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                      task.done
                        ? 'bg-blue-600 border-blue-600 text-white'
                        : 'border-slate-300 dark:border-slate-600 hover:border-blue-600'
                    }`}
                  >
                    {task.done && <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />}
                  </button>
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-medium ${
                        task.done
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      {task.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {task.dueLabel} · {task.category}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void onDeleteDailyTask(task.id)}
                  aria-label={`Delete task "${task.title}"`}
                  className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 shrink-0"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Financial Snapshot */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-px rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-200 dark:bg-slate-800 tabular-nums">
        <div className="bg-white dark:bg-[#111827] p-5 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">Logged Inflows</p>
          <p className="font-mono text-2xl font-bold text-emerald-700 dark:text-emerald-400">
            {formatNaira(summary.totalInflowNgn)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {summary.verifiedCount} verified · {summary.unverifiedCount} unverified
          </p>
        </div>

        <div className="bg-white dark:bg-[#111827] p-5 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">Logged Outflows</p>
          <p className="font-mono text-2xl font-bold text-slate-900 dark:text-slate-100">
            {formatNaira(summary.totalOutflowNgn)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Across {summary.activeDaysCount} active {summary.activeDaysCount === 1 ? 'day' : 'days'}
          </p>
        </div>

        <div className="bg-white dark:bg-[#111827] p-5 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">Net Operating Cash Flow</p>
          <p className="font-mono text-2xl font-bold text-blue-600 dark:text-blue-400">
            {formatNaira(summary.netCashflowNgn)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Operating margin {summary.profitMarginPct}%
          </p>
        </div>
      </section>

      {/* Priority Fixes & Recent Ledger Split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Top priority fixes
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('assessment')}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
            >
              View roadmap
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 flex-1">
            {openActions.length === 0 ? (
              <div className="p-6 space-y-2 text-sm text-slate-500 dark:text-slate-400">
                {hasSavedBusiness ? (
                  <p>All roadmap items are marked complete.</p>
                ) : (
                  <>
                    <p>
                      Complete your 2-minute check-in or load the sample Lagos SME to generate your personalised priority fixes.
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigate('assessment')}
                      className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                    >
                      Start 2-min check-in
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </>
                )}
              </div>
            ) : (
              openActions.map((item) => (
                <div key={item.id} className="px-5 py-3.5 flex items-start gap-3">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={item.done}
                    aria-label={`Mark "${item.title}" as done`}
                    onClick={() => void onToggleAction(item.id, !item.done)}
                    className="mt-0.5 h-5 w-5 rounded border border-slate-300 dark:border-slate-600 flex items-center justify-center shrink-0 hover:border-blue-600"
                  >
                    {item.done && <Check className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                      {item.title}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      Priority {item.priority} · {item.estimatedCostNgn === 0 ? 'Free' : formatNaira(item.estimatedCostNgn)} · {item.estimatedTime}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MessageSquareText className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Recent ledger entries
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('ledger')}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
            >
              Open ledger
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 flex-1">
            {recentTxs.length === 0 ? (
              <div className="p-6 text-sm text-slate-500 dark:text-slate-400">
                No transactions logged yet. Paste a WhatsApp transfer alert in Bookkeeping.
              </div>
            ) : (
              recentTxs.map((tx) => (
                <div key={tx.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-800 dark:text-slate-100 truncate">
                      {tx.counterparty}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {tx.date} · {tx.category} · {tx.verified ? 'Verified' : 'Unverified'}
                    </p>
                  </div>
                  <span
                    className={`font-mono text-sm font-semibold tabular-nums shrink-0 ${
                      tx.type === 'inflow'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {tx.type === 'inflow' ? '+' : '-'}
                    {formatNaira(tx.amountNgn)}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Quick Action Bar for Docs & Vetted Pros */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('docs')}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] hover:border-blue-400 dark:hover:border-blue-600 p-4 text-left flex items-center justify-between gap-4 transition-colors"
        >
          <div className="space-y-0.5">
            <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
              Docs &amp; Templates
            </p>
            <p className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Draft plans, models &amp; contracts
            </p>
          </div>
          <FileText className="w-5 h-5 text-slate-400 shrink-0" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('experts')}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] hover:border-blue-400 dark:hover:border-blue-600 p-4 text-left flex items-center justify-between gap-4 transition-colors"
        >
          <div className="space-y-0.5">
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              Vetted Experts · From ₦15,000
            </p>
            <p className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Book accountants, tax pros &amp; lawyers
            </p>
          </div>
          <Handshake className="w-5 h-5 text-slate-400 shrink-0" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
