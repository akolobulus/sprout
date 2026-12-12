import {
  ACTION_TITLE_MAX_LENGTH,
  BUSINESS_NAME_MAX_LENGTH,
  DAILY_TASK_MAX_LENGTH,
  ISO_DATE_PATTERN,
  LOCATION_MAX_LENGTH,
  SECTOR_MAX_LENGTH,
  TX_CATEGORY_MAX_LENGTH,
  TX_COUNTERPARTY_MAX_LENGTH,
  TX_DESCRIPTION_MAX_LENGTH,
  type BankabilityAction,
  type BusinessAssessmentInput,
  type BusinessStage,
  type ChatMessage,
  type ComplianceGuide,
  type DailyTask,
  type FinancialSummary,
  type LegalStructure,
  type LedgerTransaction,
  type SmeBusiness,
  type SpecialistRole,
  type SproutDocument,
  type SproutScoreBreakdown,
  type TransactionSource,
  type TransactionType,
  type VettedExpert,
} from '../types/sprout';

export function formatNaira(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const sign = safe < 0 ? '-' : '';
  return `${sign}₦${Math.abs(safe).toLocaleString('en-NG')}`;
}

export function formatLegalStructure(structure: LegalStructure): string {
  switch (structure) {
    case 'cac_ltd':
      return 'CAC Limited Liability (Ltd)';
    case 'cac_business_name':
      return 'CAC Business Name';
    default:
      return 'Unregistered / Informal';
  }
}

export function formatBusinessStage(stage: BusinessStage): string {
  switch (stage) {
    case 'growth_startup':
      return 'Early-Stage Startup';
    case 'registered_sme':
      return 'Growing SME';
    default:
      return 'Micro / Informal Trade';
  }
}

export function validateBusinessName(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) throw new Error('Business name is required.');
  if (trimmed.length > BUSINESS_NAME_MAX_LENGTH) {
    throw new Error(`Business name must be ${BUSINESS_NAME_MAX_LENGTH} characters or fewer.`);
  }
  return trimmed;
}

export function validateLocation(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) throw new Error('Business city or state is required.');
  if (trimmed.length > LOCATION_MAX_LENGTH) {
    throw new Error(`Location must be ${LOCATION_MAX_LENGTH} characters or fewer.`);
  }
  return trimmed;
}

export function validateSector(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) throw new Error('Business sector is required.');
  if (trimmed.length > SECTOR_MAX_LENGTH) {
    throw new Error(`Sector must be ${SECTOR_MAX_LENGTH} characters or fewer.`);
  }
  return trimmed;
}

export function validateDailyTaskTitle(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) throw new Error('Enter a task description first.');
  if (trimmed.length > DAILY_TASK_MAX_LENGTH) {
    throw new Error(`Task must be ${DAILY_TASK_MAX_LENGTH} characters or fewer.`);
  }
  return trimmed;
}

export function validateTransactionInput(input: {
  date: string;
  type: TransactionType;
  amountNgn: number;
  category: string;
  counterparty: string;
  description: string;
}): {
  date: string;
  type: TransactionType;
  amountNgn: number;
  category: string;
  counterparty: string;
  description: string;
} {
  const date = input.date.trim();
  if (!ISO_DATE_PATTERN.test(date)) {
    throw new Error('Transaction date must follow YYYY-MM-DD.');
  }
  if (!Number.isFinite(input.amountNgn) || input.amountNgn <= 0 || input.amountNgn > 1_000_000_000) {
    throw new Error('Amount must be greater than ₦0 and under ₦1,000,000,000.');
  }
  const category = input.category.trim().slice(0, TX_CATEGORY_MAX_LENGTH);
  if (!category) throw new Error('Category is required.');
  const counterparty = input.counterparty.trim().slice(0, TX_COUNTERPARTY_MAX_LENGTH);
  if (!counterparty) throw new Error('Counterparty or customer name is required.');
  const description = input.description.trim().slice(0, TX_DESCRIPTION_MAX_LENGTH);
  if (!description) throw new Error('Description is required.');

  return {
    date,
    type: input.type,
    amountNgn: Math.round(input.amountNgn * 100) / 100,
    category,
    counterparty,
    description,
  };
}

export function summarizeFinancials(transactions: LedgerTransaction[]): FinancialSummary {
  let totalInflowNgn = 0;
  let totalOutflowNgn = 0;
  let verifiedCount = 0;
  let unverifiedCount = 0;
  const activeDates = new Set<string>();
  const categoryMap = new Map<
    string,
    { category: string; type: TransactionType; totalNgn: number; count: number }
  >();

  for (const tx of transactions) {
    if (tx.type === 'inflow') {
      totalInflowNgn += tx.amountNgn;
    } else {
      totalOutflowNgn += tx.amountNgn;
    }
    if (tx.verified) {
      verifiedCount += 1;
    } else {
      unverifiedCount += 1;
    }
    activeDates.add(tx.date);

    const key = `${tx.type}::${tx.category}`;
    const existing = categoryMap.get(key);
    if (existing) {
      existing.totalNgn += tx.amountNgn;
      existing.count += 1;
    } else {
      categoryMap.set(key, {
        category: tx.category,
        type: tx.type,
        totalNgn: tx.amountNgn,
        count: 1,
      });
    }
  }

  const netCashflowNgn = totalInflowNgn - totalOutflowNgn;
  const profitMarginPct =
    totalInflowNgn > 0 ? Math.round((netCashflowNgn / totalInflowNgn) * 100) : 0;

  const byCategory = Array.from(categoryMap.values()).sort((a, b) => b.totalNgn - a.totalNgn);

  return {
    totalInflowNgn,
    totalOutflowNgn,
    netCashflowNgn,
    profitMarginPct,
    verifiedCount,
    unverifiedCount,
    activeDaysCount: activeDates.size,
    byCategory,
  };
}

export function calculateSproutCreditScore(
  business: Pick<
    SmeBusiness,
    'legalStructure' | 'hasTin' | 'hasBankAccount' | 'ndpaConsent'
  > &
    Partial<Pick<SmeBusiness, 'hasContracts' | 'hasOperationsDocs'>>,
  transactions: LedgerTransaction[],
  actionItems: BankabilityAction[],
  documents: SproutDocument[]
): SproutScoreBreakdown {
  const summary = summarizeFinancials(transactions);

  // 1. Records completeness (0 - 30 pts)
  const verifiedPts = Math.min(18, summary.verifiedCount * 3);
  const totalTxPts = Math.min(8, transactions.length);
  const proofSources = new Set(
    transactions.filter((t) => t.source !== 'manual').map((t) => t.source)
  );
  const proofPts = Math.min(4, proofSources.size * 2);
  const recordsScore = Math.min(30, verifiedPts + totalTxPts + proofPts);

  // 2. Cash-flow consistency & margin (0 - 25 pts)
  let cashflowScore = 0;
  if (summary.totalInflowNgn > 0) {
    cashflowScore += 8;
    if (summary.netCashflowNgn > 0) {
      cashflowScore += 8;
    } else if (summary.totalOutflowNgn <= summary.totalInflowNgn * 1.15) {
      cashflowScore += 4;
    }
    cashflowScore += Math.min(9, summary.activeDaysCount * 2);
  }
  cashflowScore = Math.min(25, cashflowScore);

  // 3. Compliance & banking separation (0 - 25 pts)
  let complianceScore = 0;
  if (business.legalStructure === 'cac_ltd') {
    complianceScore += 14;
  } else if (business.legalStructure === 'cac_business_name') {
    complianceScore += 11;
  } else {
    complianceScore += 3;
  }
  if (business.hasTin) complianceScore += 6;
  if (business.hasBankAccount) complianceScore += 5;
  complianceScore = Math.min(25, complianceScore);

  // 4. Planning, legal & operations execution (0 - 20 pts)
  const completedActions = actionItems.filter((a) => a.done).length;
  const actionPts =
    actionItems.length > 0
      ? Math.round((completedActions / actionItems.length) * 10)
      : 0;
  const docPts = Math.min(6, documents.length * 3);
  const legalOpsPts =
    (business.hasContracts ? 2 : 0) + (business.hasOperationsDocs ? 2 : 0);
  const planningScore = Math.min(20, actionPts + docPts + legalOpsPts);

  const total = Math.max(0, Math.min(100, recordsScore + cashflowScore + complianceScore + planningScore));

  let band: SproutScoreBreakdown['band'] = 'Early Stage';
  if (total >= 75) band = 'Lender & Investor Ready';
  else if (total >= 55) band = 'Near Bankable';
  else if (total >= 35) band = 'Building Proof';

  const nextHighestImpactTip = getNextPriorityTip(business, summary, documents);

  return {
    total,
    band,
    recordsScore,
    cashflowScore,
    complianceScore,
    planningScore,
    nextHighestImpactTip,
  };
}

export function getNextPriorityTip(
  business: Pick<SmeBusiness, 'legalStructure' | 'hasTin' | 'hasBankAccount'> &
    Partial<Pick<SmeBusiness, 'hasContracts' | 'hasOperationsDocs'>>,
  summary: FinancialSummary,
  documents: SproutDocument[]
): string {
  if (business.legalStructure === 'informal') {
    return 'Register your business name (or Ltd) with CAC so banks and corporate buyers can verify you exist.';
  }
  if (!business.hasTin) {
    return 'Get your free FIRS Tax Identification Number—almost every bank, grant, and procurement portal checks this first.';
  }
  if (!business.hasBankAccount) {
    return 'Open a dedicated business bank account so personal transfers never muddy your sales records.';
  }
  if (summary.verifiedCount < 6) {
    return `Forward ${6 - summary.verifiedCount} more transfer alerts or POS slips so lenders can verify steady revenue.`;
  }
  if (!business.hasContracts) {
    return 'Generate a written customer, supplier, or co-founder agreement in Docs & Templates to protect payments.';
  }
  if (documents.length === 0) {
    return 'Draft your Income Statement or Business Plan in Docs & Templates to complete your Readiness Pack.';
  }
  return 'Your core foundations are in place—share your Readiness Pack with banks or investors.';
}

export function generateGapPlan(
  business: Pick<
    BusinessAssessmentInput,
    'legalStructure' | 'hasTin' | 'hasBankAccount' | 'recordKeepingMethod' | 'fundingGoal'
  > &
    Partial<Pick<BusinessAssessmentInput, 'businessStage' | 'hasContracts' | 'hasOperationsDocs'>>
): Array<Omit<BankabilityAction, 'id' | 'businessId' | 'ownerId' | 'createdAt' | 'updatedAt'>> {
  const actions: Array<
    Omit<BankabilityAction, 'id' | 'businessId' | 'ownerId' | 'createdAt' | 'updatedAt'>
  > = [];

  if (business.legalStructure === 'informal') {
    const recommendLtd =
      business.fundingGoal === 'seed_investment' ||
      business.businessStage === 'growth_startup';
    actions.push({
      title: recommendLtd
        ? 'Incorporate as a CAC Limited Liability Company (Ltd) for equity & large contracts'
        : 'Register Business Name with CAC (or Ltd if raising equity)',
      whyItMatters:
        'Banks, investors, and corporate procurement teams cannot sign agreements or disburse funds to an unregistered entity.',
      category: 'compliance',
      priority: 1,
      estimatedCostNgn: recommendLtd ? 35000 : 15000,
      estimatedTime: '3–7 days',
      impactPoints: 8,
      done: false,
    });
  }

  if (!business.hasTin) {
    actions.push({
      title: 'Obtain FIRS Tax Identification Number (TIN) linked to your CAC certificate',
      whyItMatters:
        'Required by Nigerian commercial banks, BOI, and grant programs before opening corporate credit lines.',
      category: 'compliance',
      priority: 1,
      estimatedCostNgn: 0,
      estimatedTime: '1–2 days',
      impactPoints: 6,
      done: false,
    });
  }

  if (!business.hasBankAccount) {
    actions.push({
      title: 'Open a dedicated SME bank account to separate business & personal cash flow',
      whyItMatters:
        'Separating household spending from business turnover lets underwriters trust your 6-month bank statement.',
      category: 'banking',
      priority: 1,
      estimatedCostNgn: 0,
      estimatedTime: '1 day',
      impactPoints: 5,
      done: false,
    });
  }

  actions.push({
    title: 'Forward 4 weeks of WhatsApp transfer alerts & POS slips into your Sprout ledger',
    whyItMatters:
      'Consistent, source-backed daily records prove real demand even when you previously used paper notebooks.',
    category: 'bookkeeping',
    priority: 2,
    estimatedCostNgn: 0,
    estimatedTime: '4 weeks',
    impactPoints: 12,
    done: false,
  });

  if (!business.hasContracts) {
    actions.push({
      title:
        business.fundingGoal === 'seed_investment'
          ? 'Put co-founder IP, NDA, and customer service agreements in place'
          : 'Adopt a written wholesale/client contract & payment milestone template',
      whyItMatters:
        'Lenders and angel investors audit legal agreements to confirm your revenue and intellectual property are protected.',
      category: 'legal',
      priority: 2,
      estimatedCostNgn: 0,
      estimatedTime: '10 mins',
      impactPoints: 4,
      done: false,
    });
  }

  actions.push({
    title:
      business.fundingGoal === 'seed_investment'
        ? 'Draft Business Model Canvas, unit economics & 12-month financial projections'
        : 'Generate monthly Income Statement & 12-month cash-flow projection',
    whyItMatters:
      'Financiers need to see how new capital turns into repayment or growth over the next 12 months.',
    category: 'planning',
    priority: 2,
    estimatedCostNgn: 0,
    estimatedTime: '15 mins',
    impactPoints: 8,
    done: false,
  });

  if (!business.hasOperationsDocs) {
    actions.push({
      title: 'Document basic inventory, staff onboarding, and fulfilment SOPs',
      whyItMatters:
        'Clear operating procedures show lenders and partners your business can scale reliably beyond one person.',
      category: 'operations',
      priority: 3,
      estimatedCostNgn: 0,
      estimatedTime: '20 mins',
      impactPoints: 3,
      done: false,
    });
  }

  actions.push({
    title: 'Optional: Book a vetted Nigerian accountant or lawyer sign-off before applying',
    whyItMatters:
      'Human professional sign-off increases acceptance rates for high-value bank loans, TCC filings, and equity rounds.',
    category: 'compliance',
    priority: 3,
    estimatedCostNgn: 35000,
    estimatedTime: '2–3 days',
    impactPoints: 5,
    done: false,
  });

  return actions.map((a) => ({
    ...a,
    title: a.title.slice(0, ACTION_TITLE_MAX_LENGTH),
  }));
}

export interface ParsedTransactionCandidate {
  date: string;
  type: TransactionType;
  amountNgn: number;
  category: string;
  counterparty: string;
  description: string;
  source: TransactionSource;
}

export function parseWhatsAppAlertDeterministic(
  rawText: string,
  fallbackDate?: string
): ParsedTransactionCandidate | null {
  const text = rawText.trim();
  if (!text) return null;

  const amountRegex = /(?:NGN|₦|N(?=\s*\d)|Amt:\s*(?:NGN|₦)?)\s*([0-9]{1,3}(?:,[0-9]{3})*(?:\.[0-9]{1,2})?|[0-9]+(?:\.[0-9]{1,2})?)/i;
  const amountMatch = text.match(amountRegex);
  if (!amountMatch) return null;

  const numericAmount = Number(amountMatch[1].replace(/,/g, ''));
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) return null;

  const lower = text.toLowerCase();
  const isOutflow =
    /\b(debit|dr|paid|sent to|transfer to|withdrawal|purchase|expense|fuel|rent|supplier)\b/i.test(
      lower
    ) && !/\b(credit alert|cr:|received from|credited)\b/i.test(lower);

  const type: TransactionType = isOutflow ? 'outflow' : 'inflow';

  const isoMatch = text.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  const today = new Date().toISOString().slice(0, 10);
  const date = isoMatch ? isoMatch[1] : fallbackDate && ISO_DATE_PATTERN.test(fallbackDate) ? fallbackDate : today;

  let counterparty = type === 'inflow' ? 'Customer Transfer' : 'Business Expense';
  const descMatch = text.match(/(?:Desc|Narration|From|To|TRF)\s*[:/]\s*([^\n\r|]+?)(?:\s+Bal|\s+Date|$)/i);
  if (descMatch && descMatch[1].trim()) {
    const parts = descMatch[1]
      .split('/')
      .map((s) => s.trim())
      .filter(Boolean);
    counterparty = (parts[parts.length - 1] || descMatch[1].trim()).slice(0, TX_COUNTERPARTY_MAX_LENGTH);
  }

  let category = type === 'inflow' ? 'Sales & Transfers' : 'Inventory & Stock';
  if (/fuel|diesel|dispatch|transport|logistics|waybill/i.test(lower)) {
    category = 'Logistics & Fuel';
  } else if (/rent|nepa|phcn|power|electricity|water|shop/i.test(lower)) {
    category = 'Rent & Utilities';
  } else if (/salary|staff|wage|tailor|apprentice/i.test(lower)) {
    category = 'Staff & Wages';
  } else if (/tax|firs|lirs|levy|cac/i.test(lower)) {
    category = 'Taxes & Levies';
  }

  return {
    date,
    type,
    amountNgn: Math.round(numericAmount * 100) / 100,
    category,
    counterparty,
    description: text.replace(/\s+/g, ' ').slice(0, TX_DESCRIPTION_MAX_LENGTH),
    source: 'whatsapp_alert',
  };
}

export function routeSpecialistHeuristic(prompt: string): SpecialistRole {
  const lower = prompt.toLowerCase();
  if (/\b(cac|tin|firs|lirs|tax|vat|paye|annual return|register|compliance|permit)\b/i.test(lower)) {
    return 'compliance';
  }
  if (/\b(contract|agreement|clause|nda|memorandum|mou|supplier|employment|legal|vesting|shareholder|invoice term)\b/i.test(lower)) {
    return 'contracts';
  }
  if (/\b(business plan|business model|canvas|projection|forecast|scenario|break-even|expansion|pitch|unit economics)\b/i.test(lower)) {
    return 'planning';
  }
  if (/\b(ledger|receipt|alert|profit|loss|p&l|cash flow|expense|bookkeeping|margin|ratio)\b/i.test(lower)) {
    return 'bookkeeping';
  }
  if (/\b(loan|lender|investor|seed|angel|credit score|bankable|readiness|grant|cooperative|microfinance|boi)\b/i.test(lower)) {
    return 'readiness';
  }
  return 'router';
}

export const VETTED_EXPERTS: VettedExpert[] = [
  {
    id: 'exp-cac-compliance',
    name: 'Tunde Bakare, ACIS',
    credential: 'CAC Accredited Agent · Lagos & Abuja',
    specialty: 'CAC Registration & Annual Returns',
    category: 'legal',
    location: 'Lagos (Remote Nationwide)',
    startingPriceNgn: 15000,
    turnaround: '3–5 working days',
    handles:
      'Business Name or Private Ltd incorporation, post-incorporation changes, and overdue CAC annual return filings.',
  },
  {
    id: 'exp-tax-adviser',
    name: 'Ngozi Eze, ACTI',
    credential: 'Chartered Tax Practitioner · CITN',
    specialty: 'FIRS TIN, VAT & Tax Clearance (TCC)',
    category: 'tax',
    location: 'Abuja & Lagos',
    startingPriceNgn: 25000,
    turnaround: '2–4 working days',
    handles:
      'TIN setup, ₦25M small-company tax exemption filings, State IRS PAYE registration, and Tax Clearance Certificate (TCC) prep.',
  },
  {
    id: 'exp-accountant',
    name: 'Chukwuemeka Obi, FCA',
    credential: 'Chartered Accountant · ICAN',
    specialty: 'Financial Statement Audit & Lender Sign-Off',
    category: 'accounting',
    location: 'Yaba, Lagos',
    startingPriceNgn: 35000,
    turnaround: '2–3 working days',
    handles:
      'Reviews your Sprout ledger, signs off management accounts or audited financial statements, and validates projections for banks.',
  },
  {
    id: 'exp-startup-lawyer',
    name: 'Aisha Mohammed, LLM',
    credential: 'Commercial & Startup Counsel · NBA',
    specialty: 'Contracts, Founders Agreements & Governance',
    category: 'legal',
    location: 'Victoria Island, Lagos',
    startingPriceNgn: 35000,
    turnaround: '48 hours',
    handles:
      'Customizes wholesale supply contracts, NDAs, co-founder equity/vesting deeds, employment contracts, and investor term sheet reviews.',
  },
  {
    id: 'exp-ops-hr',
    name: 'Kemi Adeyemi, CIPM',
    credential: 'SME Operations & People Lead',
    specialty: 'Hiring, Payroll & Operations Setup',
    category: 'operations',
    location: 'Ikeja, Lagos',
    startingPriceNgn: 30000,
    turnaround: '3–5 working days',
    handles:
      'Sets up staff offer letters, pension/NHF compliance, shift & inventory SOPs, and recruitment screening for growing teams.',
  },
];

export const COMPLIANCE_GUIDES: ComplianceGuide[] = [
  {
    id: 'cac-registration',
    title: 'CAC Registration (Business Name vs. Ltd)',
    appliesTo: 'Every Nigerian micro-business, SME, and startup',
    officialCost: '₦10,000–₦25,000 (portal) · ₦15,000+ with agent',
    timeline: '3–7 working days',
    whyFinanciersCare:
      'Banks cannot open a corporate account and equity investors cannot take shares unless your entity is registered on CAC CRP.',
    steps: [
      {
        title: 'Choose Business Name vs. Private Company (Ltd)',
        detail:
          'Pick Business Name for solo/family trading; pick Private Ltd if raising angel/VC funding, bidding on corporate contracts, or wanting limited liability.',
      },
      {
        title: 'Reserve two preferred names on CAC portal',
        detail:
          'Avoid restricted words like "Group", "Holdings", or "Nigeria" without extra approval. Reserve via pre.cac.gov.ng.',
      },
      {
        title: 'Upload NIN, signature, and objects of business',
        detail:
          'Complete Form CAC 1.1 (for Ltd) or Business Name application, pay stamp duty (for Ltd), and download your electronic Certificate + Status Report.',
      },
    ],
  },
  {
    id: 'firs-tin-cit',
    title: 'FIRS TIN & ₦25M Small-Business Tax Exemption',
    appliesTo: 'All registered SMEs & startups with CAC certificate',
    officialCost: '₦0 direct on TaxPro-Max / JTB',
    timeline: '1–2 working days',
    whyFinanciersCare:
      'Every bank loan, BOI facility, and corporate procurement portal asks for your active TIN and Tax Clearance status.',
    steps: [
      {
        title: 'Verify or generate your JTB/FIRS TIN',
        detail:
          'Limited Liability companies receive an automatic TIN on incorporation. Business Names generate theirs using NIN + CAC BN certificate.',
      },
      {
        title: 'Claim 0% Company Income Tax under ₦25M turnover',
        detail:
          'Under Nigeria’s Finance Act, small companies with gross turnover ≤ ₦25M pay 0% CIT and are exempt from charging VAT—but still file zero/annual returns.',
      },
      {
        title: 'Apply for Tax Clearance Certificate (TCC) on TaxPro-Max',
        detail:
          'Once returns are filed for your operating period, download your digital TCC to attach to loans, grants, and contract bids.',
      },
    ],
  },
  {
    id: 'state-irs-paye',
    title: 'State IRS PAYE, Staff Compliance & Permits',
    appliesTo: 'Businesses with 1+ employees or physical premises',
    officialCost: 'Varies by staff payroll & state',
    timeline: '2–5 working days',
    whyFinanciersCare:
      'Shows organized operations and prevents surprise penalties from state tax boards (e.g. LIRS in Lagos) or labour inspections.',
    steps: [
      {
        title: 'Register employer tax ID with your State IRS (e.g. LIRS e-Tax)',
        detail:
          'File monthly PAYE deductions by the 10th of each following month for salaried staff earning above statutory minimum.',
      },
      {
        title: 'Issue written offer letters & record payroll cleanly',
        detail:
          'Keep signed employment letters and log staff wages separately in your Sprout ledger under "Staff & Wages".',
      },
      {
        title: 'Check sector-specific licences (NAFDAC, SCUML, Local Govt)',
        detail:
          'Food/cosmetics businesses need NAFDAC listing; real estate/consulting Ltds may require EFCC SCUML registration before corporate banking.',
      },
    ],
  },
];

export interface SampleWorkspaceSeed {
  business: SmeBusiness;
  transactions: LedgerTransaction[];
  actionItems: BankabilityAction[];
  dailyTasks: DailyTask[];
  documents: SproutDocument[];
  chatMessages: ChatMessage[];
}

export function buildSampleLagosBusiness(ownerId = 'demo-user'): SampleWorkspaceSeed {
  const businessId = 'amina-adire-lagos';

  const business: SmeBusiness = {
    id: businessId,
    name: "Amina's Adire & Fabrics",
    sector: 'Retail & Textiles',
    location: 'Surulere, Lagos',
    businessStage: 'registered_sme',
    legalStructure: 'cac_business_name',
    hasTin: false,
    hasBankAccount: true,
    hasContracts: false,
    hasOperationsDocs: true,
    recordKeepingMethod: 'whatsapp_alerts',
    monthlyRevenueBand: '250k_1m',
    fundingGoal: 'inventory',
    planTier: 'pro',
    ndpaConsent: true,
    ownerId,
    createdAt: null,
    updatedAt: null,
  };

  const transactions: LedgerTransaction[] = [
    {
      id: 'tx-1',
      date: '2026-12-09',
      type: 'inflow',
      amountNgn: 145000,
      category: 'Sales & Transfers',
      counterparty: 'Chidinma Okafor',
      description: 'Credit Alert: Wholesale 20 yards Indigo Adire bundle via GTBank transfer',
      source: 'whatsapp_alert',
      verified: true,
      businessId,
      ownerId,
      createdAt: null,
      updatedAt: null,
    },
    {
      id: 'tx-2',
      date: '2026-12-08',
      type: 'outflow',
      amountNgn: 68000,
      category: 'Inventory & Stock',
      counterparty: 'Abeokuta Dye Guild',
      description: 'Moniepoint POS payment for raw cotton guinea brocade & indigo dye',
      source: 'receipt_ocr',
      verified: true,
      businessId,
      ownerId,
      createdAt: null,
      updatedAt: null,
    },
    {
      id: 'tx-3',
      date: '2026-12-06',
      type: 'inflow',
      amountNgn: 92500,
      category: 'Sales & Transfers',
      counterparty: 'Toluwase Bridal Studio',
      description: 'OPay Transfer: Deposit for 15 custom Aso-Ebi fabric sets',
      source: 'whatsapp_alert',
      verified: true,
      businessId,
      ownerId,
      createdAt: null,
      updatedAt: null,
    },
    {
      id: 'tx-4',
      date: '2026-12-05',
      type: 'outflow',
      amountNgn: 14500,
      category: 'Logistics & Fuel',
      counterparty: 'GIGL & Dispatch Riders',
      description: 'Waybill dispatch to Lekki & Victoria Island retail buyers',
      source: 'receipt_ocr',
      verified: true,
      businessId,
      ownerId,
      createdAt: null,
      updatedAt: null,
    },
    {
      id: 'tx-5',
      date: '2026-12-03',
      type: 'inflow',
      amountNgn: 118000,
      category: 'Sales & Transfers',
      counterparty: 'Balogun Walk-in POS',
      description: 'Daily Moniepoint POS settlement batch — weekend retail sales',
      source: 'statement_upload',
      verified: true,
      businessId,
      ownerId,
      createdAt: null,
      updatedAt: null,
    },
    {
      id: 'tx-6',
      date: '2026-12-01',
      type: 'outflow',
      amountNgn: 35000,
      category: 'Rent & Utilities',
      counterparty: 'Surulere Plaza Management',
      description: 'Monthly shop service charge & inverter diesel contribution',
      source: 'manual',
      verified: false,
      businessId,
      ownerId,
      createdAt: null,
      updatedAt: null,
    },
  ];

  const generated = generateGapPlan(business);
  const actionItems: BankabilityAction[] = generated.map((item, idx) => ({
    ...item,
    id: `act-${idx + 1}`,
    done: item.category === 'bookkeeping',
    businessId,
    ownerId,
    createdAt: null,
    updatedAt: null,
  }));

  const dailyTasks: DailyTask[] = [
    {
      id: 'dt-1',
      title: 'Forward today’s GTBank & OPay transfer alerts into your ledger',
      dueLabel: 'Today · 5 mins',
      category: 'records',
      done: false,
      businessId,
      ownerId,
      createdAt: null,
      updatedAt: null,
    },
    {
      id: 'dt-2',
      title: 'Send invoice balance reminder to Toluwase Bridal Studio',
      dueLabel: 'Today',
      category: 'sales',
      done: false,
      businessId,
      ownerId,
      createdAt: null,
      updatedAt: null,
    },
    {
      id: 'dt-3',
      title: 'Gather NIN & CAC BN certificate to request your free FIRS TIN',
      dueLabel: 'This week',
      category: 'compliance',
      done: false,
      businessId,
      ownerId,
      createdAt: null,
      updatedAt: null,
    },
  ];

  const documents: SproutDocument[] = [
    {
      id: 'doc-1',
      title: 'December 2026 Cash Flow & Income Summary',
      docType: 'financial_statement',
      content: `FINANCIAL SUMMARY — AMINA'S ADIRE & FABRICS (SURULERE, LAGOS)
Period: 01 Dec 2026 – 10 Dec 2026

1. Revenue & Inflows
- Verified Wholesale & Retail Transfers: ₦355,500
- Primary Channels: GTBank Transfer, OPay, Moniepoint POS

2. Direct & Operating Outflows
- Inventory & Raw Materials (Abeokuta Dye Guild): ₦68,000
- Logistics & Waybill Dispatch: ₦14,500
- Shop Utilities & Service Charge: ₦35,000
- Total Outflows: ₦117,500

3. Net Operating Cash Flow
- Net Cash Surplus: ₦238,000 (67% gross operating margin on logged cycle)
- Verified Record Ratio: 5 of 6 entries backed by bank/POS proof`,
      guidanceNote:
        'Guidance draft generated from logged records. Optional chartered accountant sign-off (₦35,000) available before formal submission.',
      businessId,
      ownerId,
      createdAt: null,
      updatedAt: null,
    },
  ];

  const chatMessages: ChatMessage[] = [
    {
      id: 'msg-1',
      role: 'assistant',
      text: "Welcome to Sprout. I'm your bankability copilot for Amina's Adire & Fabrics. We can take things one step at a time—forward a WhatsApp transfer alert, check what's blocking loans or investors today, or draft a contract or financial statement together.",
      specialist: 'router',
      confidence: 'high',
      citations: ['Sprout Readiness Framework · SMEDAN MSME Guide'],
      businessId,
      ownerId,
      createdAt: null,
    },
  ];

  return {
    business,
    transactions,
    actionItems,
    dailyTasks,
    documents,
    chatMessages,
  };
}

export interface ActionOrderUpdate {
  id: string;
  priority: 1 | 2 | 3;
  sortOrder: number;
}

function computeActionOrderUpdates(
  previous: BankabilityAction[],
  next: BankabilityAction[]
): ActionOrderUpdate[] {
  const prevById = new Map(previous.map((item) => [item.id, item]));
  const updates: ActionOrderUpdate[] = [];
  for (const item of next) {
    const oldItem = prevById.get(item.id);
    if (!oldItem || oldItem.priority !== item.priority || oldItem.sortOrder !== item.sortOrder) {
      updates.push({
        id: item.id,
        priority: item.priority,
        sortOrder: item.sortOrder ?? 0,
      });
    }
  }
  return updates;
}

export function reorderActionItems(
  items: BankabilityAction[],
  draggedId: string,
  targetId: string
): { nextItems: BankabilityAction[]; updates: ActionOrderUpdate[] } {
  if (draggedId === targetId) return { nextItems: items, updates: [] };

  const openItems = items.filter((a) => !a.done);
  const doneItems = items.filter((a) => a.done);

  const dragOpenIdx = openItems.findIndex((a) => a.id === draggedId);
  const targetOpenIdx = openItems.findIndex((a) => a.id === targetId);

  let nextOpen = [...openItems];
  let nextDone = [...doneItems];

  if (dragOpenIdx !== -1 && targetOpenIdx !== -1) {
    const targetPriority = openItems[targetOpenIdx].priority;
    const [moved] = nextOpen.splice(dragOpenIdx, 1);
    nextOpen.splice(targetOpenIdx, 0, { ...moved, priority: targetPriority });
  } else {
    const dragDoneIdx = doneItems.findIndex((a) => a.id === draggedId);
    const targetDoneIdx = doneItems.findIndex((a) => a.id === targetId);
    if (dragDoneIdx === -1 || targetDoneIdx === -1) {
      return { nextItems: items, updates: [] };
    }
    const targetPriority = doneItems[targetDoneIdx].priority;
    const [moved] = nextDone.splice(dragDoneIdx, 1);
    nextDone.splice(targetDoneIdx, 0, { ...moved, priority: targetPriority });
  }

  const combined = [...nextOpen, ...nextDone].map((item, idx) => ({
    ...item,
    sortOrder: idx,
  }));

  return {
    nextItems: combined,
    updates: computeActionOrderUpdates(items, combined),
  };
}

export function moveActionItemStep(
  items: BankabilityAction[],
  itemId: string,
  direction: 'up' | 'down'
): { nextItems: BankabilityAction[]; updates: ActionOrderUpdate[] } {
  const openItems = items.filter((a) => !a.done);
  const idx = openItems.findIndex((a) => a.id === itemId);
  if (idx === -1) return { nextItems: items, updates: [] };
  const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= openItems.length) {
    return { nextItems: items, updates: [] };
  }
  return reorderActionItems(items, itemId, openItems[targetIdx].id);
}

export function setActionItemPriority(
  items: BankabilityAction[],
  itemId: string,
  priority: 1 | 2 | 3
): { nextItems: BankabilityAction[]; updates: ActionOrderUpdate[] } {
  const target = items.find((a) => a.id === itemId);
  if (!target || target.priority === priority) {
    return { nextItems: items, updates: [] };
  }
  const openItems = items
    .filter((a) => !a.done)
    .map((a) => (a.id === itemId ? { ...a, priority } : a));
  const doneItems = items
    .filter((a) => a.done)
    .map((a) => (a.id === itemId ? { ...a, priority } : a));

  openItems.sort((a, b) => a.priority - b.priority);
  const combined = [...openItems, ...doneItems].map((item, idx) => ({
    ...item,
    sortOrder: idx,
  }));
  return {
    nextItems: combined,
    updates: computeActionOrderUpdates(items, combined),
  };
}

