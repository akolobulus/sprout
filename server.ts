import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, type FunctionDeclaration } from '@google/genai';
import { routeSpecialistHeuristic } from './src/lib/sproutEngine.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getTtsGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const VOICE_AGENT_TOOLS: FunctionDeclaration[] = [
  {
    name: 'navigate_to_section',
    description:
      'Navigate the Sprout workspace to any section. Sections: overview (Today & Tasks), assessment (Check-in & Roadmap), compliance (Compliance Guide), ledger (Bookkeeping & Ledger), chat (AI Copilot), docs (Docs & Templates), readiness (Readiness Pack), experts (Vetted Experts), profile (Profile & Settings).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        section: {
          type: Type.STRING,
          description:
            'One of: overview, assessment, compliance, ledger, chat, docs, readiness, experts, profile',
        },
        openNewBusinessForm: {
          type: Type.BOOLEAN,
          description: 'Set true only when the user wants to create a brand new business profile.',
        },
      },
      required: ['section'],
    },
  },
  {
    name: 'add_daily_task',
    description: 'Add a daily operational business task on Today & Tasks.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'Short actionable task title.' },
        category: {
          type: Type.STRING,
          description: 'One of: records, sales, compliance, operations',
        },
        dueLabel: { type: Type.STRING, description: 'e.g. Today, Tomorrow, This week' },
      },
      required: ['title'],
    },
  },
  {
    name: 'toggle_daily_task',
    description: 'Mark an existing daily task as completed or incomplete.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        taskId: { type: Type.STRING, description: 'Exact task ID from context if known.' },
        titleQuery: { type: Type.STRING, description: 'Keywords matching the task title.' },
        done: { type: Type.BOOLEAN, description: 'True to mark complete, false to reopen.' },
      },
      required: ['done'],
    },
  },
  {
    name: 'delete_daily_task',
    description: 'Delete an existing daily task.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        taskId: { type: Type.STRING },
        titleQuery: { type: Type.STRING, description: 'Keywords matching the task title.' },
      },
    },
  },
  {
    name: 'log_transaction',
    description:
      'Add a business income (inflow) or expense (outflow) entry in Nigerian Naira to the Bookkeeping & Ledger.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        type: { type: Type.STRING, description: 'inflow or outflow' },
        amountNgn: { type: Type.NUMBER, description: 'Amount in Nigerian Naira (positive number).' },
        counterparty: { type: Type.STRING, description: 'Customer, vendor, or bank name.' },
        category: {
          type: Type.STRING,
          description:
            'One of: Sales & Transfers, Inventory & Stock, Logistics & Fuel, Rent & Utilities, Staff & Wages, Taxes & Levies, Other',
        },
        description: { type: Type.STRING, description: 'Brief note about the transaction.' },
        date: { type: Type.STRING, description: 'YYYY-MM-DD date (defaults to today).' },
        verified: { type: Type.BOOLEAN, description: 'Whether it has bank/receipt proof.' },
        source: {
          type: Type.STRING,
          description: 'One of: whatsapp_alert, manual, receipt_ocr, statement_upload',
        },
      },
      required: ['type', 'amountNgn', 'counterparty'],
    },
  },
  {
    name: 'toggle_transaction_verified',
    description: 'Mark a ledger transaction as verified or unverified.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        txId: { type: Type.STRING },
        counterpartyQuery: { type: Type.STRING },
        verified: { type: Type.BOOLEAN },
      },
      required: ['verified'],
    },
  },
  {
    name: 'toggle_roadmap_action',
    description: 'Mark a roadmap priority milestone as completed or incomplete.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        itemId: { type: Type.STRING, description: 'Exact roadmap item ID from context if known.' },
        titleQuery: { type: Type.STRING, description: 'Keywords matching the roadmap item title.' },
        done: { type: Type.BOOLEAN },
      },
      required: ['done'],
    },
  },
  {
    name: 'reorder_roadmap_action',
    description:
      'Rearrange or reprioritize a Priority Roadmap item (move to top/bottom/up/down, or set priority 1, 2, or 3).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        itemId: { type: Type.STRING, description: 'Exact roadmap item ID from context if known.' },
        titleQuery: { type: Type.STRING, description: 'Keywords matching the roadmap item.' },
        position: {
          type: Type.STRING,
          description: 'Optional position move: top, bottom, up, or down.',
        },
        targetPriority: {
          type: Type.NUMBER,
          description: 'Optional priority tier: 1, 2, or 3.',
        },
      },
    },
  },
  {
    name: 'update_business_profile',
    description:
      'Update fields on the active business profile (e.g. mark TIN active, CAC Business Name or Ltd, dedicated bank account, contracts, SOPs, name, location, sector, fundingGoal, planTier).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING },
        sector: { type: Type.STRING },
        location: { type: Type.STRING },
        businessStage: {
          type: Type.STRING,
          description: 'informal_trader | registered_sme | growth_startup',
        },
        legalStructure: {
          type: Type.STRING,
          description: 'informal | cac_business_name | cac_ltd',
        },
        hasTin: { type: Type.BOOLEAN },
        hasBankAccount: { type: Type.BOOLEAN },
        hasContracts: { type: Type.BOOLEAN },
        hasOperationsDocs: { type: Type.BOOLEAN },
        fundingGoal: {
          type: Type.STRING,
          description:
            'working_capital | equipment | inventory | contract_readiness | seed_investment',
        },
        planTier: { type: Type.STRING, description: 'free or pro' },
      },
    },
  },
  {
    name: 'load_sample_business',
    description: 'Load the sample Lagos SME demo business into the workspace.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        confirm: { type: Type.BOOLEAN },
      },
    },
  },
  {
    name: 'switch_business',
    description: 'Switch active business profile when the user owns multiple businesses.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        businessId: { type: Type.STRING },
        nameQuery: { type: Type.STRING },
      },
    },
  },
  {
    name: 'generate_document',
    description:
      'Draft and save a business document or legal template (financial statement, business plan, business model canvas, supply contract, NDA/offer/cofounder legal template, or compliance checklist) and open Docs & Templates.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        docType: {
          type: Type.STRING,
          description:
            'One of: financial_statement, business_plan, business_model, contract, legal_template, compliance_pack',
        },
        customFocus: { type: Type.STRING, description: 'Optional specific focus or template style.' },
      },
      required: ['docType'],
    },
  },
  {
    name: 'publish_readiness_pack',
    description:
      'Publish/refresh the Shareable Readiness Pack link, preview it as a lender, revoke it, or re-enable it.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        action: { type: Type.STRING, description: 'One of: publish, preview, revoke, enable' },
      },
      required: ['action'],
    },
  },
  {
    name: 'request_vetted_expert',
    description:
      'Submit a consultation request to a vetted Nigerian accountant, tax consultant, CAC lawyer, or HR/operations pro.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        expertCategoryOrName: {
          type: Type.STRING,
          description: 'accounting, tax, legal, operations, or expert name',
        },
        note: { type: Type.STRING, description: 'Brief note describing what help is needed.' },
      },
      required: ['expertCategoryOrName', 'note'],
    },
  },
  {
    name: 'ask_specialist_copilot',
    description:
      'Send a detailed business, tax, CAC, bookkeeping, or legal question to the AI Copilot chat thread and open AI Copilot.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        question: { type: Type.STRING },
      },
      required: ['question'],
    },
  },
  {
    name: 'toggle_dark_mode',
    description: 'Switch the app appearance between light mode and dark mode.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        enabled: { type: Type.BOOLEAN, description: 'True for dark mode, false for light mode.' },
      },
      required: ['enabled'],
    },
  },
  {
    name: 'open_app_tour',
    description: 'Open or close the guided app tour.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        open: { type: Type.BOOLEAN },
      },
      required: ['open'],
    },
  },
];

function formatGeminiError(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  let detail = raw.trim();
  try {
    const outer = JSON.parse(detail) as { error?: { message?: string } | string; message?: string };
    if (typeof outer?.error === 'object' && outer.error?.message) {
      detail = outer.error.message;
    } else if (typeof outer?.error === 'string') {
      try {
        const inner = JSON.parse(outer.error) as { error?: { message?: string }; message?: string };
        detail = inner?.error?.message || inner?.message || outer.error;
      } catch {
        detail = outer.error;
      }
    } else if (outer?.message) {
      detail = outer.message;
    }
  } catch {
    // plain string
  }
  const lower = detail.toLowerCase();
  if (lower.includes('high demand') || lower.includes('unavailable') || lower.includes('503')) {
    return 'The AI specialist model is experiencing temporary high demand. Please retry in a few seconds.';
  }
  if (lower.includes('quota') || lower.includes('429')) {
    return 'AI request limit reached. Please wait a moment and try again.';
  }
  if (lower.includes('api key') || lower.includes('permission') || lower.includes('401') || lower.includes('403')) {
    return 'Server Gemini API key could not be authenticated. Check GEMINI_API_KEY in Settings > Secrets.';
  }
  return detail || fallback;
}

function isTransientDemandError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err ?? '')).toLowerCase();
  return (
    msg.includes('503') ||
    msg.includes('unavailable') ||
    msg.includes('high demand') ||
    msg.includes('429') ||
    msg.includes('resource_exhausted') ||
    msg.includes('overloaded')
  );
}

async function generateContentResilient(
  ai: GoogleGenAI,
  primaryModel: string,
  fallbackModel: string,
  params: Omit<Parameters<GoogleGenAI['models']['generateContent']>[0], 'model'>
) {
  try {
    return await ai.models.generateContent({
      ...params,
      model: primaryModel,
    });
  } catch (err) {
    if (fallbackModel && fallbackModel !== primaryModel && isTransientDemandError(err)) {
      return await ai.models.generateContent({
        ...params,
        model: fallbackModel,
      });
    }
    throw err;
  }
}

function extractTextFromResponse(resp: {
  candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
}): string {
  const parts = resp.candidates?.[0]?.content?.parts ?? [];
  return parts
    .map((p) => (typeof p.text === 'string' ? p.text : ''))
    .join('')
    .trim();
}

function getSpecialistSystemPrompt(specialist: string): string {
  const base = `You are Sprout, an AI bankability agent helping Nigerian small and medium businesses (SMEs) get organized for loans, grants, and corporate contracts.
Be practical, concise, accurate to Nigerian context (Naira ₦, CAC CAMA 2020, FIRS & State IRS/LIRS, SMEDAN, CBN/BOI MSME schemes, NDPA).
Always label legal/tax/financial drafts as guidance and note that lenders make final financing decisions.`;

  switch (specialist) {
    case 'bookkeeping':
      return `${base}\nYou are the Bookkeeping & Reporting Specialist. Focus on double-entry clarity, separating owner drawings from shop expenses, P&L ratios, and reconciling WhatsApp transfer alerts and POS settlements.`;
    case 'compliance':
      return `${base}\nYou are the CAC & Tax Compliance Specialist. Focus on CAC Business Name vs Limited Liability (CAMA 2020), FIRS TIN, VAT threshold (₦25M turnover threshold), Company Income Tax (small business exemption under ₦25M), PAYE, and State IRS filings. Flag high-stakes edge cases with confidence: "review_recommended".`;
    case 'planning':
      return `${base}\nYou are the Business Plan & Projections Specialist. Build concrete Naira revenue, COGS, operating margin, and break-even scenarios tailored to the SME's sector.`;
    case 'contracts':
      return `${base}\nYou are the Contracts & Clauses Specialist. Draft clear Nigerian commercial clauses (wholesale supply, payment milestones, delivery risk, NDA, simple staff letters) and flag where a licensed lawyer review is advised.`;
    case 'readiness':
      return `${base}\nYou are the Funding Readiness Specialist. Explain what Nigerian microfinance banks, commercial banks, BOI, and grant programs look for in a Readiness Pack and how to organize missing documentation.`;
    default:
      return `${base}\nRoute the user's question to the most appropriate domain (bookkeeping, compliance, planning, contracts, or readiness) and give a concrete next step.`;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'sprout-api' });
  });

  // 1. Specialist Router Chat Endpoint
  app.post('/api/sprout/chat', async (req: Request, res: Response) => {
    try {
      const { message, specialistOverride, business, financialSummary, history } =
        req.body ?? {};

      if (typeof message !== 'string' || !message.trim()) {
        res.status(400).json({ error: 'Please enter a message for Sprout.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'GEMINI_API_KEY is not configured on the server. Add your Gemini API key in Settings > Secrets to enable AI specialist responses.',
        });
        return;
      }

      const chosenSpecialist =
        specialistOverride && specialistOverride !== 'router'
          ? String(specialistOverride)
          : routeSpecialistHeuristic(message);

      const historySnippet = Array.isArray(history)
        ? history
            .slice(-6)
            .map((h: { role?: string; text?: string }) => `${h.role ?? 'user'}: ${String(h.text ?? '').slice(0, 400)}`)
            .join('\n')
        : '';

      const contextPrompt = `Business Profile:
- Name: ${business?.name ?? 'Nigerian SME'}
- Sector: ${business?.sector ?? 'General Trade'} (${business?.location ?? 'Nigeria'})
- Legal Structure: ${business?.legalStructure ?? 'informal'}
- Has TIN: ${Boolean(business?.hasTin)} | Dedicated Bank Account: ${Boolean(business?.hasBankAccount)}
- Logged Inflows: ₦${Number(financialSummary?.totalInflowNgn ?? 0).toLocaleString('en-NG')} | Outflows: ₦${Number(financialSummary?.totalOutflowNgn ?? 0).toLocaleString('en-NG')} | Verified Entries: ${financialSummary?.verifiedCount ?? 0}

Recent conversation:
${historySnippet || 'None'}

User message:
${message.trim()}`;

      const response = await generateContentResilient(
        ai,
        'gemini-4-hydrogen',
        'gemini-3.5-flash-lite',
        {
          contents: contextPrompt,
          config: {
            systemInstruction: getSpecialistSystemPrompt(chosenSpecialist),
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                specialist: {
                  type: Type.STRING,
                  description: 'One of: bookkeeping, compliance, planning, contracts, readiness',
                },
                confidence: {
                  type: Type.STRING,
                  description: 'One of: high, medium, review_recommended',
                },
                reply: {
                  type: Type.STRING,
                  description: 'Clear, structured practical response for the SME owner in plain text or light markdown.',
                },
                citations: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: '1 to 3 concrete Nigerian regulatory or standard references (e.g. CAC CAMA 2020, FIRS Small Business Tax Guide).',
                },
                recommendHumanReview: {
                  type: Type.BOOLEAN,
                  description: 'True if the question involves complex tax filings, legal disputes, or formal loan guarantees.',
                },
              },
              required: ['specialist', 'confidence', 'reply', 'citations', 'recommendHumanReview'],
            },
          },
        }
      );

      const rawJson = extractTextFromResponse(response) || '{}';
      const parsed = JSON.parse(rawJson) as {
        specialist?: string;
        confidence?: string;
        reply?: string;
        citations?: string[];
        recommendHumanReview?: boolean;
      };

      const validSpecialists = ['bookkeeping', 'compliance', 'planning', 'contracts', 'readiness'];
      const specialist = validSpecialists.includes(String(parsed.specialist))
        ? parsed.specialist
        : chosenSpecialist === 'router'
          ? 'readiness'
          : chosenSpecialist;

      const validConfidence = ['high', 'medium', 'review_recommended'];
      const confidence = parsed.recommendHumanReview
        ? 'review_recommended'
        : validConfidence.includes(String(parsed.confidence))
          ? parsed.confidence
          : 'medium';

      res.json({
        specialist,
        confidence,
        reply: parsed.reply || 'I could not generate a response. Please rephrase your question.',
        citations: Array.isArray(parsed.citations) ? parsed.citations.slice(0, 5) : [],
        recommendHumanReview: Boolean(parsed.recommendHumanReview),
      });
    } catch (err) {
      const msg = formatGeminiError(err, 'AI specialist request failed.');
      console.error('Sprout chat error:', err);
      res.status(502).json({ error: msg });
    }
  });

  // 2. OCR & WhatsApp Alert Extraction Endpoint
  app.post('/api/sprout/extract', async (req: Request, res: Response) => {
    try {
      const { rawText, imageBase64, imageMimeType } = req.body ?? {};
      const hasText = typeof rawText === 'string' && rawText.trim().length > 0;
      const hasImage = typeof imageBase64 === 'string' && imageBase64.trim().length > 0;

      if (!hasText && !hasImage) {
        res.status(400).json({ error: 'Provide WhatsApp transfer alert text or upload a receipt/statement image.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'GEMINI_API_KEY is not configured on the server. Add your Gemini API key in Settings > Secrets to run AI OCR extraction.',
        });
        return;
      }

      const todayIso = new Date().toISOString().slice(0, 10);
      const instruction = `You are Sprout's extraction and transaction classifier for Nigerian SMEs.
Extract every business transaction from the provided Nigerian bank alert text, WhatsApp sales note, POS slip, or receipt/statement image.
Today's fallback date is ${todayIso}. Use YYYY-MM-DD format.
Allowed categories: "Sales & Transfers", "Inventory & Stock", "Logistics & Fuel", "Rent & Utilities", "Staff & Wages", "Taxes & Levies", "Other".
Allowed source: "whatsapp_alert", "receipt_ocr", "statement_upload".`;

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
      if (hasImage) {
        parts.push({
          inlineData: {
            mimeType: typeof imageMimeType === 'string' && imageMimeType ? imageMimeType : 'image/jpeg',
            data: imageBase64,
          },
        });
      }
      parts.push({
        text: hasText
          ? `Extract transactions from this message or note:\n${rawText.trim()}`
          : 'Extract all transactions visible on this receipt, POS slip, or bank statement screenshot.',
      });

      const response = await generateContentResilient(
        ai,
        'gemini-4-hydrogen',
        'gemini-3.5-flash-lite',
        {
          contents: { parts },
          config: {
            systemInstruction: instruction,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                transactions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      date: { type: Type.STRING },
                      type: { type: Type.STRING, description: 'inflow or outflow' },
                      amountNgn: { type: Type.NUMBER },
                      category: { type: Type.STRING },
                      counterparty: { type: Type.STRING },
                      description: { type: Type.STRING },
                      source: { type: Type.STRING },
                    },
                    required: ['date', 'type', 'amountNgn', 'category', 'counterparty', 'description', 'source'],
                  },
                },
                extractionNote: { type: Type.STRING },
              },
              required: ['transactions', 'extractionNote'],
            },
          },
        }
      );

      const parsed = JSON.parse(extractTextFromResponse(response) || '{}') as {
        transactions?: Array<{
          date?: string;
          type?: string;
          amountNgn?: number;
          category?: string;
          counterparty?: string;
          description?: string;
          source?: string;
        }>;
        extractionNote?: string;
      };

      res.json({
        transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
        extractionNote: parsed.extractionNote ?? 'Extracted by Sprout AI classifier.',
      });
    } catch (err) {
      const msg = formatGeminiError(err, 'Failed to extract transaction details.');
      console.error('Sprout extract error:', err);
      res.status(502).json({ error: msg });
    }
  });

  // 3. Document Drafting Endpoint (Statements, Business Plan, Contracts, Compliance Pack)
  app.post('/api/sprout/draft', async (req: Request, res: Response) => {
    try {
      const { docType, business, financialSummary, customFocus } = req.body ?? {};
      if (!docType) {
        res.status(400).json({ error: 'Document type is required.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'GEMINI_API_KEY is not configured on the server. Add your Gemini API key in Settings > Secrets to draft documents with AI.',
        });
        return;
      }

      const docGuidanceByType: Record<string, string> = {
        financial_statement:
          'Income Statement, Cash-Flow Summary, and Operating Ratios grounded strictly in the provided Naira figures.',
        business_plan:
          '12-month growth plan, market positioning, revenue projection, and financing use-of-funds breakdown.',
        business_model:
          'Structured Business Model Canvas (Customer Segments, Value Proposition, Channels, Revenue Streams, Cost Structure, Unit Economics in Naira).',
        contract:
          'Clear Nigerian commercial supply/service agreement with delivery schedule, milestone payment clauses, and termination/dispute terms.',
        legal_template:
          'Clear Nigerian SME/Startup legal agreement template (e.g., Mutual NDA, Co-founder Equity/IP Deed, or Staff Offer Letter) with fillable [BRACKETS] and lawyer review disclaimer.',
        compliance_pack:
          'CAC, FIRS TIN/Tax Exemption, State IRS PAYE, and Bank Readiness dossier checklist tailored to this business.',
      };

      const prompt = `Draft a practical, lender- and investor-grade Nigerian business document of type "${docType}" (${docGuidanceByType[String(docType)] ?? 'Business Document'}).
Business: ${business?.name ?? 'Nigerian SME'}, Stage: ${business?.businessStage ?? 'registered_sme'}, Sector: ${business?.sector ?? 'Trade'}, Location: ${business?.location ?? 'Lagos'}
Legal Status: ${business?.legalStructure ?? 'informal'}, TIN: ${Boolean(business?.hasTin)}, Bank Account: ${Boolean(business?.hasBankAccount)}
Funding Goal: ${business?.fundingGoal ?? 'working_capital'}
Total Logged Inflow: ₦${Number(financialSummary?.totalInflowNgn ?? 0).toLocaleString('en-NG')}
Total Logged Outflow: ₦${Number(financialSummary?.totalOutflowNgn ?? 0).toLocaleString('en-NG')}
Net Cash Flow: ₦${Number(financialSummary?.netCashflowNgn ?? 0).toLocaleString('en-NG')}
Additional owner instructions: ${customFocus ? String(customFocus).slice(0, 500) : 'None'}

Produce a clear, cleanly structured plain-text document with Naira (₦) figures and a short guidance disclaimer.`;

      const response = await generateContentResilient(
        ai,
        'gemini-4-hydrogen',
        'gemini-3.5-flash-lite',
        {
          contents: prompt,
          config: {
            systemInstruction:
              'You are Sprout Document Drafter for Nigerian SMEs and early-stage startups. Write crisp, realistic, lender- and investor-friendly business documents grounded strictly in the provided figures (never invent false historical bank balances).',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                content: { type: Type.STRING },
                guidanceNote: { type: Type.STRING },
              },
              required: ['title', 'content', 'guidanceNote'],
            },
          },
        }
      );

      const parsed = JSON.parse(extractTextFromResponse(response) || '{}') as {
        title?: string;
        content?: string;
        guidanceNote?: string;
      };

      res.json({
        title: parsed.title || 'Sprout Draft Document',
        content: parsed.content || '',
        guidanceNote:
          parsed.guidanceNote ||
          'Guidance draft prepared by Sprout. Optional licensed professional review (₦35,000) available before official submission.',
      });
    } catch (err) {
      const msg = formatGeminiError(err, 'Failed to draft document.');
      console.error('Sprout draft error:', err);
      res.status(502).json({ error: msg });
    }
  });

  // 4. Conversational Business Bankability Assessment Endpoint
  app.post('/api/sprout/assess', async (req: Request, res: Response) => {
    try {
      const { description, currentProfile } = req.body ?? {};
      if (typeof description !== 'string' || !description.trim()) {
        res.status(400).json({ error: 'Tell Sprout a bit about your business first.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'GEMINI_API_KEY is not configured on the server. Add your Gemini API key in Settings > Secrets to use AI conversational assessment.',
        });
        return;
      }

      const prompt = `A Nigerian founder described their business in plain language:
"${description.trim().slice(0, 2000)}"

Current fallback profile: ${JSON.stringify(currentProfile ?? {})}

Extract structured bankability profile fields and write a warm, empathetic 2-sentence reflection acknowledging their progress and naming the top 2–4 bankability gaps (across registration, tax, records, financials/plan, legal contracts, operations).`;

      const response = await generateContentResilient(
        ai,
        'gemini-4-hydrogen',
        'gemini-3.5-flash-lite',
        {
          contents: prompt,
          config: {
            systemInstruction:
              'You are Sprout, an empathetic Nigerian SME & startup bankability assistant. Be warm, never condescending, and map founder descriptions accurately into allowed enum values.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                businessStage: {
                  type: Type.STRING,
                  description: 'informal_trader | registered_sme | growth_startup',
                },
                legalStructure: {
                  type: Type.STRING,
                  description: 'informal | cac_business_name | cac_ltd',
                },
                hasTin: { type: Type.BOOLEAN },
                hasBankAccount: { type: Type.BOOLEAN },
                hasContracts: { type: Type.BOOLEAN },
                hasOperationsDocs: { type: Type.BOOLEAN },
                recordKeepingMethod: {
                  type: Type.STRING,
                  description: 'whatsapp_alerts | notebooks | pos_slips | spreadsheets',
                },
                monthlyRevenueBand: {
                  type: Type.STRING,
                  description: 'under_250k | 250k_1m | 1m_5m | over_5m',
                },
                fundingGoal: {
                  type: Type.STRING,
                  description: 'working_capital | equipment | inventory | contract_readiness | seed_investment',
                },
                sector: { type: Type.STRING },
                location: { type: Type.STRING },
                empatheticSummary: { type: Type.STRING },
                topGapsFound: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: [
                'businessStage',
                'legalStructure',
                'hasTin',
                'hasBankAccount',
                'hasContracts',
                'hasOperationsDocs',
                'recordKeepingMethod',
                'monthlyRevenueBand',
                'fundingGoal',
                'empatheticSummary',
                'topGapsFound',
              ],
            },
          },
        }
      );

      const parsed = JSON.parse(extractTextFromResponse(response) || '{}') as Record<string, unknown>;
      res.json({
        assessment: {
          businessStage: parsed.businessStage,
          legalStructure: parsed.legalStructure,
          hasTin: Boolean(parsed.hasTin),
          hasBankAccount: Boolean(parsed.hasBankAccount),
          hasContracts: Boolean(parsed.hasContracts),
          hasOperationsDocs: Boolean(parsed.hasOperationsDocs),
          recordKeepingMethod: parsed.recordKeepingMethod,
          monthlyRevenueBand: parsed.monthlyRevenueBand,
          fundingGoal: parsed.fundingGoal,
          ...(typeof parsed.sector === 'string' && parsed.sector.trim()
            ? { sector: parsed.sector.trim().slice(0, 60) }
            : {}),
          ...(typeof parsed.location === 'string' && parsed.location.trim()
            ? { location: parsed.location.trim().slice(0, 80) }
            : {}),
        },
        empatheticSummary:
          typeof parsed.empatheticSummary === 'string'
            ? parsed.empatheticSummary
            : 'We captured your business setup and mapped out what lenders look for first.',
        topGapsFound: Array.isArray(parsed.topGapsFound)
          ? parsed.topGapsFound.map((g) => String(g)).slice(0, 6)
          : [],
      });
    } catch (err) {
      const msg = formatGeminiError(err, 'Failed to assess business description.');
      console.error('Sprout assess error:', err);
      res.status(502).json({ error: msg });
    }
  });

  // 5. Voice & App Action Agent Endpoint (Audio Transcription + Gemini Function Calling)
  app.post('/api/sprout/voice-agent', async (req: Request, res: Response) => {
    try {
      const { audioBase64, audioMimeType, transcript, context } = req.body ?? {};
      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'GEMINI_API_KEY is not configured on the server. Add your Gemini API key in Settings > Secrets to use the Sprout Voice Agent.',
        });
        return;
      }

      let userText = typeof transcript === 'string' ? transcript.trim() : '';

      if (!userText && typeof audioBase64 === 'string' && audioBase64.trim()) {
        const cleanMime =
          typeof audioMimeType === 'string' && audioMimeType.trim()
            ? audioMimeType.split(';')[0].trim()
            : 'audio/webm';
        const transcribeResp = await generateContentResilient(
          ai,
          'gemini-3.5-transcribe',
          'gemini-3.5-flash-lite',
          {
            contents: {
              parts: [
                {
                  inlineData: {
                    mimeType: cleanMime,
                    data: audioBase64,
                  },
                },
                {
                  text: 'Transcribe this spoken voice command for the Sprout Nigerian SME app accurately. Keep Naira amounts, names, and app commands clear. Output only the spoken words.',
                },
              ],
            },
          }
        );
        userText = extractTextFromResponse(transcribeResp);
      }

      if (!userText) {
        res.status(400).json({ error: 'Could not hear a voice command. Try speaking again or typing below.' });
        return;
      }

      const todayIso = new Date().toISOString().slice(0, 10);
      const compactContext = {
        today: todayIso,
        activeSection: context?.activeSection ?? 'overview',
        darkMode: Boolean(context?.darkMode),
        business: context?.business ?? null,
        businesses: Array.isArray(context?.businesses) ? context.businesses.slice(0, 10) : [],
        actionItems: Array.isArray(context?.actionItems) ? context.actionItems.slice(0, 15) : [],
        dailyTasks: Array.isArray(context?.dailyTasks) ? context.dailyTasks.slice(0, 15) : [],
        recentTransactions: Array.isArray(context?.recentTransactions)
          ? context.recentTransactions.slice(0, 10)
          : [],
      };

      const systemInstruction = `You are Sprout Voice Agent, an action-first on-app assistant for Nigerian SMEs inside the Sprout web app.
You can navigate to any screen and execute real tasks across the app using your declared tools.
Rules:
- When the user asks to go somewhere, open a tab, add/complete/delete a task, log/verify a transaction, reorder/complete a roadmap priority, update business details (like TIN, CAC, bank account, Pro plan), draft a document, publish/preview the Readiness Pack, request a vetted expert, toggle dark mode, or send a question to AI Copilot: CALL THE CORRESPONDING TOOL(S) immediately.
- You may call multiple tools in one turn (for example: log_transaction and then navigate_to_section("ledger")).
- Keep any spoken/text reply concise (1–2 short plain sentences).`;

      const agentPrompt = `Current app state:
${JSON.stringify(compactContext)}

User voice/text command:
"${userText.slice(0, 2000)}"`;

      const agentResp = await generateContentResilient(
        ai,
        'gemini-4-hydrogen',
        'gemini-3.5-flash-lite',
        {
          contents: agentPrompt,
          config: {
            systemInstruction,
            tools: [{ functionDeclarations: VOICE_AGENT_TOOLS }],
          },
        }
      );

      const toolCalls = (agentResp.functionCalls ?? []).map((fc) => ({
        name: fc.name ?? '',
        args: (fc.args ?? {}) as Record<string, unknown>,
      }));

      res.json({
        transcript: userText,
        toolCalls,
        replyText: extractTextFromResponse(agentResp),
      });
    } catch (err) {
      const msg = formatGeminiError(err, 'Voice agent could not process that request.');
      console.error('Sprout voice-agent error:', err);
      res.status(502).json({ error: msg });
    }
  });

  // 6. Voice Agent Text-to-Speech Endpoint (gemini-3.8-flash-lite-tts via v1beta)
  app.post('/api/sprout/tts', async (req: Request, res: Response) => {
    try {
      const { text } = req.body ?? {};
      const cleanText = typeof text === 'string' ? text.trim().slice(0, 500) : '';
      if (!cleanText) {
        res.status(400).json({ error: 'Text is required for speech output.' });
        return;
      }

      const ttsAi = getTtsGeminiClient();
      if (!ttsAi) {
        res.status(503).json({ error: 'GEMINI_API_KEY is not configured.' });
        return;
      }

      const ttsResp = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: cleanText,
                speechMetadata: {
                  style: 'Warm, clear, helpful Nigerian business assistant',
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      });

      const audioBase64 =
        ttsResp.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data ?? null;

      res.json({ audioBase64 });
    } catch (err) {
      const msg = formatGeminiError(err, 'Could not synthesize speech.');
      console.error('Sprout TTS error:', err);
      res.status(502).json({ error: msg });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sprout server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
