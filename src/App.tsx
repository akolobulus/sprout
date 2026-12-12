import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { AlertCircle, LogOut, Menu, RefreshCw, Sparkles, User as UserIcon } from 'lucide-react';
import { auth } from './lib/firebase';
import {
  askSproutSpecialist,
  draftDocumentWithAI,
  runVoiceAgentCommand,
  synthesizeAgentSpeech,
  type VoiceAgentToolCall,
} from './lib/sproutApi';
import {
  buildSampleLagosBusiness,
  calculateSproutCreditScore,
  generateGapPlan,
  getNextPriorityTip,
  moveActionItemStep,
  reorderActionItems,
  setActionItemPriority,
  summarizeFinancials,
  validateBusinessName,
  validateDailyTaskTitle,
  validateLocation,
  validateSector,
  validateTransactionInput,
  VETTED_EXPERTS,
  type ActionOrderUpdate,
} from './lib/sproutEngine';
import {
  addChatMessage,
  addDailyTask,
  addTransaction,
  createBusinessWithAssessment,
  deleteBusinessData,
  deleteDailyTask,
  deleteDocument,
  deleteTransaction,
  getPublicSharedPack,
  publishOrRefreshSharedPack,
  reorderActionItemsInCloud,
  requestVettedExpert,
  saveDocument,
  seedSampleBusinessToCloud,
  setSharedPackActive,
  subscribeToActionItems,
  subscribeToBusinesses,
  subscribeToChatMessages,
  subscribeToDailyTasks,
  subscribeToDocuments,
  subscribeToExpertRequests,
  subscribeToSharedPacksForBusiness,
  subscribeToTransactions,
  toggleActionItemDone,
  toggleDailyTaskDone,
  toggleTransactionVerified,
  updateBusinessAssessment,
  updateBusinessPlanTier,
} from './lib/sproutService';
import type {
  BankabilityAction,
  BusinessAssessmentInput,
  ChatMessage,
  ConfidenceLevel,
  DailyTask,
  DailyTaskCategory,
  DocType,
  ExpertRequest,
  LedgerTransaction,
  PlanTier,
  SharedReadinessPack,
  SmeBusiness,
  SpecialistRole,
  SproutDocument,
  TransactionSource,
  TransactionType,
  VettedExpert,
  WorkspaceSection,
} from './types/sprout';
import { AppTourModal } from './components/AppTourModal';
import { AssessmentPlanView } from './components/AssessmentPlanView';
import { AuthScreen } from './components/AuthScreen';
import { ComplianceGuideView } from './components/ComplianceGuideView';
import { ConfirmDialog } from './components/ConfirmDialog';
import { DocsTemplatesView } from './components/DocsTemplatesView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExpertsDirectoryView } from './components/ExpertsDirectoryView';
import { LandingPage } from './components/LandingPage';
import { LedgerView } from './components/LedgerView';
import { OverviewView } from './components/OverviewView';
import { ProfileSettingsView } from './components/ProfileSettingsView';
import { PublicReadinessPackView } from './components/PublicReadinessPackView';
import { ReadinessPackView } from './components/ReadinessPackView';
import { Sidebar } from './components/Sidebar';
import { SpecialistChatView } from './components/SpecialistChatView';
import { TeamPage } from './components/TeamPage';
import {
  VoiceAgentWidget,
  type VoiceAgentExecutionResult,
} from './components/VoiceAgentWidget';

const THEME_STORAGE_KEY = 'sprout-theme';
const TOUR_STORAGE_PREFIX = 'sprout-tour-done-';

function getInitialDarkMode(): boolean {
  if (typeof window === 'undefined') return false;
  const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (saved === 'dark') return true;
  if (saved === 'light') return false;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
}

function getPackIdFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const id = new URLSearchParams(window.location.search).get('pack');
  return id ? id.trim() : null;
}

function hasAutostartParam(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

function hasTourParam(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('tour') === '1';
}

function setPackParamInUrl(packId: string | null): void {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  if (packId) {
    url.searchParams.set('pack', packId);
  } else {
    url.searchParams.delete('pack');
  }
  window.history.replaceState({}, '', url.toString());
}

function formatSyncError(raw: string): string {
  let detail = raw;
  try {
    const parsed = JSON.parse(raw) as { error?: string };
    if (typeof parsed?.error === 'string' && parsed.error.trim()) {
      detail = parsed.error.trim();
    }
  } catch {
    // raw is already plain text
  }

  const lower = detail.toLowerCase();
  if (lower.includes('offline') || lower.includes('unavailable') || lower.includes('network')) {
    return 'Unable to reach Cloud Firestore. Check your connection and try again.';
  }
  if (lower.includes('resource-exhausted') || lower.includes('quota')) {
    return 'Cloud Firestore quota exceeded for this project. Please try again later.';
  }
  if (lower.includes('permission-denied') || lower.includes('insufficient permissions')) {
    return 'Permission denied while syncing your business data. Please refresh or sign in again.';
  }
  if (lower.includes('failed-precondition')) {
    return 'Database query is not ready yet. Please try again in a moment.';
  }
  return detail || 'Something went wrong syncing your workspace. Please try again.';
}

function makeDemoPackFromState(
  business: SmeBusiness,
  transactions: LedgerTransaction[],
  actionItems: BankabilityAction[],
  documents: SproutDocument[],
  id = 'demo-preview',
  isActive = true
): SharedReadinessPack {
  const score = calculateSproutCreditScore(business, transactions, actionItems, documents);
  const summary = summarizeFinancials(transactions);
  return {
    id,
    businessId: business.id,
    businessName: business.name,
    sector: business.sector,
    location: business.location,
    legalStructure: business.legalStructure,
    hasTin: business.hasTin,
    hasBankAccount: business.hasBankAccount,
    score: Math.round(score.total),
    scoreBand: score.band,
    recordsScore: Math.round(score.recordsScore),
    cashflowScore: Math.round(score.cashflowScore),
    complianceScore: Math.round(score.complianceScore),
    planningScore: Math.round(score.planningScore),
    totalInflowNgn: Math.round(summary.totalInflowNgn),
    totalOutflowNgn: Math.round(summary.totalOutflowNgn),
    verifiedTxCount: Math.round(summary.verifiedCount),
    completedActionsCount: actionItems.filter((a) => a.done).length,
    totalActionsCount: actionItems.length,
    isActive,
    ownerId: business.ownerId,
    createdAt: null,
    updatedAt: null,
  };
}

function SproutApp() {
  const [darkMode, setDarkMode] = useState<boolean>(getInitialDarkMode);
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profileDisplayName, setProfileDisplayName] = useState<string | null>(null);

  const [signedOutView, setSignedOutView] = useState<'landing' | 'team' | 'auth'>('landing');
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'signup'>('login');
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // Public lender view (?pack=<id>)
  const [publicPackId, setPublicPackId] = useState<string | null>(getPackIdFromUrl);
  const [publicPack, setPublicPack] = useState<SharedReadinessPack | null>(null);
  const [publicPackLoading, setPublicPackLoading] = useState(false);
  const [publicPackError, setPublicPackError] = useState<string | null>(null);

  // Demo sandbox mode (?autostart=1 or user clicks Explore live demo)
  const [isDemoMode, setIsDemoMode] = useState<boolean>(hasAutostartParam);
  const [demoBusinesses, setDemoBusinesses] = useState<SmeBusiness[]>(() =>
    hasAutostartParam() ? [buildSampleLagosBusiness('demo-user').business] : []
  );
  const [demoTransactionsByBiz, setDemoTransactionsByBiz] = useState<
    Record<string, LedgerTransaction[]>
  >(() => {
    if (!hasAutostartParam()) return {};
    const seed = buildSampleLagosBusiness('demo-user');
    return { [seed.business.id]: seed.transactions };
  });
  const [demoActionsByBiz, setDemoActionsByBiz] = useState<
    Record<string, BankabilityAction[]>
  >(() => {
    if (!hasAutostartParam()) return {};
    const seed = buildSampleLagosBusiness('demo-user');
    return { [seed.business.id]: seed.actionItems };
  });
  const [demoDailyTasksByBiz, setDemoDailyTasksByBiz] = useState<Record<string, DailyTask[]>>(
    () => {
      if (!hasAutostartParam()) return {};
      const seed = buildSampleLagosBusiness('demo-user');
      return { [seed.business.id]: seed.dailyTasks };
    }
  );
  const [demoExpertRequestsByBiz, setDemoExpertRequestsByBiz] = useState<
    Record<string, ExpertRequest[]>
  >({});
  const [demoDocsByBiz, setDemoDocsByBiz] = useState<Record<string, SproutDocument[]>>(() => {
    if (!hasAutostartParam()) return {};
    const seed = buildSampleLagosBusiness('demo-user');
    return { [seed.business.id]: seed.documents };
  });
  const [demoChatsByBiz, setDemoChatsByBiz] = useState<Record<string, ChatMessage[]>>(() => {
    if (!hasAutostartParam()) return {};
    const seed = buildSampleLagosBusiness('demo-user');
    return { [seed.business.id]: seed.chatMessages };
  });
  const [demoPacksByBiz, setDemoPacksByBiz] = useState<Record<string, SharedReadinessPack[]>>({});

  // Cloud Firestore state
  const [cloudBusinesses, setCloudBusinesses] = useState<SmeBusiness[]>([]);
  const [cloudBusinessesLoading, setCloudBusinessesLoading] = useState(false);
  const [cloudTransactions, setCloudTransactions] = useState<LedgerTransaction[]>([]);
  const [cloudActions, setCloudActions] = useState<BankabilityAction[]>([]);
  const [cloudDailyTasks, setCloudDailyTasks] = useState<DailyTask[]>([]);
  const [cloudExpertRequests, setCloudExpertRequests] = useState<ExpertRequest[]>([]);
  const [cloudDocs, setCloudDocs] = useState<SproutDocument[]>([]);
  const [cloudChats, setCloudChats] = useState<ChatMessage[]>([]);
  const [cloudPacks, setCloudPacks] = useState<SharedReadinessPack[]>([]);

  const [selectedBusinessId, setSelectedBusinessId] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<WorkspaceSection>('overview');
  const [creatingNewBusiness, setCreatingNewBusiness] = useState(false);
  const [seedingSampleBanner, setSeedingSampleBanner] = useState(false);
  const [starterChatMessages, setStarterChatMessages] = useState<ChatMessage[]>([]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState<boolean>(() => hasTourParam());

  const [businessToDelete, setBusinessToDelete] = useState<SmeBusiness | null>(null);
  const [deletingBusiness, setDeletingBusiness] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncRetryTick, setSyncRetryTick] = useState(0);
  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    } else {
      root.classList.remove('dark');
      window.localStorage.setItem(THEME_STORAGE_KEY, 'light');
    }
  }, [darkMode]);

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setProfileDisplayName(firebaseUser?.displayName ?? null);
      setAuthReady(true);
      if (firebaseUser) {
        setIsDemoMode(false);
        setSyncError(null);
      } else {
        setCloudBusinesses([]);
        setCloudTransactions([]);
        setCloudActions([]);
        setCloudDailyTasks([]);
        setCloudExpertRequests([]);
        setCloudDocs([]);
        setCloudChats([]);
        setCloudPacks([]);
        setCloudBusinessesLoading(false);
      }
    });
    return unsubscribe;
  }, []);

  const uid = user?.uid ?? null;

  // Auto-open interactive app tour for first-time sign-in (or ?tour=1 / first ?autostart=1)
  useEffect(() => {
    if (publicPackId) return;
    if (!uid && !isDemoMode) return;
    const key = `${TOUR_STORAGE_PREFIX}${uid ?? 'demo-user'}`;
    if (hasTourParam()) {
      setTourOpen(true);
      return;
    }
    if (window.localStorage.getItem(key) !== '1') {
      setTourOpen(true);
    }
  }, [uid, isDemoMode, publicPackId]);

  const handleCloseTour = useCallback(() => {
    const key = `${TOUR_STORAGE_PREFIX}${uid ?? 'demo-user'}`;
    window.localStorage.setItem(key, '1');
    setTourOpen(false);
  }, [uid]);

  // Subscribe to cloud businesses when signed in
  useEffect(() => {
    if (!authReady || !uid || isDemoMode) return;
    setCloudBusinessesLoading(true);
    setSyncError(null);
    const unsubscribe = subscribeToBusinesses(
      uid,
      (list) => {
        setCloudBusinesses(list);
        setCloudBusinessesLoading(false);
        setSyncError(null);
      },
      (err) => {
        setCloudBusinessesLoading(false);
        setSyncError(err.message);
      }
    );
    return unsubscribe;
  }, [authReady, uid, isDemoMode, syncRetryTick]);

  const businesses = isDemoMode ? demoBusinesses : cloudBusinesses;
  const businessesLoading = isDemoMode ? false : cloudBusinessesLoading;

  const activeBusiness = useMemo(() => {
    if (businesses.length === 0) return null;
    if (selectedBusinessId) {
      return businesses.find((b) => b.id === selectedBusinessId) ?? businesses[0];
    }
    return businesses[0];
  }, [businesses, selectedBusinessId]);

  const activeBusinessId = activeBusiness?.id ?? null;

  // Keep selectedBusinessId valid
  useEffect(() => {
    if (businessesLoading) return;
    if (
      businesses.length > 0 &&
      (!selectedBusinessId || !businesses.some((b) => b.id === selectedBusinessId))
    ) {
      setSelectedBusinessId(businesses[0].id);
    } else if (businesses.length === 0 && selectedBusinessId) {
      setSelectedBusinessId(null);
    }
  }, [businesses, businessesLoading, selectedBusinessId]);

  // Subscribe to subcollections for active cloud business
  useEffect(() => {
    if (!authReady || !uid || isDemoMode || !activeBusinessId) {
      setCloudTransactions([]);
      setCloudActions([]);
      setCloudDailyTasks([]);
      setCloudExpertRequests([]);
      setCloudDocs([]);
      setCloudChats([]);
      setCloudPacks([]);
      return;
    }

    const onSubError = (err: Error) => setSyncError(err.message);
    const unsubTx = subscribeToTransactions(uid, activeBusinessId, setCloudTransactions, onSubError);
    const unsubAct = subscribeToActionItems(uid, activeBusinessId, setCloudActions, onSubError);
    const unsubTasks = subscribeToDailyTasks(uid, activeBusinessId, setCloudDailyTasks, onSubError);
    const unsubExperts = subscribeToExpertRequests(
      uid,
      activeBusinessId,
      setCloudExpertRequests,
      onSubError
    );
    const unsubDoc = subscribeToDocuments(uid, activeBusinessId, setCloudDocs, onSubError);
    const unsubChat = subscribeToChatMessages(uid, activeBusinessId, setCloudChats, onSubError);
    const unsubPack = subscribeToSharedPacksForBusiness(
      uid,
      activeBusinessId,
      setCloudPacks,
      onSubError
    );

    return () => {
      unsubTx();
      unsubAct();
      unsubTasks();
      unsubExperts();
      unsubDoc();
      unsubChat();
      unsubPack();
    };
  }, [authReady, uid, isDemoMode, activeBusinessId, syncRetryTick]);

  const transactions = useMemo(
    () =>
      isDemoMode && activeBusinessId ? demoTransactionsByBiz[activeBusinessId] ?? [] : cloudTransactions,
    [isDemoMode, activeBusinessId, demoTransactionsByBiz, cloudTransactions]
  );

  const actionItems = useMemo(
    () => (isDemoMode && activeBusinessId ? demoActionsByBiz[activeBusinessId] ?? [] : cloudActions),
    [isDemoMode, activeBusinessId, demoActionsByBiz, cloudActions]
  );

  const dailyTasks = useMemo(
    () =>
      isDemoMode && activeBusinessId ? demoDailyTasksByBiz[activeBusinessId] ?? [] : cloudDailyTasks,
    [isDemoMode, activeBusinessId, demoDailyTasksByBiz, cloudDailyTasks]
  );

  const expertRequests = useMemo(
    () =>
      isDemoMode && activeBusinessId
        ? demoExpertRequestsByBiz[activeBusinessId] ?? []
        : cloudExpertRequests,
    [isDemoMode, activeBusinessId, demoExpertRequestsByBiz, cloudExpertRequests]
  );

  const documents = useMemo(
    () => (isDemoMode && activeBusinessId ? demoDocsByBiz[activeBusinessId] ?? [] : cloudDocs),
    [isDemoMode, activeBusinessId, demoDocsByBiz, cloudDocs]
  );

  const chatMessages = useMemo(
    () => (isDemoMode && activeBusinessId ? demoChatsByBiz[activeBusinessId] ?? [] : cloudChats),
    [isDemoMode, activeBusinessId, demoChatsByBiz, cloudChats]
  );

  const sharedPacks = useMemo(
    () => (isDemoMode && activeBusinessId ? demoPacksByBiz[activeBusinessId] ?? [] : cloudPacks),
    [isDemoMode, activeBusinessId, demoPacksByBiz, cloudPacks]
  );

  const summary = useMemo(() => summarizeFinancials(transactions), [transactions]);

  const starterBusiness: SmeBusiness = useMemo(
    () => ({
      id: 'starter-preview',
      name: 'Your Business (Starter Preview)',
      sector: 'Retail & Textiles',
      location: 'Lagos, Nigeria',
      businessStage: 'registered_sme',
      legalStructure: 'informal',
      hasTin: false,
      hasBankAccount: false,
      hasContracts: false,
      hasOperationsDocs: false,
      recordKeepingMethod: 'whatsapp_alerts',
      monthlyRevenueBand: '250k_1m',
      fundingGoal: 'working_capital',
      planTier: 'free',
      ndpaConsent: true,
      ownerId: uid ?? 'demo-user',
      createdAt: null,
      updatedAt: null,
    }),
    [uid]
  );

  const displayBusiness = activeBusiness ?? starterBusiness;
  const nextTip = useMemo(
    () => getNextPriorityTip(displayBusiness, summary, documents),
    [displayBusiness, summary, documents]
  );

  // Fetch public lender Readiness Pack when ?pack= is active
  useEffect(() => {
    if (!publicPackId) {
      setPublicPack(null);
      setPublicPackError(null);
      setPublicPackLoading(false);
      return;
    }

    if (publicPackId === 'demo-preview') {
      const targetBiz = activeBusiness ?? buildSampleLagosBusiness('demo-user').business;
      const targetTxs = activeBusiness
        ? transactions
        : buildSampleLagosBusiness('demo-user').transactions;
      const targetActs = activeBusiness
        ? actionItems
        : buildSampleLagosBusiness('demo-user').actionItems;
      const targetDocs = activeBusiness
        ? documents
        : buildSampleLagosBusiness('demo-user').documents;
      setPublicPack(
        makeDemoPackFromState(targetBiz, targetTxs, targetActs, targetDocs, 'demo-preview', true)
      );
      setPublicPackError(null);
      setPublicPackLoading(false);
      return;
    }

    if (isDemoMode && activeBusinessId) {
      const localFound = (demoPacksByBiz[activeBusinessId] ?? []).find(
        (p) => p.id === publicPackId
      );
      if (localFound) {
        if (!localFound.isActive) {
          setPublicPack(null);
          setPublicPackError('This Readiness Pack link has been paused by the business owner.');
        } else {
          setPublicPack(localFound);
          setPublicPackError(null);
        }
        setPublicPackLoading(false);
        return;
      }
    }

    let cancelled = false;
    setPublicPackLoading(true);
    setPublicPackError(null);
    getPublicSharedPack(publicPackId)
      .then((fetched) => {
        if (cancelled) return;
        if (!fetched || !fetched.isActive) {
          setPublicPack(null);
          setPublicPackError(
            'This Readiness Pack link is inactive, revoked by the business owner, or does not exist.'
          );
        } else {
          setPublicPack(fetched);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setPublicPack(null);
        setPublicPackError(
          err instanceof Error ? formatSyncError(err.message) : 'Unable to load Readiness Pack.'
        );
      })
      .finally(() => {
        if (!cancelled) setPublicPackLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    publicPackId,
    isDemoMode,
    activeBusinessId,
    activeBusiness,
    transactions,
    actionItems,
    documents,
    demoPacksByBiz,
  ]);

  // Enter Demo Sandbox handler
  const handleEnterDemo = useCallback(() => {
    const seed = buildSampleLagosBusiness('demo-user');
    setIsDemoMode(true);
    setDemoBusinesses((prev) => (prev.length > 0 ? prev : [seed.business]));
    setDemoTransactionsByBiz((prev) =>
      prev[seed.business.id] ? prev : { ...prev, [seed.business.id]: seed.transactions }
    );
    setDemoActionsByBiz((prev) =>
      prev[seed.business.id] ? prev : { ...prev, [seed.business.id]: seed.actionItems }
    );
    setDemoDailyTasksByBiz((prev) =>
      prev[seed.business.id] ? prev : { ...prev, [seed.business.id]: seed.dailyTasks }
    );
    setDemoDocsByBiz((prev) =>
      prev[seed.business.id] ? prev : { ...prev, [seed.business.id]: seed.documents }
    );
    setDemoChatsByBiz((prev) =>
      prev[seed.business.id] ? prev : { ...prev, [seed.business.id]: seed.chatMessages }
    );
    setSelectedBusinessId((prev) => prev ?? seed.business.id);
    setActiveSection('overview');
    setCreatingNewBusiness(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Business Assessment Submit (Create or Update)
  const handleSubmitAssessment = useCallback(
    async (input: BusinessAssessmentInput, isNew: boolean) => {
      if (isDemoMode) {
        const name = validateBusinessName(input.name);
        const sector = validateSector(input.sector);
        const location = validateLocation(input.location);
        if (isNew || !activeBusiness) {
          const newId = `demo-biz-${Date.now()}`;
          const newBiz: SmeBusiness = {
            id: newId,
            name,
            sector,
            location,
            businessStage: input.businessStage,
            legalStructure: input.legalStructure,
            hasTin: input.hasTin,
            hasBankAccount: input.hasBankAccount,
            hasContracts: input.hasContracts,
            hasOperationsDocs: input.hasOperationsDocs,
            recordKeepingMethod: input.recordKeepingMethod,
            monthlyRevenueBand: input.monthlyRevenueBand,
            fundingGoal: input.fundingGoal,
            planTier: 'free',
            ndpaConsent: input.ndpaConsent,
            ownerId: 'demo-user',
            createdAt: null,
            updatedAt: null,
          };
          const newActions: BankabilityAction[] = generateGapPlan(input).map((item, idx) => ({
            ...item,
            id: `act-${Date.now()}-${idx}`,
            businessId: newId,
            ownerId: 'demo-user',
            createdAt: null,
            updatedAt: null,
          }));
          const newTasks: DailyTask[] = [
            {
              id: `dt-${Date.now()}-1`,
              title: 'Forward today’s bank alerts or POS slips into Bookkeeping',
              dueLabel: 'Today · 5 mins',
              category: 'records',
              done: false,
              businessId: newId,
              ownerId: 'demo-user',
              createdAt: null,
              updatedAt: null,
            },
          ];
          setDemoBusinesses((prev) => [...prev, newBiz]);
          setDemoActionsByBiz((prev) => ({ ...prev, [newId]: newActions }));
          setDemoDailyTasksByBiz((prev) => ({ ...prev, [newId]: newTasks }));
          setDemoTransactionsByBiz((prev) => ({ ...prev, [newId]: [] }));
          setDemoDocsByBiz((prev) => ({ ...prev, [newId]: [] }));
          setDemoChatsByBiz((prev) => ({
            ...prev,
            [newId]: [
              {
                id: `msg-${Date.now()}`,
                role: 'assistant',
                text: `Assessment saved for ${name}. Let's build your ledger and tackle your highest-impact bankability fixes one step at a time.`,
                specialist: 'router',
                confidence: 'high',
                citations: ['Sprout Readiness Framework'],
                businessId: newId,
                ownerId: 'demo-user',
                createdAt: null,
              },
            ],
          }));
          setSelectedBusinessId(newId);
          setCreatingNewBusiness(false);
          setActiveSection('assessment');
        } else {
          setDemoBusinesses((prev) =>
            prev.map((b) =>
              b.id === activeBusiness.id ? { ...b, ...input, name, sector, location } : b
            )
          );
        }
        return;
      }

      if (!uid) return;
      if (isNew || !activeBusiness) {
        const newId = await createBusinessWithAssessment(uid, input);
        setSelectedBusinessId(newId);
        setCreatingNewBusiness(false);
        setActiveSection('assessment');
      } else {
        await updateBusinessAssessment(activeBusiness.id, input);
      }
    },
    [isDemoMode, activeBusiness, uid]
  );

  const handleLoadSampleBusiness = useCallback(async () => {
    if (isDemoMode) {
      handleEnterDemo();
      return;
    }
    if (!uid) return;
    const newId = await seedSampleBusinessToCloud(uid);
    setSelectedBusinessId(newId);
    setCreatingNewBusiness(false);
    setActiveSection('overview');
  }, [isDemoMode, handleEnterDemo, uid]);

  const handleToggleAction = useCallback(
    async (itemId: string, nextDone: boolean) => {
      if (!activeBusinessId) {
        throw new Error(
          "Complete your 2-min check-in or click 'Load sample Lagos SME' at the top first to track roadmap actions."
        );
      }
      if (isDemoMode) {
        setDemoActionsByBiz((prev) => ({
          ...prev,
          [activeBusinessId]: (prev[activeBusinessId] ?? []).map((a) =>
            a.id === itemId ? { ...a, done: nextDone } : a
          ),
        }));
        return;
      }
      await toggleActionItemDone(activeBusinessId, itemId, nextDone);
    },
    [activeBusinessId, isDemoMode]
  );

  const applyActionOrderResult = useCallback(
    async (nextItems: BankabilityAction[], updates: ActionOrderUpdate[]) => {
      if (!activeBusinessId || updates.length === 0) return;
      if (isDemoMode) {
        setDemoActionsByBiz((prev) => ({
          ...prev,
          [activeBusinessId]: nextItems,
        }));
        return;
      }
      await reorderActionItemsInCloud(activeBusinessId, updates);
    },
    [activeBusinessId, isDemoMode]
  );

  const handleReorderAction = useCallback(
    async (draggedId: string, targetId: string) => {
      const { nextItems, updates } = reorderActionItems(actionItems, draggedId, targetId);
      await applyActionOrderResult(nextItems, updates);
    },
    [actionItems, applyActionOrderResult]
  );

  const handleMoveActionStep = useCallback(
    async (itemId: string, direction: 'up' | 'down') => {
      const { nextItems, updates } = moveActionItemStep(actionItems, itemId, direction);
      await applyActionOrderResult(nextItems, updates);
    },
    [actionItems, applyActionOrderResult]
  );

  const handleChangeActionPriority = useCallback(
    async (itemId: string, priority: 1 | 2 | 3) => {
      const { nextItems, updates } = setActionItemPriority(actionItems, itemId, priority);
      await applyActionOrderResult(nextItems, updates);
    },
    [actionItems, applyActionOrderResult]
  );

  const handleAddDailyTask = useCallback(
    async (input: { title: string; dueLabel: string; category: DailyTaskCategory }) => {
      if (!activeBusinessId) {
        throw new Error(
          "Complete your 2-min check-in or click 'Load sample Lagos SME' at the top first to save daily tasks."
        );
      }
      if (isDemoMode) {
        const title = validateDailyTaskTitle(input.title);
        const task: DailyTask = {
          id: `dt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title,
          dueLabel: input.dueLabel || 'Today',
          category: input.category,
          done: false,
          businessId: activeBusinessId,
          ownerId: 'demo-user',
          createdAt: null,
          updatedAt: null,
        };
        setDemoDailyTasksByBiz((prev) => ({
          ...prev,
          [activeBusinessId]: [task, ...(prev[activeBusinessId] ?? [])],
        }));
        return;
      }
      if (!uid) return;
      await addDailyTask(uid, activeBusinessId, input);
    },
    [activeBusinessId, isDemoMode, uid]
  );

  const handleToggleDailyTask = useCallback(
    async (taskId: string, nextDone: boolean) => {
      if (!activeBusinessId) return;
      if (isDemoMode) {
        setDemoDailyTasksByBiz((prev) => ({
          ...prev,
          [activeBusinessId]: (prev[activeBusinessId] ?? []).map((t) =>
            t.id === taskId ? { ...t, done: nextDone } : t
          ),
        }));
        return;
      }
      await toggleDailyTaskDone(activeBusinessId, taskId, nextDone);
    },
    [activeBusinessId, isDemoMode]
  );

  const handleDeleteDailyTask = useCallback(
    async (taskId: string) => {
      if (!activeBusinessId) return;
      if (isDemoMode) {
        setDemoDailyTasksByBiz((prev) => ({
          ...prev,
          [activeBusinessId]: (prev[activeBusinessId] ?? []).filter((t) => t.id !== taskId),
        }));
        return;
      }
      await deleteDailyTask(activeBusinessId, taskId);
    },
    [activeBusinessId, isDemoMode]
  );

  const handleRequestExpert = useCallback(
    async (expert: VettedExpert, note: string) => {
      if (!activeBusinessId) {
        throw new Error(
          "Complete your 2-min check-in or click 'Load sample Lagos SME' at the top first to send an expert consultation request."
        );
      }
      if (isDemoMode) {
        const req: ExpertRequest = {
          id: `exp-req-${Date.now()}`,
          expertId: expert.id,
          expertName: expert.name,
          specialty: expert.specialty,
          startingPriceNgn: expert.startingPriceNgn,
          note: note.trim().slice(0, 500),
          status: 'requested',
          businessId: activeBusinessId,
          ownerId: 'demo-user',
          createdAt: null,
          updatedAt: null,
        };
        setDemoExpertRequestsByBiz((prev) => ({
          ...prev,
          [activeBusinessId]: [req, ...(prev[activeBusinessId] ?? [])],
        }));
        return;
      }
      if (!uid) return;
      await requestVettedExpert(uid, activeBusinessId, expert, note);
    },
    [activeBusinessId, isDemoMode, uid]
  );

  const handleAddTransaction = useCallback(
    async (tx: {
      date: string;
      type: TransactionType;
      amountNgn: number;
      category: string;
      counterparty: string;
      description: string;
      source: TransactionSource;
      verified: boolean;
    }) => {
      if (!activeBusinessId) {
        throw new Error(
          "Complete your 2-min check-in or click 'Load sample Lagos SME' at the top first to save ledger entries."
        );
      }
      if (isDemoMode) {
        const validated = validateTransactionInput(tx);
        const newTx: LedgerTransaction = {
          id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          ...validated,
          source: tx.source,
          verified: tx.verified,
          businessId: activeBusinessId,
          ownerId: 'demo-user',
          createdAt: null,
          updatedAt: null,
        };
        setDemoTransactionsByBiz((prev) => ({
          ...prev,
          [activeBusinessId]: [newTx, ...(prev[activeBusinessId] ?? [])],
        }));
        return;
      }
      if (!uid) return;
      await addTransaction(uid, activeBusinessId, tx);
    },
    [activeBusinessId, isDemoMode, uid]
  );

  const handleToggleTransactionVerified = useCallback(
    async (txId: string, verified: boolean) => {
      if (!activeBusinessId) return;
      if (isDemoMode) {
        setDemoTransactionsByBiz((prev) => ({
          ...prev,
          [activeBusinessId]: (prev[activeBusinessId] ?? []).map((t) =>
            t.id === txId ? { ...t, verified } : t
          ),
        }));
        return;
      }
      await toggleTransactionVerified(activeBusinessId, txId, verified);
    },
    [activeBusinessId, isDemoMode]
  );

  const handleDeleteTransaction = useCallback(
    async (txId: string) => {
      if (!activeBusinessId) return;
      if (isDemoMode) {
        setDemoTransactionsByBiz((prev) => ({
          ...prev,
          [activeBusinessId]: (prev[activeBusinessId] ?? []).filter((t) => t.id !== txId),
        }));
        return;
      }
      await deleteTransaction(activeBusinessId, txId);
    },
    [activeBusinessId, isDemoMode]
  );

  const handleSaveChatMessage = useCallback(
    async (msg: {
      role: 'user' | 'assistant';
      text: string;
      specialist: SpecialistRole;
      confidence: ConfidenceLevel;
      citations: string[];
    }) => {
      if (!activeBusinessId) {
        const previewMsg: ChatMessage = {
          id: `starter-msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          ...msg,
          businessId: 'starter-preview',
          ownerId: uid ?? 'demo-user',
          createdAt: null,
        };
        setStarterChatMessages((prev) => [...prev, previewMsg]);
        return;
      }
      if (isDemoMode) {
        const nextMsg: ChatMessage = {
          id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          ...msg,
          businessId: activeBusinessId,
          ownerId: 'demo-user',
          createdAt: null,
        };
        setDemoChatsByBiz((prev) => ({
          ...prev,
          [activeBusinessId]: [...(prev[activeBusinessId] ?? []), nextMsg],
        }));
        return;
      }
      if (!uid) return;
      await addChatMessage(uid, activeBusinessId, msg);
    },
    [activeBusinessId, isDemoMode, uid]
  );

  const handleSaveDocument = useCallback(
    async (docData: { title: string; docType: DocType; content: string; guidanceNote: string }) => {
      if (!activeBusinessId) {
        throw new Error(
          "Complete your 2-min check-in or click 'Load sample Lagos SME' at the top first to save drafts and templates."
        );
      }
      if (isDemoMode) {
        const nextDoc: SproutDocument = {
          id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          ...docData,
          businessId: activeBusinessId,
          ownerId: 'demo-user',
          createdAt: null,
          updatedAt: null,
        };
        setDemoDocsByBiz((prev) => ({
          ...prev,
          [activeBusinessId]: [nextDoc, ...(prev[activeBusinessId] ?? [])],
        }));
        return;
      }
      if (!uid) return;
      await saveDocument(uid, activeBusinessId, docData);
    },
    [activeBusinessId, isDemoMode, uid]
  );

  const handleDeleteDocument = useCallback(
    async (docId: string) => {
      if (!activeBusinessId) return;
      if (isDemoMode) {
        setDemoDocsByBiz((prev) => ({
          ...prev,
          [activeBusinessId]: (prev[activeBusinessId] ?? []).filter((d) => d.id !== docId),
        }));
        return;
      }
      await deleteDocument(activeBusinessId, docId);
    },
    [activeBusinessId, isDemoMode]
  );

  const handlePublishPack = useCallback(
    async (existingPackId?: string): Promise<string> => {
      if (!activeBusiness) throw new Error('Select a business first.');
      if (isDemoMode) {
        const packId = existingPackId || 'demo-preview';
        const pack = makeDemoPackFromState(
          activeBusiness,
          transactions,
          actionItems,
          documents,
          packId,
          true
        );
        setDemoPacksByBiz((prev) => ({
          ...prev,
          [activeBusiness.id]: [pack],
        }));
        return packId;
      }
      if (!uid) throw new Error('Sign in required to publish a pack.');
      const internalCompatibilityBreakdown = calculateSproutCreditScore(
        activeBusiness,
        transactions,
        actionItems,
        documents
      );
      return publishOrRefreshSharedPack(
        uid,
        activeBusiness,
        internalCompatibilityBreakdown,
        summary,
        actionItems,
        existingPackId
      );
    },
    [activeBusiness, isDemoMode, transactions, actionItems, documents, uid, summary]
  );

  const handleTogglePackActive = useCallback(
    async (packId: string, isActive: boolean) => {
      if (isDemoMode && activeBusinessId) {
        setDemoPacksByBiz((prev) => ({
          ...prev,
          [activeBusinessId]: (prev[activeBusinessId] ?? []).map((p) =>
            p.id === packId ? { ...p, isActive } : p
          ),
        }));
        return;
      }
      await setSharedPackActive(packId, isActive);
    },
    [isDemoMode, activeBusinessId]
  );

  const handlePreviewLenderView = useCallback((packId?: string) => {
    const id = packId || 'demo-preview';
    setPublicPackId(id);
    setPackParamInUrl(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleChangePlanTier = useCallback(
    async (tier: PlanTier) => {
      if (!activeBusinessId) return;
      if (isDemoMode) {
        setDemoBusinesses((prev) =>
          prev.map((b) => (b.id === activeBusinessId ? { ...b, planTier: tier } : b))
        );
        return;
      }
      await updateBusinessPlanTier(activeBusinessId, tier);
    },
    [activeBusinessId, isDemoMode]
  );

  const handleConfirmDeleteBusiness = useCallback(async () => {
    if (!businessToDelete) return;
    setDeletingBusiness(true);
    const targetId = businessToDelete.id;
    try {
      if (isDemoMode) {
        setDemoBusinesses((prev) => prev.filter((b) => b.id !== targetId));
        setBusinessToDelete(null);
        setActiveSection('overview');
      } else if (uid) {
        await deleteBusinessData(uid, targetId);
        setBusinessToDelete(null);
        setActiveSection('overview');
      }
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Failed to delete business.');
    } finally {
      setDeletingBusiness(false);
    }
  }, [businessToDelete, isDemoMode, uid]);

  const handleLogout = useCallback(async () => {
    if (isDemoMode) {
      setIsDemoMode(false);
      setSignedOutView('landing');
      return;
    }
    setAuthInitialMode('login');
    setAuthNotice('You have been logged out.');
    setSignedOutView('auth');
    await signOut(auth);
  }, [isDemoMode]);

  const handleOpenAuth = useCallback((mode: 'login' | 'signup') => {
    setIsDemoMode(false);
    setAuthInitialMode(mode);
    setAuthNotice(null);
    setSignedOutView('auth');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleNavigateLanding = useCallback((sectionId?: string) => {
    setSignedOutView('landing');
    if (sectionId) {
      window.requestAnimationFrame(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const executeVoiceToolCalls = useCallback(
    async (toolCalls: VoiceAgentToolCall[]): Promise<string[]> => {
      const summaries: string[] = [];
      const sectionLabels: Record<WorkspaceSection, string> = {
        overview: 'Today & Tasks',
        assessment: 'Check-in & Roadmap',
        compliance: 'Compliance Guide',
        ledger: 'Bookkeeping & Ledger',
        chat: 'AI Copilot',
        docs: 'Docs & Templates',
        readiness: 'Readiness Pack',
        experts: 'Vetted Experts',
        profile: 'Profile & Settings',
      };
      const validSections = new Set<WorkspaceSection>(Object.keys(sectionLabels) as WorkspaceSection[]);

      let workingActions = actionItems;

      for (const call of toolCalls) {
        const args = call.args ?? {};
        switch (call.name) {
          case 'navigate_to_section': {
            const rawSec = String(args.section ?? '') as WorkspaceSection;
            if (validSections.has(rawSec)) {
              setCreatingNewBusiness(Boolean(args.openNewBusinessForm));
              setActiveSection(rawSec);
              setMobileMenuOpen(false);
              summaries.push(
                args.openNewBusinessForm
                  ? 'Opened new business check-in form'
                  : `Opened ${sectionLabels[rawSec]}`
              );
            }
            break;
          }

          case 'add_daily_task': {
            const title = String(args.title ?? '').trim();
            if (!title) break;
            const rawCat = String(args.category ?? 'operations');
            const category: DailyTaskCategory =
              rawCat === 'records' || rawCat === 'sales' || rawCat === 'compliance'
                ? rawCat
                : 'operations';
            const dueLabel = String(args.dueLabel ?? 'Today').trim() || 'Today';
            await handleAddDailyTask({ title, category, dueLabel });
            summaries.push(`Added daily task: "${title}"`);
            break;
          }

          case 'toggle_daily_task': {
            const taskIdArg = String(args.taskId ?? '').trim();
            const query = String(args.titleQuery ?? '').trim().toLowerCase();
            const match =
              dailyTasks.find((t) => t.id === taskIdArg) ??
              (query ? dailyTasks.find((t) => t.title.toLowerCase().includes(query)) : undefined);
            if (!match) {
              summaries.push('Could not find a matching daily task.');
              break;
            }
            const nextDone = Boolean(args.done);
            await handleToggleDailyTask(match.id, nextDone);
            summaries.push(`${nextDone ? 'Completed' : 'Reopened'} task "${match.title}"`);
            break;
          }

          case 'delete_daily_task': {
            const taskIdArg = String(args.taskId ?? '').trim();
            const query = String(args.titleQuery ?? '').trim().toLowerCase();
            const match =
              dailyTasks.find((t) => t.id === taskIdArg) ??
              (query ? dailyTasks.find((t) => t.title.toLowerCase().includes(query)) : undefined);
            if (!match) {
              summaries.push('Could not find a matching daily task to delete.');
              break;
            }
            await handleDeleteDailyTask(match.id);
            summaries.push(`Deleted task "${match.title}"`);
            break;
          }

          case 'log_transaction': {
            const type: TransactionType = args.type === 'outflow' ? 'outflow' : 'inflow';
            const amountNgn = Number(args.amountNgn ?? 0);
            if (!Number.isFinite(amountNgn) || amountNgn <= 0) break;
            const counterparty = String(args.counterparty ?? 'Customer').trim() || 'Customer';
            const rawDate = String(args.date ?? '').trim();
            const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
              ? rawDate
              : new Date().toISOString().slice(0, 10);
            const category =
              String(args.category ?? '').trim() ||
              (type === 'inflow' ? 'Sales & Transfers' : 'Other');
            const description =
              String(args.description ?? '').trim() || `${category} (${counterparty})`;
            const rawSrc = String(args.source ?? 'manual');
            const source: TransactionSource =
              rawSrc === 'whatsapp_alert' ||
              rawSrc === 'receipt_ocr' ||
              rawSrc === 'statement_upload'
                ? rawSrc
                : 'manual';
            const verified = typeof args.verified === 'boolean' ? args.verified : false;
            await handleAddTransaction({
              date,
              type,
              amountNgn,
              category,
              counterparty,
              description,
              source,
              verified,
            });
            summaries.push(
              `Logged ₦${amountNgn.toLocaleString('en-NG')} ${type} (${counterparty})`
            );
            break;
          }

          case 'toggle_transaction_verified': {
            const txIdArg = String(args.txId ?? '').trim();
            const query = String(args.counterpartyQuery ?? '').trim().toLowerCase();
            const match =
              transactions.find((t) => t.id === txIdArg) ??
              (query
                ? transactions.find(
                    (t) =>
                      t.counterparty.toLowerCase().includes(query) ||
                      t.description.toLowerCase().includes(query)
                  )
                : undefined);
            if (!match) {
              summaries.push('Could not find a matching ledger entry.');
              break;
            }
            const verified = Boolean(args.verified);
            await handleToggleTransactionVerified(match.id, verified);
            summaries.push(
              `${verified ? 'Verified' : 'Unverified'} entry from ${match.counterparty}`
            );
            break;
          }

          case 'toggle_roadmap_action': {
            const itemIdArg = String(args.itemId ?? '').trim();
            const query = String(args.titleQuery ?? '').trim().toLowerCase();
            const match =
              workingActions.find((a) => a.id === itemIdArg) ??
              (query
                ? workingActions.find(
                    (a) =>
                      a.title.toLowerCase().includes(query) ||
                      a.category.toLowerCase().includes(query)
                  )
                : undefined);
            if (!match) {
              summaries.push('Could not find a matching roadmap item.');
              break;
            }
            const nextDone = Boolean(args.done);
            await handleToggleAction(match.id, nextDone);
            summaries.push(`${nextDone ? 'Completed' : 'Reopened'} "${match.title}"`);
            break;
          }

          case 'reorder_roadmap_action': {
            const itemIdArg = String(args.itemId ?? '').trim();
            const query = String(args.titleQuery ?? '').trim().toLowerCase();
            const openItems = workingActions.filter((a) => !a.done);
            const match =
              openItems.find((a) => a.id === itemIdArg) ??
              (query
                ? openItems.find(
                    (a) =>
                      a.title.toLowerCase().includes(query) ||
                      a.category.toLowerCase().includes(query)
                  )
                : openItems[0]);
            if (!match) {
              summaries.push('No open roadmap item matched to reorder.');
              break;
            }

            const rawPos = String(args.position ?? '').toLowerCase();
            const rawPri = Number(args.targetPriority);
            let res: { nextItems: BankabilityAction[]; updates: ActionOrderUpdate[] } | null = null;

            if (rawPos === 'top' && openItems.length > 1 && openItems[0].id !== match.id) {
              res = reorderActionItems(workingActions, match.id, openItems[0].id);
            } else if (
              rawPos === 'bottom' &&
              openItems.length > 1 &&
              openItems[openItems.length - 1].id !== match.id
            ) {
              res = reorderActionItems(
                workingActions,
                match.id,
                openItems[openItems.length - 1].id
              );
            } else if (rawPos === 'up' || rawPos === 'down') {
              res = moveActionItemStep(workingActions, match.id, rawPos);
            } else if (rawPri === 1 || rawPri === 2 || rawPri === 3) {
              res = setActionItemPriority(workingActions, match.id, rawPri);
            }

            if (res && res.updates.length > 0) {
              workingActions = res.nextItems;
              await applyActionOrderResult(res.nextItems, res.updates);
              summaries.push(`Reprioritized "${match.title}"`);
            } else {
              summaries.push(`"${match.title}" is already in that position.`);
            }
            break;
          }

          case 'update_business_profile': {
            if (!activeBusiness) {
              summaries.push('Create or load a business profile first.');
              break;
            }
            if (args.planTier === 'free' || args.planTier === 'pro') {
              await handleChangePlanTier(args.planTier);
              summaries.push(`Switched plan to ${args.planTier.toUpperCase()}`);
            }
            const hasProfileChanges =
              args.name !== undefined ||
              args.sector !== undefined ||
              args.location !== undefined ||
              args.businessStage !== undefined ||
              args.legalStructure !== undefined ||
              args.hasTin !== undefined ||
              args.hasBankAccount !== undefined ||
              args.hasContracts !== undefined ||
              args.hasOperationsDocs !== undefined ||
              args.fundingGoal !== undefined;

            if (hasProfileChanges) {
              const updatedInput: BusinessAssessmentInput = {
                name: typeof args.name === 'string' && args.name.trim() ? args.name.trim() : activeBusiness.name,
                sector:
                  typeof args.sector === 'string' && args.sector.trim()
                    ? args.sector.trim()
                    : activeBusiness.sector,
                location:
                  typeof args.location === 'string' && args.location.trim()
                    ? args.location.trim()
                    : activeBusiness.location,
                businessStage:
                  args.businessStage === 'informal_trader' ||
                  args.businessStage === 'registered_sme' ||
                  args.businessStage === 'growth_startup'
                    ? args.businessStage
                    : activeBusiness.businessStage,
                legalStructure:
                  args.legalStructure === 'informal' ||
                  args.legalStructure === 'cac_business_name' ||
                  args.legalStructure === 'cac_ltd'
                    ? args.legalStructure
                    : activeBusiness.legalStructure,
                hasTin: typeof args.hasTin === 'boolean' ? args.hasTin : activeBusiness.hasTin,
                hasBankAccount:
                  typeof args.hasBankAccount === 'boolean'
                    ? args.hasBankAccount
                    : activeBusiness.hasBankAccount,
                hasContracts:
                  typeof args.hasContracts === 'boolean'
                    ? args.hasContracts
                    : Boolean(activeBusiness.hasContracts),
                hasOperationsDocs:
                  typeof args.hasOperationsDocs === 'boolean'
                    ? args.hasOperationsDocs
                    : Boolean(activeBusiness.hasOperationsDocs),
                recordKeepingMethod: activeBusiness.recordKeepingMethod,
                monthlyRevenueBand: activeBusiness.monthlyRevenueBand,
                fundingGoal:
                  args.fundingGoal === 'working_capital' ||
                  args.fundingGoal === 'equipment' ||
                  args.fundingGoal === 'inventory' ||
                  args.fundingGoal === 'contract_readiness' ||
                  args.fundingGoal === 'seed_investment'
                    ? args.fundingGoal
                    : activeBusiness.fundingGoal,
                ndpaConsent: activeBusiness.ndpaConsent,
              };
              await handleSubmitAssessment(updatedInput, false);
              summaries.push(`Updated profile for ${updatedInput.name}`);
            }
            break;
          }

          case 'load_sample_business': {
            await handleLoadSampleBusiness();
            summaries.push('Loaded sample Lagos SME');
            break;
          }

          case 'switch_business': {
            const bizIdArg = String(args.businessId ?? '').trim();
            const query = String(args.nameQuery ?? '').trim().toLowerCase();
            const match =
              businesses.find((b) => b.id === bizIdArg) ??
              (query ? businesses.find((b) => b.name.toLowerCase().includes(query)) : undefined);
            if (!match) {
              summaries.push('Could not find that business profile.');
              break;
            }
            setSelectedBusinessId(match.id);
            setCreatingNewBusiness(false);
            summaries.push(`Switched active business to ${match.name}`);
            break;
          }

          case 'generate_document': {
            const rawDocType = String(args.docType ?? 'financial_statement');
            const allowedDocs: DocType[] = [
              'financial_statement',
              'business_plan',
              'business_model',
              'contract',
              'legal_template',
              'compliance_pack',
            ];
            const docType: DocType = allowedDocs.includes(rawDocType as DocType)
              ? (rawDocType as DocType)
              : 'financial_statement';
            const customFocus =
              typeof args.customFocus === 'string' && args.customFocus.trim()
                ? args.customFocus.trim()
                : undefined;
            const drafted = await draftDocumentWithAI({
              docType,
              business: displayBusiness,
              financialSummary: summary,
              customFocus,
            });
            await handleSaveDocument({
              title: drafted.title,
              docType,
              content: drafted.content,
              guidanceNote: drafted.guidanceNote,
            });
            setCreatingNewBusiness(false);
            setActiveSection('docs');
            summaries.push(`Drafted & saved "${drafted.title}"`);
            break;
          }

          case 'publish_readiness_pack': {
            const action = String(args.action ?? 'publish');
            const latestPack = sharedPacks[0];
            if (action === 'preview') {
              handlePreviewLenderView(latestPack?.id ?? (isDemoMode ? 'demo-preview' : undefined));
              summaries.push('Opened Lender Readiness Pack preview');
            } else if (action === 'revoke' && latestPack) {
              await handleTogglePackActive(latestPack.id, false);
              setActiveSection('readiness');
              summaries.push('Revoked shared Readiness Pack link');
            } else if (action === 'enable' && latestPack) {
              await handleTogglePackActive(latestPack.id, true);
              setActiveSection('readiness');
              summaries.push('Re-enabled shared Readiness Pack link');
            } else {
              await handlePublishPack(latestPack?.id);
              setCreatingNewBusiness(false);
              setActiveSection('readiness');
              summaries.push('Published Readiness Pack link');
            }
            break;
          }

          case 'request_vetted_expert': {
            const query = String(args.expertCategoryOrName ?? '').trim().toLowerCase();
            const note =
              String(args.note ?? '').trim() ||
              `Requested consultation via Sprout Voice Agent for ${displayBusiness.name}.`;
            const expert =
              VETTED_EXPERTS.find(
                (e) =>
                  e.category.toLowerCase() === query ||
                  e.name.toLowerCase().includes(query) ||
                  e.specialty.toLowerCase().includes(query)
              ) ?? VETTED_EXPERTS[0];
            await handleRequestExpert(expert, note);
            setCreatingNewBusiness(false);
            setActiveSection('experts');
            summaries.push(`Sent consultation request to ${expert.name}`);
            break;
          }

          case 'ask_specialist_copilot': {
            const question = String(args.question ?? '').trim();
            if (!question) break;
            setCreatingNewBusiness(false);
            setActiveSection('chat');
            await handleSaveChatMessage({
              role: 'user',
              text: question,
              specialist: 'router',
              confidence: 'high',
              citations: [],
            });
            const resp = await askSproutSpecialist({
              message: question,
              business: displayBusiness,
              financialSummary: summary,
              history: (activeBusiness ? chatMessages : starterChatMessages)
                .slice(-6)
                .map((m) => ({ role: m.role, text: m.text })),
            });
            await handleSaveChatMessage({
              role: 'assistant',
              text: resp.reply,
              specialist: resp.specialist,
              confidence: resp.confidence,
              citations: resp.citations,
            });
            summaries.push('Sent question to AI Copilot');
            break;
          }

          case 'toggle_dark_mode': {
            const enabled = Boolean(args.enabled);
            setDarkMode(enabled);
            summaries.push(enabled ? 'Enabled dark mode' : 'Switched to light mode');
            break;
          }

          case 'open_app_tour': {
            const open = Boolean(args.open);
            setTourOpen(open);
            summaries.push(open ? 'Opened app tour' : 'Closed app tour');
            break;
          }

          default:
            break;
        }
      }

      return summaries;
    },
    [
      actionItems,
      activeBusiness,
      applyActionOrderResult,
      businesses,
      chatMessages,
      dailyTasks,
      displayBusiness,
      handleAddDailyTask,
      handleAddTransaction,
      handleChangePlanTier,
      handleDeleteDailyTask,
      handleLoadSampleBusiness,
      handlePreviewLenderView,
      handlePublishPack,
      handleRequestExpert,
      handleSaveChatMessage,
      handleSaveDocument,
      handleSubmitAssessment,
      handleToggleAction,
      handleToggleDailyTask,
      handleTogglePackActive,
      handleToggleTransactionVerified,
      isDemoMode,
      sharedPacks,
      starterChatMessages,
      summary,
      transactions,
    ]
  );

  const handleVoiceAgentRequest = useCallback(
    async (
      payload: { audioBase64?: string; audioMimeType?: string; transcript?: string },
      speakReply: boolean
    ): Promise<VoiceAgentExecutionResult> => {
      const response = await runVoiceAgentCommand({
        ...payload,
        context: {
          activeSection,
          darkMode,
          business: activeBusiness
            ? {
                id: activeBusiness.id,
                name: activeBusiness.name,
                sector: activeBusiness.sector,
                location: activeBusiness.location,
                legalStructure: activeBusiness.legalStructure,
                hasTin: activeBusiness.hasTin,
                hasBankAccount: activeBusiness.hasBankAccount,
                planTier: activeBusiness.planTier,
              }
            : null,
          businesses: businesses.map((b) => ({ id: b.id, name: b.name })),
          actionItems: actionItems.map((a) => ({
            id: a.id,
            title: a.title,
            priority: a.priority,
            done: a.done,
          })),
          dailyTasks: dailyTasks.map((t) => ({
            id: t.id,
            title: t.title,
            done: t.done,
            category: t.category,
          })),
          recentTransactions: transactions.slice(0, 10).map((t) => ({
            id: t.id,
            date: t.date,
            type: t.type,
            amountNgn: t.amountNgn,
            counterparty: t.counterparty,
            verified: t.verified,
          })),
        },
      });

      const actionsSummary = await executeVoiceToolCalls(response.toolCalls);
      const reply =
        response.replyText ||
        (actionsSummary.length > 0
          ? actionsSummary.join('. ')
          : 'Done. What would you like me to handle next?');

      if (speakReply && reply) {
        void synthesizeAgentSpeech(reply)
          .then(({ audioBase64 }) => {
            if (!audioBase64) return;
            if (ttsAudioRef.current) {
              ttsAudioRef.current.pause();
            }
            const audio = new Audio(`data:audio/wav;base64,${audioBase64}`);
            ttsAudioRef.current = audio;
            void audio.play().catch(() => {
              // Ignore browser autoplay restrictions when triggered asynchronously
            });
          })
          .catch(() => {
            // Speech synthesis is optional enhancement
          });
      }

      return {
        transcript: response.transcript,
        reply,
        actionsSummary,
      };
    },
    [
      actionItems,
      activeBusiness,
      activeSection,
      businesses,
      dailyTasks,
      darkMode,
      executeVoiceToolCalls,
      transactions,
    ]
  );

  // Public Readiness Pack View takes top precedence when ?pack= is present
  if (publicPackId) {
    return (
      <PublicReadinessPackView
        pack={publicPack}
        loading={publicPackLoading}
        error={publicPackError}
        onBack={() => {
          setPublicPackId(null);
          setPackParamInUrl(null);
        }}
      />
    );
  }

  if (!authReady && !isDemoMode) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAFB] dark:bg-[#0B0F19] text-slate-500 dark:text-slate-400">
        <div className="flex flex-col items-center gap-3">
          <div className="h-6 w-6 rounded-full border-2 border-slate-300 dark:border-slate-700 border-t-blue-600 animate-spin" />
          <p className="text-sm">Loading Sprout workspace...</p>
        </div>
      </div>
    );
  }

  if (!user && !isDemoMode) {
    if (signedOutView === 'team') {
      return (
        <TeamPage
          onNavigateLanding={handleNavigateLanding}
          onNavigateAuth={handleOpenAuth}
        />
      );
    }

    if (signedOutView === 'auth') {
      return (
        <AuthScreen
          key={authInitialMode}
          initialMode={authInitialMode}
          notice={authNotice}
          onBackToLanding={() => {
            setAuthNotice(null);
            setSignedOutView('landing');
          }}
          onEnterDemo={handleEnterDemo}
        />
      );
    }

    return (
      <LandingPage
        onNavigateAuth={handleOpenAuth}
        onEnterDemo={handleEnterDemo}
        onNavigateTeam={() => {
          setSignedOutView('team');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    );
  }

  const accountLabel = isDemoMode
    ? 'Amina Yusuf (Demo)'
    : profileDisplayName || user?.displayName || user?.email || 'Account';
  const openActionsCount = actionItems.filter((a) => !a.done).length;

  return (
    <div className="h-screen flex flex-col bg-[#FAFAFB] dark:bg-[#0B0F19] text-slate-900 dark:text-slate-100 overflow-hidden">
      {/* Top Bar */}
      <header className="h-16 shrink-0 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open workspace navigation"
            className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => {
              setCreatingNewBusiness(false);
              setActiveSection('overview');
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 rounded"
          >
            Sprout
          </button>
          {activeBusiness && (
            <span className="hidden md:inline text-xs text-slate-500 dark:text-slate-400 truncate">
              · {activeBusiness.name}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {isDemoMode && (
            <button
              type="button"
              onClick={() => handleOpenAuth('signup')}
              className="hidden sm:inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-medium text-white px-3.5 py-2 transition-colors whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              Save in cloud
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              setActiveSection((prev) => (prev === 'profile' ? 'overview' : 'profile'))
            }
            aria-current={activeSection === 'profile' ? 'page' : undefined}
            aria-label={`Open profile and settings for ${accountLabel}`}
            className={`min-h-[40px] inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 ${
              activeSection === 'profile'
                ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            <UserIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline max-w-[180px] truncate">{accountLabel}</span>
            <span className="sm:hidden">Profile</span>
          </button>

          <button
            type="button"
            onClick={() => void handleLogout()}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 px-3.5 py-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            {isDemoMode ? 'Exit demo' : 'Log out'}
          </button>
        </div>
      </header>

      {/* Workspace Body */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <Sidebar
          businesses={businesses}
          businessesLoading={businessesLoading}
          activeBusiness={activeBusiness}
          activeSection={activeSection}
          openActionsCount={openActionsCount}
          txCount={transactions.length}
          docsCount={documents.length}
          expertRequestsCount={expertRequests.length}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          onSelectSection={(sec) => {
            setCreatingNewBusiness(false);
            setActiveSection(sec);
          }}
          onSelectBusiness={(id) => {
            setSelectedBusinessId(id);
            setCreatingNewBusiness(false);
            if (activeSection === 'profile') {
              setActiveSection('overview');
            }
          }}
          onStartNewBusiness={() => {
            setCreatingNewBusiness(true);
            setActiveSection('assessment');
          }}
          onStartTour={() => {
            setCreatingNewBusiness(false);
            setTourOpen(true);
          }}
        />

        <main className="flex-1 overflow-y-auto">
          {syncError && (
            <div className="max-w-5xl mx-auto px-4 sm:px-8 pt-6">
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300"
              >
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{formatSyncError(syncError)}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSyncError(null);
                    setSyncRetryTick((t) => t + 1);
                  }}
                  className="min-h-[36px] inline-flex items-center gap-1.5 rounded-md border border-red-200 dark:border-red-800 bg-white dark:bg-red-950/60 hover:bg-red-100/70 dark:hover:bg-red-900/60 px-3 py-1.5 text-xs font-medium text-red-700 dark:text-red-200 transition-colors whitespace-nowrap shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  Retry
                </button>
              </div>
            </div>
          )}

          {!businessesLoading && !activeBusiness && !creatingNewBusiness && activeSection !== 'profile' && (
            <div className="max-w-5xl mx-auto px-4 sm:px-8 pt-6">
              <div className="rounded-xl border border-blue-200 dark:border-blue-900/70 bg-blue-50/60 dark:bg-blue-950/30 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-slate-700 dark:text-slate-200">
                  No business saved yet. Start a check-in or load a sample SME.
                </p>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {activeSection !== 'assessment' && (
                    <button
                      type="button"
                      onClick={() => setActiveSection('assessment')}
                      className="min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100 px-3 py-1.5 whitespace-nowrap"
                    >
                      Start 2-min check-in
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={seedingSampleBanner}
                    onClick={() => {
                      setSeedingSampleBanner(true);
                      void handleLoadSampleBusiness()
                        .catch((err) => {
                          setSyncError(
                            err instanceof Error ? err.message : 'Could not load sample SME.'
                          );
                        })
                        .finally(() => setSeedingSampleBanner(false));
                    }}
                    className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium px-3 py-1.5 whitespace-nowrap disabled:opacity-60"
                  >
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    {seedingSampleBanner ? 'Loading sample...' : 'Load sample Lagos SME'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeSection === 'profile' ? (
            <ProfileSettingsView
              user={user}
              isDemoMode={isDemoMode}
              businesses={businesses}
              activeBusiness={activeBusiness}
              darkMode={darkMode}
              onToggleDarkMode={() => setDarkMode((prev) => !prev)}
              onChangePlanTier={handleChangePlanTier}
              onDeleteActiveBusiness={() => {
                if (activeBusiness) setBusinessToDelete(activeBusiness);
              }}
              onProfileUpdated={(nextName) => setProfileDisplayName(nextName || null)}
              onBackToWorkspace={() => setActiveSection('overview')}
              onLogout={handleLogout}
            />
          ) : businessesLoading ? (
            <div className="max-w-5xl mx-auto px-4 sm:px-8 py-8 space-y-6">
              <div className="h-10 w-64 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-28 rounded-xl bg-slate-200/70 dark:bg-slate-800/70 animate-pulse"
                  />
                ))}
              </div>
            </div>
          ) : creatingNewBusiness && activeSection === 'assessment' ? (
            <AssessmentPlanView
              business={activeBusiness}
              creatingNew={true}
              actionItems={actionItems}
              onSubmitAssessment={handleSubmitAssessment}
              onToggleAction={handleToggleAction}
              onReorderAction={handleReorderAction}
              onMoveActionStep={handleMoveActionStep}
              onChangeActionPriority={handleChangeActionPriority}
              onLoadSampleBusiness={handleLoadSampleBusiness}
              onNavigate={setActiveSection}
              onCancelNew={
                activeBusiness
                  ? () => {
                      setCreatingNewBusiness(false);
                      setActiveSection('overview');
                    }
                  : undefined
              }
            />
          ) : activeSection === 'overview' ? (
            <OverviewView
              business={displayBusiness}
              nextTip={nextTip}
              summary={summary}
              actionItems={actionItems}
              dailyTasks={dailyTasks}
              transactions={transactions}
              documentsCount={documents.length}
              hasSavedBusiness={Boolean(activeBusiness)}
              onNavigate={setActiveSection}
              onToggleAction={handleToggleAction}
              onAddDailyTask={handleAddDailyTask}
              onToggleDailyTask={handleToggleDailyTask}
              onDeleteDailyTask={handleDeleteDailyTask}
            />
          ) : activeSection === 'assessment' ? (
            <AssessmentPlanView
              business={activeBusiness}
              creatingNew={!activeBusiness}
              actionItems={actionItems}
              onSubmitAssessment={handleSubmitAssessment}
              onToggleAction={handleToggleAction}
              onReorderAction={handleReorderAction}
              onMoveActionStep={handleMoveActionStep}
              onChangeActionPriority={handleChangeActionPriority}
              onLoadSampleBusiness={handleLoadSampleBusiness}
              onNavigate={setActiveSection}
            />
          ) : activeSection === 'compliance' ? (
            <ComplianceGuideView
              business={displayBusiness}
              onNavigate={setActiveSection}
            />
          ) : activeSection === 'ledger' ? (
            <LedgerView
              transactions={transactions}
              summary={summary}
              onAddTransaction={handleAddTransaction}
              onToggleVerified={handleToggleTransactionVerified}
              onDeleteTransaction={handleDeleteTransaction}
            />
          ) : activeSection === 'chat' ? (
            <SpecialistChatView
              business={displayBusiness}
              summary={summary}
              messages={activeBusiness ? chatMessages : starterChatMessages}
              onSaveMessage={handleSaveChatMessage}
            />
          ) : activeSection === 'docs' ? (
            <DocsTemplatesView
              business={displayBusiness}
              summary={summary}
              documents={documents}
              onSaveDocument={handleSaveDocument}
              onDeleteDocument={handleDeleteDocument}
            />
          ) : activeSection === 'experts' ? (
            <ExpertsDirectoryView
              business={displayBusiness}
              expertRequests={expertRequests}
              onRequestExpert={handleRequestExpert}
            />
          ) : (
            <ReadinessPackView
              business={displayBusiness}
              summary={summary}
              actionItems={actionItems}
              documentsCount={documents.length}
              sharedPacks={sharedPacks}
              isDemoMode={isDemoMode}
              onPublishPack={handlePublishPack}
              onTogglePackActive={handleTogglePackActive}
              onPreviewLenderView={handlePreviewLenderView}
              onNavigate={setActiveSection}
            />
          )}
        </main>
      </div>

      {/* Bottom-Right On-App Voice Agent */}
      <VoiceAgentWidget
        activeSection={activeSection}
        businessName={activeBusiness?.name}
        onSendVoiceAudio={(audioBase64, audioMimeType, speakReply) =>
          handleVoiceAgentRequest({ audioBase64, audioMimeType }, speakReply)
        }
        onSendTextCommand={(transcript, speakReply) =>
          handleVoiceAgentRequest({ transcript }, speakReply)
        }
      />

      {/* First-Time Interactive App Tour */}
      <AppTourModal
        open={tourOpen}
        businessName={activeBusiness?.name}
        onSelectSection={(sec) => {
          setCreatingNewBusiness(false);
          setActiveSection(sec);
        }}
        onClose={handleCloseTour}
      />

      {/* Delete Business Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(businessToDelete)}
        title={businessToDelete ? `Delete "${businessToDelete.name}"?` : 'Delete business?'}
        description="Permanently deletes this business, its ledger, documents, and shared links. This cannot be undone."
        confirmLabel="Delete business"
        isLoading={deletingBusiness}
        onConfirm={handleConfirmDeleteBusiness}
        onCancel={() => {
          if (!deletingBusiness) setBusinessToDelete(null);
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SproutApp />
    </ErrorBoundary>
  );
}
