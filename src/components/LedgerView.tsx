import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  FileUp,
  MessageSquarePlus,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { extractTransactionsWithAI } from '../lib/sproutApi';
import {
  formatNaira,
  parseWhatsAppAlertDeterministic,
} from '../lib/sproutEngine';
import {
  TX_COUNTERPARTY_MAX_LENGTH,
  TX_DESCRIPTION_MAX_LENGTH,
  type FinancialSummary,
  type LedgerTransaction,
  type TransactionSource,
  type TransactionType,
} from '../types/sprout';

interface LedgerViewProps {
  transactions: LedgerTransaction[];
  summary: FinancialSummary;
  onAddTransaction: (tx: {
    date: string;
    type: TransactionType;
    amountNgn: number;
    category: string;
    counterparty: string;
    description: string;
    source: TransactionSource;
    verified: boolean;
  }) => Promise<void>;
  onToggleVerified: (txId: string, verified: boolean) => Promise<void>;
  onDeleteTransaction: (txId: string) => Promise<void>;
}

const CATEGORIES = [
  'Sales & Transfers',
  'Inventory & Stock',
  'Logistics & Fuel',
  'Rent & Utilities',
  'Staff & Wages',
  'Taxes & Levies',
  'Other',
];

const SAMPLE_WHATSAPP_ALERT =
  'Credit Alert! Acct: 012***489 Amt: NGN48,500.00 Desc: TRF/ADIRE WHOLESALE/CHIDINMA OKAFOR Date: 2026-12-10 Bal: NGN312,400.00';

export function LedgerView({
  transactions,
  summary,
  onAddTransaction,
  onToggleVerified,
  onDeleteTransaction,
}: LedgerViewProps) {
  const [captureTab, setCaptureTab] = useState<'whatsapp' | 'receipt' | 'manual'>('whatsapp');

  // WhatsApp Alert state
  const [alertText, setAlertText] = useState('');
  const [parsingAlert, setParsingAlert] = useState(false);

  // Receipt OCR state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [extractingImage, setExtractingImage] = useState(false);

  // Manual Entry state
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [type, setType] = useState<TransactionType>('inflow');
  const [amountInput, setAmountInput] = useState('');
  const [category, setCategory] = useState('Sales & Transfers');
  const [counterparty, setCounterparty] = useState('');
  const [description, setDescription] = useState('');
  const [savingManual, setSavingManual] = useState(false);

  // Ledger filtering
  const [filterType, setFilterType] = useState<'all' | 'inflow' | 'outflow' | 'unverified'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Feedback
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (filterType === 'inflow' && tx.type !== 'inflow') return false;
      if (filterType === 'outflow' && tx.type !== 'outflow') return false;
      if (filterType === 'unverified' && tx.verified) return false;
      if (!q) return true;
      return (
        tx.counterparty.toLowerCase().includes(q) ||
        tx.description.toLowerCase().includes(q) ||
        tx.category.toLowerCase().includes(q)
      );
    });
  }, [transactions, filterType, searchQuery]);

  const handleRuleParseAlert = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    const candidate = parseWhatsAppAlertDeterministic(alertText);
    if (!candidate) {
      setErrorMsg(
        'Could not detect a valid Naira amount in that message. Try including NGN or ₦ (or use AI Extract).'
      );
      return;
    }

    setParsingAlert(true);
    try {
      await onAddTransaction({
        ...candidate,
        verified: true,
      });
      setAlertText('');
      setStatusMsg(
        `Logged ${candidate.type === 'inflow' ? 'inflow' : 'outflow'} of ${formatNaira(candidate.amountNgn)} from ${candidate.counterparty}.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to log transaction.');
    } finally {
      setParsingAlert(false);
    }
  };

  const handleAiParseAlert = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    if (!alertText.trim()) {
      setErrorMsg('Paste a WhatsApp transfer alert or sales note first.');
      return;
    }

    setParsingAlert(true);
    try {
      const res = await extractTransactionsWithAI({ rawText: alertText });
      if (res.transactions.length === 0) {
        setErrorMsg('Sprout AI did not find any Naira transaction in that text.');
        return;
      }
      for (const item of res.transactions) {
        await onAddTransaction({
          date: item.date || new Date().toISOString().slice(0, 10),
          type: item.type === 'outflow' ? 'outflow' : 'inflow',
          amountNgn: Number(item.amountNgn),
          category: item.category || 'Sales & Transfers',
          counterparty: item.counterparty || 'Transfer',
          description: item.description || alertText.slice(0, TX_DESCRIPTION_MAX_LENGTH),
          source: item.source || 'whatsapp_alert',
          verified: true,
        });
      }
      setAlertText('');
      setStatusMsg(
        `Sprout AI extracted and logged ${res.transactions.length} ${res.transactions.length === 1 ? 'entry' : 'entries'}.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'AI extraction failed.');
    } finally {
      setParsingAlert(false);
    }
  };

  const handleReceiptFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setStatusMsg(null);

    if (file.size > 4 * 1024 * 1024) {
      setErrorMsg('Please upload an image under 4 MB.');
      return;
    }

    setExtractingImage(true);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = String(reader.result ?? '');
          const commaIdx = result.indexOf(',');
          resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
        };
        reader.onerror = () => reject(new Error('Could not read file.'));
        reader.readAsDataURL(file);
      });

      const res = await extractTransactionsWithAI({
        imageBase64: base64,
        imageMimeType: file.type || 'image/jpeg',
      });

      if (res.transactions.length === 0) {
        setErrorMsg('No legible transactions found in that screenshot.');
        return;
      }

      for (const item of res.transactions) {
        await onAddTransaction({
          date: item.date || new Date().toISOString().slice(0, 10),
          type: item.type === 'outflow' ? 'outflow' : 'inflow',
          amountNgn: Number(item.amountNgn),
          category: item.category || 'Sales & Transfers',
          counterparty: item.counterparty || 'Receipt Merchant',
          description: item.description || `Extracted from ${file.name}`,
          source: item.source || 'receipt_ocr',
          verified: true,
        });
      }
      setStatusMsg(
        `Extracted and logged ${res.transactions.length} ${res.transactions.length === 1 ? 'transaction' : 'transactions'} from ${file.name}.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'OCR extraction failed.');
    } finally {
      setExtractingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleManualSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);

    const parsedAmount = Number(amountInput.replace(/,/g, '').trim());
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setErrorMsg('Enter a valid amount in Naira.');
      return;
    }
    if (!counterparty.trim()) {
      setErrorMsg('Enter customer or supplier name.');
      return;
    }
    if (!description.trim()) {
      setErrorMsg('Enter a short description.');
      return;
    }

    setSavingManual(true);
    try {
      await onAddTransaction({
        date,
        type,
        amountNgn: parsedAmount,
        category,
        counterparty: counterparty.trim(),
        description: description.trim(),
        source: 'manual',
        verified: false,
      });
      setAmountInput('');
      setCounterparty('');
      setDescription('');
      setStatusMsg('Manual entry added to your ledger.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save entry.');
    } finally {
      setSavingManual(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-6">
      <div className="pb-5 border-b border-slate-200 dark:border-slate-800">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Bookkeeping &amp; Ledger
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Log WhatsApp alerts, receipt images, or manual entries.
        </p>
      </div>

      {/* Capture Card */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6 space-y-4">
        <div
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80"
          role="tablist"
          aria-label="Log transaction method"
        >
          <button
            type="button"
            role="tab"
            aria-selected={captureTab === 'whatsapp'}
            onClick={() => {
              setCaptureTab('whatsapp');
              setErrorMsg(null);
            }}
            className={`min-h-[36px] px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              captureTab === 'whatsapp'
                ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-2xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            WhatsApp / Bank Alert
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={captureTab === 'receipt'}
            onClick={() => {
              setCaptureTab('receipt');
              setErrorMsg(null);
            }}
            className={`min-h-[36px] px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              captureTab === 'receipt'
                ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-2xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Receipt / Statement OCR
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={captureTab === 'manual'}
            onClick={() => {
              setCaptureTab('manual');
              setErrorMsg(null);
            }}
            className={`min-h-[36px] px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              captureTab === 'manual'
                ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-2xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Manual Entry
          </button>
        </div>

        {captureTab === 'whatsapp' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="whatsapp-alert-input"
                className="text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                Paste transfer alert or WhatsApp sales note
              </label>
              <button
                type="button"
                onClick={() => setAlertText(SAMPLE_WHATSAPP_ALERT)}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
              >
                Insert sample GTBank alert
              </button>
            </div>
            <textarea
              id="whatsapp-alert-input"
              rows={3}
              value={alertText}
              onChange={(e) => setAlertText(e.target.value)}
              placeholder="e.g. Credit Alert! Acct: 012***489 Amt: NGN48,500.00 Desc: TRF/ADIRE WHOLESALE/CHIDINMA OKAFOR..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => void handleRuleParseAlert()}
                disabled={parsingAlert}
                className="min-h-[42px] inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium px-4 py-2 transition-colors whitespace-nowrap disabled:opacity-60"
              >
                <MessageSquarePlus className="w-3.5 h-3.5" aria-hidden="true" />
                {parsingAlert ? 'Logging...' : 'Extract & Log Alert'}
              </button>
              <button
                type="button"
                onClick={() => void handleAiParseAlert()}
                disabled={parsingAlert}
                className="min-h-[42px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 px-4 py-2 transition-colors whitespace-nowrap disabled:opacity-60"
              >
                <Sparkles className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
                Parse Multi-Line with Sprout AI
              </button>
            </div>
          </div>
        )}

        {captureTab === 'receipt' && (
          <div className="space-y-3">
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Upload a POS receipt, invoice, or bank alert screenshot to extract entries.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <input
                ref={fileInputRef}
                id="receipt-upload"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => void handleReceiptFileChange(e)}
                className="sr-only"
              />
              <label
                htmlFor="receipt-upload"
                className={`min-h-[44px] inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium px-4 py-2.5 cursor-pointer transition-colors ${
                  extractingImage ? 'opacity-60 pointer-events-none' : ''
                }`}
              >
                <FileUp className="w-4 h-4" aria-hidden="true" />
                {extractingImage ? 'Extracting transactions...' : 'Upload receipt or statement screenshot'}
              </label>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                PNG, JPG, or WebP up to 4 MB
              </span>
            </div>
          </div>
        )}

        {captureTab === 'manual' && (
          <form onSubmit={handleManualSubmit} noValidate className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label htmlFor="tx-date" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Date
                </label>
                <input
                  id="tx-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label htmlFor="tx-type" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Type
                </label>
                <select
                  id="tx-type"
                  value={type}
                  onChange={(e) => setType(e.target.value as TransactionType)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100"
                >
                  <option value="inflow">Inflow (Sale / Transfer)</option>
                  <option value="outflow">Outflow (Expense / Stock)</option>
                </select>
              </div>
              <div>
                <label htmlFor="tx-amount" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Amount (₦)
                </label>
                <input
                  id="tx-amount"
                  type="text"
                  inputMode="decimal"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  placeholder="25000"
                  className="w-full min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm font-mono text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label htmlFor="tx-cat" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Category
                </label>
                <select
                  id="tx-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="tx-party" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Customer or Supplier
                </label>
                <input
                  id="tx-party"
                  type="text"
                  maxLength={TX_COUNTERPARTY_MAX_LENGTH}
                  value={counterparty}
                  onChange={(e) => setCounterparty(e.target.value)}
                  placeholder="e.g. Balogun Fabric Hub"
                  className="w-full min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="sm:col-span-2 flex flex-col sm:flex-row sm:items-end gap-2.5">
                <div className="flex-1">
                  <label htmlFor="tx-desc" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Description
                  </label>
                  <input
                    id="tx-desc"
                    type="text"
                    maxLength={TX_DESCRIPTION_MAX_LENGTH}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="e.g. Cash sale of 5 yards ankara print"
                    className="w-full min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingManual}
                  className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium px-4 py-2 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  {savingManual ? 'Adding...' : 'Add Entry'}
                </button>
              </div>
            </div>
          </form>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}
        {statusMsg && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-lg border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-2.5 text-xs text-emerald-800 dark:text-emerald-300"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{statusMsg}</span>
          </div>
        )}
      </section>

      {/* Financial Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-200 dark:bg-slate-800 tabular-nums">
        <div className="bg-white dark:bg-[#111827] p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Inflows</p>
          <p className="mt-1 font-mono text-lg font-bold text-emerald-700 dark:text-emerald-400">
            {formatNaira(summary.totalInflowNgn)}
          </p>
        </div>
        <div className="bg-white dark:bg-[#111827] p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Outflows</p>
          <p className="mt-1 font-mono text-lg font-bold text-slate-900 dark:text-slate-100">
            {formatNaira(summary.totalOutflowNgn)}
          </p>
        </div>
        <div className="bg-white dark:bg-[#111827] p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Net Cash Flow</p>
          <p className="mt-1 font-mono text-lg font-bold text-blue-600 dark:text-blue-400">
            {formatNaira(summary.netCashflowNgn)}
          </p>
        </div>
        <div className="bg-white dark:bg-[#111827] p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Verified Entries</p>
          <p className="mt-1 font-mono text-lg font-bold text-slate-900 dark:text-slate-100">
            {summary.verifiedCount}/{transactions.length}
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 self-start"
          role="tablist"
          aria-label="Filter transactions"
        >
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'inflow', label: 'Inflows' },
              { id: 'outflow', label: 'Outflows' },
              { id: 'unverified', label: 'Unverified' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filterType === tab.id}
              onClick={() => setFilterType(tab.id)}
              className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                filterType === tab.id
                  ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <label htmlFor="ledger-search" className="sr-only">
            Search transactions
          </label>
          <input
            id="ledger-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search counterparty or note..."
            className="w-full min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] pl-9 pr-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      {/* Ledger Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
        {filteredTransactions.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No transactions match your current filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Counterparty &amp; Note</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4 text-right">Proof</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {filteredTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                      {tx.date}
                    </td>
                    <td className="py-3 px-4 min-w-[200px]">
                      <p className="font-medium text-slate-900 dark:text-slate-100">
                        {tx.counterparty}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                        {tx.description}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {tx.category}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono font-semibold whitespace-nowrap tabular-nums ${
                        tx.type === 'inflow'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {tx.type === 'inflow' ? '+' : '-'}
                      {formatNaira(tx.amountNgn)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => void onToggleVerified(tx.id, !tx.verified)}
                        aria-label={
                          tx.verified
                            ? `Mark ${tx.counterparty} entry as unverified`
                            : `Verify ${tx.counterparty} entry`
                        }
                        className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors ${
                          tx.verified
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        {tx.verified ? 'Verified' : 'Verify'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => void onDeleteTransaction(tx.id)}
                        aria-label={`Delete transaction from ${tx.counterparty}`}
                        className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
