import type { Timestamp } from 'firebase/firestore';

export const ID_PATTERN = /^[a-zA-Z0-9_\-]+$/;
export const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const BUSINESS_NAME_MAX_LENGTH = 100;
export const SECTOR_MAX_LENGTH = 60;
export const LOCATION_MAX_LENGTH = 80;
export const TX_CATEGORY_MAX_LENGTH = 50;
export const TX_COUNTERPARTY_MAX_LENGTH = 100;
export const TX_DESCRIPTION_MAX_LENGTH = 300;
export const ACTION_TITLE_MAX_LENGTH = 140;
export const DAILY_TASK_MAX_LENGTH = 140;
export const DOC_TITLE_MAX_LENGTH = 120;
export const DOC_CONTENT_MAX_LENGTH = 20000;
export const CHAT_TEXT_MAX_LENGTH = 8000;

export type BusinessStage = 'informal_trader' | 'registered_sme' | 'growth_startup';
export type LegalStructure = 'informal' | 'cac_business_name' | 'cac_ltd';
export type RecordKeepingMethod = 'whatsapp_alerts' | 'notebooks' | 'pos_slips' | 'spreadsheets';
export type MonthlyRevenueBand = 'under_250k' | '250k_1m' | '1m_5m' | 'over_5m';
export type FundingGoal =
  | 'working_capital'
  | 'equipment'
  | 'inventory'
  | 'contract_readiness'
  | 'seed_investment';
export type PlanTier = 'free' | 'pro';

export type TransactionType = 'inflow' | 'outflow';
export type TransactionSource = 'whatsapp_alert' | 'receipt_ocr' | 'statement_upload' | 'manual';

export type ActionCategory =
  | 'compliance'
  | 'bookkeeping'
  | 'planning'
  | 'banking'
  | 'legal'
  | 'operations';
export type DailyTaskCategory = 'sales' | 'records' | 'compliance' | 'operations';
export type DocType =
  | 'financial_statement'
  | 'business_plan'
  | 'business_model'
  | 'contract'
  | 'legal_template'
  | 'compliance_pack';

export type SpecialistRole =
  | 'router'
  | 'bookkeeping'
  | 'compliance'
  | 'planning'
  | 'contracts'
  | 'readiness';

export type ConfidenceLevel = 'high' | 'medium' | 'review_recommended';

export type WorkspaceSection =
  | 'overview'
  | 'assessment'
  | 'compliance'
  | 'ledger'
  | 'chat'
  | 'docs'
  | 'readiness'
  | 'experts'
  | 'profile';

export interface SmeBusiness {
  id: string;
  name: string;
  sector: string;
  location: string;
  businessStage: BusinessStage;
  legalStructure: LegalStructure;
  hasTin: boolean;
  hasBankAccount: boolean;
  hasContracts: boolean;
  hasOperationsDocs: boolean;
  recordKeepingMethod: RecordKeepingMethod;
  monthlyRevenueBand: MonthlyRevenueBand;
  fundingGoal: FundingGoal;
  planTier: PlanTier;
  ndpaConsent: boolean;
  ownerId: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface BusinessAssessmentInput {
  name: string;
  sector: string;
  location: string;
  businessStage: BusinessStage;
  legalStructure: LegalStructure;
  hasTin: boolean;
  hasBankAccount: boolean;
  hasContracts: boolean;
  hasOperationsDocs: boolean;
  recordKeepingMethod: RecordKeepingMethod;
  monthlyRevenueBand: MonthlyRevenueBand;
  fundingGoal: FundingGoal;
  ndpaConsent: boolean;
}

export interface LedgerTransaction {
  id: string;
  date: string;
  type: TransactionType;
  amountNgn: number;
  category: string;
  counterparty: string;
  description: string;
  source: TransactionSource;
  verified: boolean;
  businessId: string;
  ownerId: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface BankabilityAction {
  id: string;
  title: string;
  whyItMatters: string;
  category: ActionCategory;
  priority: 1 | 2 | 3;
  sortOrder?: number;
  estimatedCostNgn: number;
  estimatedTime: string;
  impactPoints: number;
  done: boolean;
  businessId: string;
  ownerId: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface DailyTask {
  id: string;
  title: string;
  dueLabel: string;
  category: DailyTaskCategory;
  done: boolean;
  businessId: string;
  ownerId: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface VettedExpert {
  id: string;
  name: string;
  credential: string;
  specialty: string;
  category: 'accounting' | 'tax' | 'legal' | 'operations';
  location: string;
  startingPriceNgn: number;
  turnaround: string;
  handles: string;
}

export interface ExpertRequest {
  id: string;
  expertId: string;
  expertName: string;
  specialty: string;
  startingPriceNgn: number;
  note: string;
  status: 'requested' | 'scheduled' | 'completed';
  businessId: string;
  ownerId: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface ComplianceGuide {
  id: string;
  title: string;
  appliesTo: string;
  officialCost: string;
  timeline: string;
  whyFinanciersCare: string;
  steps: Array<{ title: string; detail: string }>;
}

export interface SproutDocument {
  id: string;
  title: string;
  docType: DocType;
  content: string;
  guidanceNote: string;
  businessId: string;
  ownerId: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  specialist: SpecialistRole;
  confidence: ConfidenceLevel;
  citations: string[];
  businessId: string;
  ownerId: string;
  createdAt: Timestamp | null;
}

export interface SharedReadinessPack {
  id: string;
  businessId: string;
  businessName: string;
  sector: string;
  location: string;
  legalStructure: LegalStructure;
  hasTin: boolean;
  hasBankAccount: boolean;
  score: number;
  scoreBand: string;
  recordsScore: number;
  cashflowScore: number;
  complianceScore: number;
  planningScore: number;
  totalInflowNgn: number;
  totalOutflowNgn: number;
  verifiedTxCount: number;
  completedActionsCount: number;
  totalActionsCount: number;
  isActive: boolean;
  ownerId: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface SproutScoreBreakdown {
  total: number;
  band: 'Early Stage' | 'Building Proof' | 'Near Bankable' | 'Lender & Investor Ready';
  recordsScore: number;
  cashflowScore: number;
  complianceScore: number;
  planningScore: number;
  nextHighestImpactTip: string;
}

export interface FinancialSummary {
  totalInflowNgn: number;
  totalOutflowNgn: number;
  netCashflowNgn: number;
  profitMarginPct: number;
  verifiedCount: number;
  unverifiedCount: number;
  activeDaysCount: number;
  byCategory: Array<{ category: string; type: TransactionType; totalNgn: number; count: number }>;
}
