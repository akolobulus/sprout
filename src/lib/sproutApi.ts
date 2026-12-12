import type {
  BusinessAssessmentInput,
  ConfidenceLevel,
  DocType,
  FinancialSummary,
  SmeBusiness,
  SpecialistRole,
  TransactionSource,
  TransactionType,
} from '../types/sprout';

export interface SpecialistChatResponse {
  specialist: SpecialistRole;
  confidence: ConfidenceLevel;
  reply: string;
  citations: string[];
  recommendHumanReview: boolean;
}

export interface ExtractedTransactionItem {
  date: string;
  type: TransactionType;
  amountNgn: number;
  category: string;
  counterparty: string;
  description: string;
  source: TransactionSource;
}

export interface ExtractTransactionsResponse {
  transactions: ExtractedTransactionItem[];
  extractionNote: string;
}

export interface DraftDocumentResponse {
  title: string;
  content: string;
  guidanceNote: string;
}

export interface ConversationalAssessmentResponse {
  assessment: Partial<BusinessAssessmentInput>;
  empatheticSummary: string;
  topGapsFound: string[];
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data;
}

export function askSproutSpecialist(params: {
  message: string;
  specialistOverride?: SpecialistRole;
  business: SmeBusiness;
  financialSummary: FinancialSummary;
  history: Array<{ role: 'user' | 'assistant'; text: string }>;
}): Promise<SpecialistChatResponse> {
  return postJson<SpecialistChatResponse>('/api/sprout/chat', params);
}

export function extractTransactionsWithAI(params: {
  rawText?: string;
  imageBase64?: string;
  imageMimeType?: string;
}): Promise<ExtractTransactionsResponse> {
  return postJson<ExtractTransactionsResponse>('/api/sprout/extract', params);
}

export function draftDocumentWithAI(params: {
  docType: DocType;
  business: SmeBusiness;
  financialSummary: FinancialSummary;
  customFocus?: string;
}): Promise<DraftDocumentResponse> {
  return postJson<DraftDocumentResponse>('/api/sprout/draft', params);
}

export function assessBusinessFromConversation(params: {
  description: string;
  currentProfile?: Partial<BusinessAssessmentInput>;
}): Promise<ConversationalAssessmentResponse> {
  return postJson<ConversationalAssessmentResponse>('/api/sprout/assess', params);
}

export interface VoiceAgentToolCall {
  name: string;
  args: Record<string, unknown>;
}

export interface VoiceAgentResponse {
  transcript: string;
  toolCalls: VoiceAgentToolCall[];
  replyText: string;
}

export function runVoiceAgentCommand(params: {
  audioBase64?: string;
  audioMimeType?: string;
  transcript?: string;
  context: {
    activeSection: string;
    darkMode: boolean;
    business: Record<string, unknown> | null;
    businesses: Array<{ id: string; name: string }>;
    actionItems: Array<{ id: string; title: string; priority: number; done: boolean }>;
    dailyTasks: Array<{ id: string; title: string; done: boolean; category: string }>;
    recentTransactions: Array<{
      id: string;
      date: string;
      type: string;
      amountNgn: number;
      counterparty: string;
      verified: boolean;
    }>;
  };
}): Promise<VoiceAgentResponse> {
  return postJson<VoiceAgentResponse>('/api/sprout/voice-agent', params);
}

export function synthesizeAgentSpeech(text: string): Promise<{ audioBase64: string | null }> {
  return postJson<{ audioBase64: string | null }>('/api/sprout/tts', { text });
}

