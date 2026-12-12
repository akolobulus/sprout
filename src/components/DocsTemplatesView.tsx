import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileText,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { draftDocumentWithAI } from '../lib/sproutApi';
import { formatBusinessStage, formatLegalStructure, formatNaira } from '../lib/sproutEngine';
import type {
  DocType,
  FinancialSummary,
  SmeBusiness,
  SproutDocument,
} from '../types/sprout';

interface DocsTemplatesViewProps {
  business: SmeBusiness;
  summary: FinancialSummary;
  documents: SproutDocument[];
  onSaveDocument: (doc: {
    title: string;
    docType: DocType;
    content: string;
    guidanceNote: string;
  }) => Promise<void>;
  onDeleteDocument: (docId: string) => Promise<void>;
}

const DOC_GENERATORS: Array<{
  docType: DocType;
  label: string;
  description: string;
  hasInstantTemplate?: boolean;
}> = [
  {
    docType: 'financial_statement',
    label: 'Financial Statement',
    description: 'Monthly Income & Cash Flow in Naira from your ledger.',
  },
  {
    docType: 'business_plan',
    label: 'Business Plan & Projections',
    description: 'Executive summary and 12-month cash-flow scenarios.',
  },
  {
    docType: 'business_model',
    label: 'Business Model Canvas',
    description: 'Customers, channels, pricing, and Naira margins.',
    hasInstantTemplate: true,
  },
  {
    docType: 'legal_template',
    label: 'Legal Document Template',
    description: 'NDA, co-founder vesting, offer letter, or supply starter.',
    hasInstantTemplate: true,
  },
  {
    docType: 'contract',
    label: 'Commercial Supply Contract',
    description: 'Wholesale delivery schedule & milestone payment clauses.',
  },
  {
    docType: 'compliance_pack',
    label: 'Compliance Checklist',
    description: 'CAC, FIRS TIN, PAYE, and annual return readiness.',
  },
];

type LegalTemplateChoice = 'nda' | 'cofounder' | 'offer_letter' | 'supply';

function buildInstantTemplate(
  docType: DocType,
  business: SmeBusiness,
  summary: FinancialSummary,
  legalChoice: LegalTemplateChoice
): { title: string; content: string; guidanceNote: string } {
  if (docType === 'business_model') {
    return {
      title: `${business.name} — Business Model Canvas`,
      content: `BUSINESS MODEL CANVAS — ${business.name.toUpperCase()}
Stage: ${formatBusinessStage(business.businessStage ?? 'registered_sme')} · ${business.sector} · ${business.location}

1. Customer Segments
- Primary buyers in ${business.location} & regional wholesale/online repeat customers.

2. Value Proposition
- Reliable quality, transparent Naira pricing, and timely fulfilment backed by ${formatLegalStructure(business.legalStructure)} accountability.

3. Channels & Sales Proof
- Direct POS/in-person, WhatsApp orders, and bank transfers (${summary.verifiedCount} verified ledger inflows recorded).

4. Revenue Streams & Logged Baseline
- Logged Inflows to Date: ${formatNaira(summary.totalInflowNgn)}
- Net Operating Cash Flow: ${formatNaira(summary.netCashflowNgn)} (${summary.profitMarginPct}% margin)

5. Key Cost Structure
- Inventory & direct inputs, logistics/dispatch, shop utilities, and statutory filings.

6. Funding & Growth Use of Funds
- Primary goal: ${business.fundingGoal.replace(/_/g, ' ')}`,
      guidanceNote:
        'Starter Business Model Canvas populated from your workspace figures. Refine unit prices before sharing with grant boards or investors.',
    };
  }

  switch (legalChoice) {
    case 'cofounder':
      return {
        title: `${business.name} — Co-Founder Equity & IP Agreement (Template)`,
        content: `CO-FOUNDER AGREEMENT & IP ASSIGNMENT (NIGERIA TEMPLATE)
Company: ${business.name} (${business.location})
Date: [DD Month YYYY]

1. Parties & Roles
- Founder 1: [Full Legal Name], Role: [CEO / Operations], Equity: [XX]%
- Founder 2: [Full Legal Name], Role: [CTO / Commercial], Equity: [XX]%

2. Vesting Schedule
- Founders’ shares vest over [36 or 48] months with a [12]-month cliff to protect the business if a co-founder departs early.

3. Intellectual Property Assignment
- All brand names, software, designs, supplier lists, and customer records created for ${business.name} belong exclusively to the Company.

4. Decision Making & Governing Law
- Major debt, equity issuance, or asset sales above [₦1,000,000] require unanimous written approval. Governed by the laws of the Federal Republic of Nigeria.`,
        guidanceNote:
          'Template starter only. Book an NBA-licensed Nigerian startup lawyer (from ₦35,000 in Vetted Experts) before executing.',
      };
    case 'offer_letter':
      return {
        title: `${business.name} — Staff Offer Letter (Template)`,
        content: `EMPLOYMENT OFFER LETTER — ${business.name.toUpperCase()}
Location: ${business.location}
Date: [DD Month YYYY]

Dear [Employee Full Name],

We are pleased to offer you the position of [Job Title] at ${business.name}.

1. Compensation: Monthly gross salary of ₦[Amount], payable on the [28th] of each month into your bank account (subject to statutory PAYE where applicable).
2. Probation: [3] months initial probation period.
3. Working Hours & Duties: [Monday–Friday / Shift Schedule], reporting to [Manager Name].
4. Confidentiality: Business customer lists, supplier pricing, and financial records remain strictly confidential during and after employment.

Signed for ${business.name}: ___________________
Accepted by Employee: ___________________`,
        guidanceNote:
          'Standard SME employment letter starter. Customize probation, leave, and PAYE terms with HR/legal review.',
      };
    case 'supply':
      return {
        title: `${business.name} — Wholesale Supply & Milestone Contract`,
        content: `COMMERCIAL SUPPLY AGREEMENT (NIGERIA TEMPLATE)
Supplier: ${business.name} (${business.location})
Buyer: [Buyer Company Name & RC/BN Number]

1. Goods / Services & Price
- Description: [Specify SKU / Quantity], Total Contract Sum: ₦[Amount].

2. Payment Milestones
- [50]% deposit prior to production/dispatch; [50]% balance within [7] days of signed Waybill/Delivery Note.

3. Delivery & Inspection
- Delivery to [Destination Address] by [Date]. Buyer shall inspect and raise any defect notice within [48] hours of delivery.

4. Late Payment & Dispute Resolution
- Overdue undisputed invoices accrue [2]% monthly late fee. Disputes resolved first by mediation in ${business.location}, Nigeria.`,
        guidanceNote:
          'Commercial template starter. Review high-value corporate LPO terms with legal counsel.',
      };
    default:
      return {
        title: `${business.name} — Mutual Non-Disclosure Agreement (NDA)`,
        content: `MUTUAL NON-DISCLOSURE AGREEMENT (NIGERIA TEMPLATE)
Between: ${business.name} (${business.location})
And: [Partner / Investor / Vendor Name]

1. Purpose
- Exploring a potential commercial, supply, or investment relationship.

2. Confidential Information
- Includes business plans, financial statements, customer lists, pricing, and proprietary processes shared in writing or conversation.

3. Obligations & Duration
- Both parties agree not to disclose or misuse Confidential Information for [2] years from the date of signing.

4. Governing Law
- Laws of the Federal Republic of Nigeria.`,
        guidanceNote:
          'Standard NDA starter template. Confirm counterparty legal names before signing.',
      };
  }
}

export function DocsTemplatesView({
  business,
  summary,
  documents,
  onSaveDocument,
  onDeleteDocument,
}: DocsTemplatesViewProps) {
  const [draftingType, setDraftingType] = useState<DocType | null>(null);
  const [legalTemplateChoice, setLegalTemplateChoice] = useState<LegalTemplateChoice>('nda');
  const [expandedDocId, setExpandedDocId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleDraft = async (docType: DocType) => {
    setErrorMsg(null);
    setStatusMsg(null);
    setDraftingType(docType);
    try {
      const customFocus =
        docType === 'legal_template'
          ? `Create a Nigerian ${legalTemplateChoice.replace(/_/g, ' ')} template.`
          : undefined;
      const drafted = await draftDocumentWithAI({
        docType,
        business,
        financialSummary: summary,
        customFocus,
      });
      await onSaveDocument({
        title: drafted.title,
        docType,
        content: drafted.content,
        guidanceNote: drafted.guidanceNote,
      });
      setStatusMsg(`Saved "${drafted.title}" to your saved drafts.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to draft document.');
    } finally {
      setDraftingType(null);
    }
  };

  const handleInsertInstantTemplate = async (docType: DocType) => {
    setErrorMsg(null);
    setStatusMsg(null);
    const tpl = buildInstantTemplate(docType, business, summary, legalTemplateChoice);
    try {
      await onSaveDocument({
        title: tpl.title,
        docType,
        content: tpl.content,
        guidanceNote: tpl.guidanceNote,
      });
      setStatusMsg(`Saved "${tpl.title}" template to your saved drafts.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save template.');
    }
  };

  const handleDownloadDoc = (docItem: SproutDocument) => {
    const content = `${docItem.title}\n${'='.repeat(docItem.title.length)}\n\n${docItem.content}\n\n---\n${docItem.guidanceNote}`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${docItem.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-8">
      <div className="pb-5 border-b border-slate-200 dark:border-slate-800">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Docs &amp; Templates
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
          Draft statements, plans, models, and legal templates from your records.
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

      {/* Document Drafter Cards */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
          Create a Document
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {DOC_GENERATORS.map((gen) => (
            <div
              key={gen.docType}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {gen.label}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {gen.description}
                </p>

                {gen.docType === 'legal_template' && (
                  <div className="pt-1">
                    <label htmlFor="legal-template-kind" className="sr-only">
                      Select legal template type
                    </label>
                    <select
                      id="legal-template-kind"
                      value={legalTemplateChoice}
                      onChange={(e) => setLegalTemplateChoice(e.target.value as LegalTemplateChoice)}
                      className="w-full min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 bg-[#FAFAFB] dark:bg-[#0B0F19] px-2.5 py-1 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      <option value="nda">Mutual Non-Disclosure Agreement (NDA)</option>
                      <option value="cofounder">Co-Founder Equity &amp; IP Vesting Agreement</option>
                      <option value="offer_letter">Staff Employment Offer Letter</option>
                      <option value="supply">Wholesale Supply &amp; Payment Contract</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={draftingType !== null}
                  onClick={() => void handleDraft(gen.docType)}
                  className="min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100 px-3.5 py-1.5 transition-colors disabled:opacity-60 whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
                  {draftingType === gen.docType ? 'Drafting...' : 'Draft with AI'}
                </button>

                {gen.hasInstantTemplate && (
                  <button
                    type="button"
                    onClick={() => void handleInsertInstantTemplate(gen.docType)}
                    className="min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 px-3 py-1.5 transition-colors whitespace-nowrap"
                  >
                    Use starter template
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Saved Drafts */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
          Saved Drafts ({documents.length})
        </h2>
        {documents.length === 0 ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No saved drafts yet. Pick a document type above to start.
          </div>
        ) : (
          <div className="space-y-4">
            {documents.map((docItem) => {
              const isExpanded = expandedDocId === docItem.id;
              return (
                <article
                  key={docItem.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 sm:p-6 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                          {docItem.title}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {docItem.guidanceNote}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setExpandedDocId(isExpanded ? null : docItem.id)}
                        className="min-h-[36px] inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 px-3 py-1.5"
                      >
                        {isExpanded ? 'Collapse' : 'Expand'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadDoc(docItem)}
                        className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 px-3 py-1.5"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        Download
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDeleteDocument(docItem.id)}
                        aria-label={`Delete "${docItem.title}"`}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <pre
                    className={`text-xs sm:text-sm font-sans text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed ${
                      isExpanded ? 'max-h-96 overflow-y-auto' : 'line-clamp-4'
                    }`}
                  >
                    {docItem.content}
                  </pre>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
