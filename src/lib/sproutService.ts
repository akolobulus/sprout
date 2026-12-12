import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  buildSampleLagosBusiness,
  generateGapPlan,
  validateBusinessName,
  validateDailyTaskTitle,
  validateLocation,
  validateSector,
  validateTransactionInput,
} from './sproutEngine';
import {
  CHAT_TEXT_MAX_LENGTH,
  DOC_CONTENT_MAX_LENGTH,
  DOC_TITLE_MAX_LENGTH,
  ID_PATTERN,
  type BankabilityAction,
  type BusinessAssessmentInput,
  type BusinessStage,
  type ChatMessage,
  type ConfidenceLevel,
  type DailyTask,
  type DailyTaskCategory,
  type DocType,
  type ExpertRequest,
  type FinancialSummary,
  type LedgerTransaction,
  type PlanTier,
  type SharedReadinessPack,
  type SmeBusiness,
  type SpecialistRole,
  type SproutDocument,
  type SproutScoreBreakdown,
  type TransactionSource,
  type TransactionType,
  type VettedExpert,
} from '../types/sprout';

export function subscribeToBusinesses(
  uid: string,
  onData: (businesses: SmeBusiness[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'businesses';
  const q = query(collection(db, path), where('ownerId', '==', uid), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: SmeBusiness[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name ?? ''),
          sector: String(data.sector ?? ''),
          location: String(data.location ?? ''),
          businessStage: (data.businessStage ?? 'registered_sme') as BusinessStage,
          legalStructure: (data.legalStructure ?? 'informal') as SmeBusiness['legalStructure'],
          hasTin: Boolean(data.hasTin),
          hasBankAccount: Boolean(data.hasBankAccount),
          hasContracts: Boolean(data.hasContracts),
          hasOperationsDocs: Boolean(data.hasOperationsDocs),
          recordKeepingMethod: (data.recordKeepingMethod ??
            'whatsapp_alerts') as SmeBusiness['recordKeepingMethod'],
          monthlyRevenueBand: (data.monthlyRevenueBand ??
            'under_250k') as SmeBusiness['monthlyRevenueBand'],
          fundingGoal: (data.fundingGoal ?? 'working_capital') as SmeBusiness['fundingGoal'],
          planTier: (data.planTier ?? 'free') as PlanTier,
          ndpaConsent: Boolean(data.ndpaConsent),
          ownerId: String(data.ownerId ?? ''),
          createdAt: data.createdAt ?? null,
          updatedAt: data.updatedAt ?? null,
        };
      });
      list.sort((a, b) => (a.createdAt?.toMillis() ?? 0) - (b.createdAt?.toMillis() ?? 0));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeToTransactions(
  uid: string,
  businessId: string,
  onData: (txs: LedgerTransaction[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  if (!ID_PATTERN.test(businessId)) {
    onError(new Error('Invalid business identifier.'));
    return () => {};
  }
  const path = `businesses/${businessId}/transactions`;
  const q = query(collection(db, path), where('ownerId', '==', uid), limit(500));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: LedgerTransaction[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          date: String(data.date ?? ''),
          type: (data.type === 'outflow' ? 'outflow' : 'inflow') as TransactionType,
          amountNgn: Number(data.amountNgn ?? 0),
          category: String(data.category ?? 'Other'),
          counterparty: String(data.counterparty ?? ''),
          description: String(data.description ?? ''),
          source: (data.source ?? 'manual') as TransactionSource,
          verified: Boolean(data.verified),
          businessId: String(data.businessId ?? businessId),
          ownerId: String(data.ownerId ?? ''),
          createdAt: data.createdAt ?? null,
          updatedAt: data.updatedAt ?? null,
        };
      });
      items.sort((a, b) => {
        const dateCmp = b.date.localeCompare(a.date);
        if (dateCmp !== 0) return dateCmp;
        return (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0);
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeToActionItems(
  uid: string,
  businessId: string,
  onData: (items: BankabilityAction[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  if (!ID_PATTERN.test(businessId)) {
    onError(new Error('Invalid business identifier.'));
    return () => {};
  }
  const path = `businesses/${businessId}/actionItems`;
  const q = query(collection(db, path), where('ownerId', '==', uid), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: BankabilityAction[] = snapshot.docs.map((d) => {
        const data = d.data();
        const rawPriority = Number(data.priority ?? 2);
        const priority = (rawPriority === 1 || rawPriority === 3 ? rawPriority : 2) as 1 | 2 | 3;
        return {
          id: d.id,
          title: String(data.title ?? ''),
          whyItMatters: String(
            data.whyItMatters ??
              'Completing this milestone builds verifiable proof lenders and investors check.'
          ),
          category: (data.category ?? 'compliance') as BankabilityAction['category'],
          priority,
          sortOrder: typeof data.sortOrder === 'number' ? Math.round(data.sortOrder) : undefined,
          estimatedCostNgn: Number(data.estimatedCostNgn ?? 0),
          estimatedTime: String(data.estimatedTime ?? ''),
          impactPoints: Math.round(Number(data.impactPoints ?? 5)),
          done: Boolean(data.done),
          businessId: String(data.businessId ?? businessId),
          ownerId: String(data.ownerId ?? ''),
          createdAt: data.createdAt ?? null,
          updatedAt: data.updatedAt ?? null,
        };
      });
      items.sort((a, b) => {
        if (a.done !== b.done) return a.done ? 1 : -1;
        const orderA = a.sortOrder ?? a.priority * 100;
        const orderB = b.sortOrder ?? b.priority * 100;
        if (orderA !== orderB) return orderA - orderB;
        return a.priority - b.priority;
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeToDailyTasks(
  uid: string,
  businessId: string,
  onData: (tasks: DailyTask[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  if (!ID_PATTERN.test(businessId)) {
    onError(new Error('Invalid business identifier.'));
    return () => {};
  }
  const path = `businesses/${businessId}/dailyTasks`;
  const q = query(collection(db, path), where('ownerId', '==', uid), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const tasks: DailyTask[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title ?? ''),
          dueLabel: String(data.dueLabel ?? 'Today'),
          category: (data.category ?? 'operations') as DailyTaskCategory,
          done: Boolean(data.done),
          businessId: String(data.businessId ?? businessId),
          ownerId: String(data.ownerId ?? ''),
          createdAt: data.createdAt ?? null,
          updatedAt: data.updatedAt ?? null,
        };
      });
      tasks.sort((a, b) => {
        if (a.done !== b.done) return a.done ? 1 : -1;
        return (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0);
      });
      onData(tasks);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeToExpertRequests(
  uid: string,
  businessId: string,
  onData: (requests: ExpertRequest[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  if (!ID_PATTERN.test(businessId)) {
    onError(new Error('Invalid business identifier.'));
    return () => {};
  }
  const path = `businesses/${businessId}/expertRequests`;
  const q = query(collection(db, path), where('ownerId', '==', uid), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const requests: ExpertRequest[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          expertId: String(data.expertId ?? ''),
          expertName: String(data.expertName ?? ''),
          specialty: String(data.specialty ?? ''),
          startingPriceNgn: Number(data.startingPriceNgn ?? 0),
          note: String(data.note ?? ''),
          status: (data.status ?? 'requested') as ExpertRequest['status'],
          businessId: String(data.businessId ?? businessId),
          ownerId: String(data.ownerId ?? ''),
          createdAt: data.createdAt ?? null,
          updatedAt: data.updatedAt ?? null,
        };
      });
      requests.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
      onData(requests);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeToDocuments(
  uid: string,
  businessId: string,
  onData: (docs: SproutDocument[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  if (!ID_PATTERN.test(businessId)) {
    onError(new Error('Invalid business identifier.'));
    return () => {};
  }
  const path = `businesses/${businessId}/documents`;
  const q = query(collection(db, path), where('ownerId', '==', uid), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const docsList: SproutDocument[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title ?? ''),
          docType: (data.docType ?? 'financial_statement') as DocType,
          content: String(data.content ?? ''),
          guidanceNote: String(data.guidanceNote ?? ''),
          businessId: String(data.businessId ?? businessId),
          ownerId: String(data.ownerId ?? ''),
          createdAt: data.createdAt ?? null,
          updatedAt: data.updatedAt ?? null,
        };
      });
      docsList.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
      onData(docsList);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeToChatMessages(
  uid: string,
  businessId: string,
  onData: (msgs: ChatMessage[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  if (!ID_PATTERN.test(businessId)) {
    onError(new Error('Invalid business identifier.'));
    return () => {};
  }
  const path = `businesses/${businessId}/chatMessages`;
  const q = query(collection(db, path), where('ownerId', '==', uid), limit(200));
  return onSnapshot(
    q,
    (snapshot) => {
      const msgs: ChatMessage[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          role: data.role === 'user' ? 'user' : 'assistant',
          text: String(data.text ?? ''),
          specialist: (data.specialist ?? 'router') as SpecialistRole,
          confidence: (data.confidence ?? 'high') as ConfidenceLevel,
          citations: Array.isArray(data.citations)
            ? data.citations.map((c) => String(c)).slice(0, 5)
            : [],
          businessId: String(data.businessId ?? businessId),
          ownerId: String(data.ownerId ?? ''),
          createdAt: data.createdAt ?? null,
        };
      });
      msgs.sort((a, b) => (a.createdAt?.toMillis() ?? 0) - (b.createdAt?.toMillis() ?? 0));
      onData(msgs);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeToSharedPacksForBusiness(
  uid: string,
  businessId: string,
  onData: (packs: SharedReadinessPack[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'sharedPacks';
  const q = query(collection(db, path), where('ownerId', '==', uid), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const packs: SharedReadinessPack[] = snapshot.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            businessId: String(data.businessId ?? ''),
            businessName: String(data.businessName ?? ''),
            sector: String(data.sector ?? ''),
            location: String(data.location ?? ''),
            legalStructure: (data.legalStructure ?? 'informal') as SmeBusiness['legalStructure'],
            hasTin: Boolean(data.hasTin),
            hasBankAccount: Boolean(data.hasBankAccount),
            score: Number(data.score ?? 0),
            scoreBand: String(data.scoreBand ?? ''),
            recordsScore: Number(data.recordsScore ?? 0),
            cashflowScore: Number(data.cashflowScore ?? 0),
            complianceScore: Number(data.complianceScore ?? 0),
            planningScore: Number(data.planningScore ?? 0),
            totalInflowNgn: Number(data.totalInflowNgn ?? 0),
            totalOutflowNgn: Number(data.totalOutflowNgn ?? 0),
            verifiedTxCount: Number(data.verifiedTxCount ?? 0),
            completedActionsCount: Number(data.completedActionsCount ?? 0),
            totalActionsCount: Number(data.totalActionsCount ?? 0),
            isActive: Boolean(data.isActive),
            ownerId: String(data.ownerId ?? ''),
            createdAt: data.createdAt ?? null,
            updatedAt: data.updatedAt ?? null,
          };
        })
        .filter((p) => p.businessId === businessId);
      onData(packs);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function createBusinessWithAssessment(
  uid: string,
  input: BusinessAssessmentInput
): Promise<string> {
  const name = validateBusinessName(input.name);
  const sector = validateSector(input.sector);
  const location = validateLocation(input.location);
  const bizRef = doc(collection(db, 'businesses'));
  const businessId = bizRef.id;

  try {
    const bizBatch = writeBatch(db);
    bizBatch.set(bizRef, {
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
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await bizBatch.commit();

    const gapItems = generateGapPlan(input);
    const actBatch = writeBatch(db);
    gapItems.forEach((item, idx) => {
      const actRef = doc(collection(db, 'businesses', businessId, 'actionItems'));
      actBatch.set(actRef, {
        title: item.title,
        whyItMatters: item.whyItMatters.slice(0, 240),
        category: item.category,
        priority: item.priority,
        sortOrder: idx,
        estimatedCostNgn: item.estimatedCostNgn,
        estimatedTime: item.estimatedTime.slice(0, 40),
        impactPoints: item.impactPoints,
        done: item.done,
        businessId,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    const defaultTasks: Array<{ title: string; dueLabel: string; category: DailyTaskCategory }> = [
      {
        title: 'Forward today’s bank alerts, POS slips, or sales notes into Bookkeeping',
        dueLabel: 'Today · 5 mins',
        category: 'records',
      },
      {
        title: 'Pick your #1 priority fix on the Roadmap & Compliance tab',
        dueLabel: 'This week',
        category: 'compliance',
      },
    ];
    for (const t of defaultTasks) {
      const taskRef = doc(collection(db, 'businesses', businessId, 'dailyTasks'));
      actBatch.set(taskRef, {
        title: t.title,
        dueLabel: t.dueLabel,
        category: t.category,
        done: false,
        businessId,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await actBatch.commit();
    return businessId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `businesses/${businessId}`);
  }
}

export async function seedSampleBusinessToCloud(uid: string): Promise<string> {
  const seed = buildSampleLagosBusiness(uid);
  const bizRef = doc(collection(db, 'businesses'));
  const businessId = bizRef.id;

  try {
    const bizBatch = writeBatch(db);
    bizBatch.set(bizRef, {
      name: seed.business.name,
      sector: seed.business.sector,
      location: seed.business.location,
      businessStage: seed.business.businessStage,
      legalStructure: seed.business.legalStructure,
      hasTin: seed.business.hasTin,
      hasBankAccount: seed.business.hasBankAccount,
      hasContracts: seed.business.hasContracts,
      hasOperationsDocs: seed.business.hasOperationsDocs,
      recordKeepingMethod: seed.business.recordKeepingMethod,
      monthlyRevenueBand: seed.business.monthlyRevenueBand,
      fundingGoal: seed.business.fundingGoal,
      planTier: seed.business.planTier,
      ndpaConsent: seed.business.ndpaConsent,
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await bizBatch.commit();

    const subBatch = writeBatch(db);
    for (const tx of seed.transactions) {
      const txRef = doc(collection(db, 'businesses', businessId, 'transactions'));
      subBatch.set(txRef, {
        date: tx.date,
        type: tx.type,
        amountNgn: tx.amountNgn,
        category: tx.category,
        counterparty: tx.counterparty,
        description: tx.description,
        source: tx.source,
        verified: tx.verified,
        businessId,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    seed.actionItems.forEach((act, idx) => {
      const actRef = doc(collection(db, 'businesses', businessId, 'actionItems'));
      subBatch.set(actRef, {
        title: act.title,
        whyItMatters: act.whyItMatters.slice(0, 240),
        category: act.category,
        priority: act.priority,
        sortOrder: idx,
        estimatedCostNgn: act.estimatedCostNgn,
        estimatedTime: act.estimatedTime.slice(0, 40),
        impactPoints: act.impactPoints,
        done: act.done,
        businessId,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    for (const task of seed.dailyTasks) {
      const taskRef = doc(collection(db, 'businesses', businessId, 'dailyTasks'));
      subBatch.set(taskRef, {
        title: task.title,
        dueLabel: task.dueLabel,
        category: task.category,
        done: task.done,
        businessId,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const docItem of seed.documents) {
      const docRef = doc(collection(db, 'businesses', businessId, 'documents'));
      subBatch.set(docRef, {
        title: docItem.title,
        docType: docItem.docType,
        content: docItem.content,
        guidanceNote: docItem.guidanceNote,
        businessId,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const msg of seed.chatMessages) {
      const msgRef = doc(collection(db, 'businesses', businessId, 'chatMessages'));
      subBatch.set(msgRef, {
        role: msg.role,
        text: msg.text,
        specialist: msg.specialist,
        confidence: msg.confidence,
        citations: msg.citations,
        businessId,
        ownerId: uid,
        createdAt: serverTimestamp(),
      });
    }
    await subBatch.commit();
    return businessId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `businesses/${businessId}`);
  }
}

export async function updateBusinessAssessment(
  businessId: string,
  input: BusinessAssessmentInput
): Promise<void> {
  if (!ID_PATTERN.test(businessId)) throw new Error('Invalid business ID.');
  const name = validateBusinessName(input.name);
  const sector = validateSector(input.sector);
  const location = validateLocation(input.location);
  const path = `businesses/${businessId}`;

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'businesses', businessId), {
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
      ndpaConsent: input.ndpaConsent,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateBusinessPlanTier(businessId: string, planTier: PlanTier): Promise<void> {
  if (!ID_PATTERN.test(businessId)) throw new Error('Invalid business ID.');
  const path = `businesses/${businessId}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'businesses', businessId), {
      planTier,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function addTransaction(
  uid: string,
  businessId: string,
  input: {
    date: string;
    type: TransactionType;
    amountNgn: number;
    category: string;
    counterparty: string;
    description: string;
    source: TransactionSource;
    verified: boolean;
  }
): Promise<string> {
  if (!ID_PATTERN.test(businessId)) throw new Error('Invalid business ID.');
  const validated = validateTransactionInput(input);
  const txRef = doc(collection(db, 'businesses', businessId, 'transactions'));
  const path = `businesses/${businessId}/transactions/${txRef.id}`;

  try {
    const batch = writeBatch(db);
    batch.set(txRef, {
      ...validated,
      source: input.source,
      verified: input.verified,
      businessId,
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return txRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleTransactionVerified(
  businessId: string,
  txId: string,
  verified: boolean
): Promise<void> {
  if (!ID_PATTERN.test(businessId) || !ID_PATTERN.test(txId)) {
    throw new Error('Invalid identifier.');
  }
  const path = `businesses/${businessId}/transactions/${txId}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'businesses', businessId, 'transactions', txId), {
      verified,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTransaction(businessId: string, txId: string): Promise<void> {
  if (!ID_PATTERN.test(businessId) || !ID_PATTERN.test(txId)) {
    throw new Error('Invalid identifier.');
  }
  const path = `businesses/${businessId}/transactions/${txId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'businesses', businessId, 'transactions', txId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function toggleActionItemDone(
  businessId: string,
  itemId: string,
  done: boolean
): Promise<void> {
  if (!ID_PATTERN.test(businessId) || !ID_PATTERN.test(itemId)) {
    throw new Error('Invalid identifier.');
  }
  const path = `businesses/${businessId}/actionItems/${itemId}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'businesses', businessId, 'actionItems', itemId), {
      done,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function reorderActionItemsInCloud(
  businessId: string,
  updates: Array<{ id: string; priority: 1 | 2 | 3; sortOrder: number }>
): Promise<void> {
  if (!ID_PATTERN.test(businessId)) throw new Error('Invalid business ID.');
  if (updates.length === 0) return;
  const path = `businesses/${businessId}/actionItems`;
  try {
    const batch = writeBatch(db);
    for (const upd of updates) {
      if (!ID_PATTERN.test(upd.id)) continue;
      batch.update(doc(db, 'businesses', businessId, 'actionItems', upd.id), {
        priority: upd.priority,
        sortOrder: Math.max(0, Math.min(1000, Math.round(upd.sortOrder))),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function addDailyTask(
  uid: string,
  businessId: string,
  input: { title: string; dueLabel?: string; category: DailyTaskCategory }
): Promise<string> {
  if (!ID_PATTERN.test(businessId)) throw new Error('Invalid business ID.');
  const title = validateDailyTaskTitle(input.title);
  const dueLabel = (input.dueLabel ?? 'Today').trim().slice(0, 40) || 'Today';
  const taskRef = doc(collection(db, 'businesses', businessId, 'dailyTasks'));
  const path = `businesses/${businessId}/dailyTasks/${taskRef.id}`;

  try {
    const batch = writeBatch(db);
    batch.set(taskRef, {
      title,
      dueLabel,
      category: input.category,
      done: false,
      businessId,
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return taskRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleDailyTaskDone(
  businessId: string,
  taskId: string,
  done: boolean
): Promise<void> {
  if (!ID_PATTERN.test(businessId) || !ID_PATTERN.test(taskId)) {
    throw new Error('Invalid identifier.');
  }
  const path = `businesses/${businessId}/dailyTasks/${taskId}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'businesses', businessId, 'dailyTasks', taskId), {
      done,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteDailyTask(businessId: string, taskId: string): Promise<void> {
  if (!ID_PATTERN.test(businessId) || !ID_PATTERN.test(taskId)) {
    throw new Error('Invalid identifier.');
  }
  const path = `businesses/${businessId}/dailyTasks/${taskId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'businesses', businessId, 'dailyTasks', taskId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function requestVettedExpert(
  uid: string,
  businessId: string,
  expert: VettedExpert,
  note: string
): Promise<string> {
  if (!ID_PATTERN.test(businessId)) throw new Error('Invalid business ID.');
  const cleanNote = note.trim().slice(0, 500);
  if (!cleanNote) {
    throw new Error('Please describe briefly what you need help with.');
  }
  const reqRef = doc(collection(db, 'businesses', businessId, 'expertRequests'));
  const path = `businesses/${businessId}/expertRequests/${reqRef.id}`;

  try {
    const batch = writeBatch(db);
    batch.set(reqRef, {
      expertId: expert.id.slice(0, 64),
      expertName: expert.name.slice(0, 100),
      specialty: expert.specialty.slice(0, 80),
      startingPriceNgn: expert.startingPriceNgn,
      note: cleanNote,
      status: 'requested',
      businessId,
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return reqRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveDocument(
  uid: string,
  businessId: string,
  docData: { title: string; docType: DocType; content: string; guidanceNote: string }
): Promise<string> {
  if (!ID_PATTERN.test(businessId)) throw new Error('Invalid business ID.');
  const docRef = doc(collection(db, 'businesses', businessId, 'documents'));
  const path = `businesses/${businessId}/documents/${docRef.id}`;
  try {
    const batch = writeBatch(db);
    batch.set(docRef, {
      title: docData.title.trim().slice(0, DOC_TITLE_MAX_LENGTH) || 'Sprout Draft',
      docType: docData.docType,
      content: docData.content.trim().slice(0, DOC_CONTENT_MAX_LENGTH),
      guidanceNote: docData.guidanceNote.trim().slice(0, 300),
      businessId,
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteDocument(businessId: string, docId: string): Promise<void> {
  if (!ID_PATTERN.test(businessId) || !ID_PATTERN.test(docId)) {
    throw new Error('Invalid identifier.');
  }
  const path = `businesses/${businessId}/documents/${docId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'businesses', businessId, 'documents', docId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addChatMessage(
  uid: string,
  businessId: string,
  msg: {
    role: 'user' | 'assistant';
    text: string;
    specialist: SpecialistRole;
    confidence: ConfidenceLevel;
    citations: string[];
  }
): Promise<string> {
  if (!ID_PATTERN.test(businessId)) throw new Error('Invalid business ID.');
  const msgRef = doc(collection(db, 'businesses', businessId, 'chatMessages'));
  const path = `businesses/${businessId}/chatMessages/${msgRef.id}`;
  try {
    const batch = writeBatch(db);
    batch.set(msgRef, {
      role: msg.role,
      text: msg.text.trim().slice(0, CHAT_TEXT_MAX_LENGTH),
      specialist: msg.specialist,
      confidence: msg.confidence,
      citations: msg.citations.slice(0, 5).map((c) => c.slice(0, 160)),
      businessId,
      ownerId: uid,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return msgRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function publishOrRefreshSharedPack(
  uid: string,
  business: SmeBusiness,
  score: SproutScoreBreakdown,
  summary: FinancialSummary,
  actionItems: BankabilityAction[],
  existingPackId?: string
): Promise<string> {
  const packRef = existingPackId
    ? doc(db, 'sharedPacks', existingPackId)
    : doc(collection(db, 'sharedPacks'));
  const path = `sharedPacks/${packRef.id}`;
  const completedCount = actionItems.filter((a) => a.done).length;

  const payload = {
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
    completedActionsCount: Math.round(completedCount),
    totalActionsCount: Math.round(actionItems.length),
    isActive: true,
    ownerId: uid,
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    if (existingPackId) {
      batch.update(packRef, payload);
    } else {
      batch.set(packRef, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return packRef.id;
  } catch (error) {
    handleFirestoreError(
      error,
      existingPackId ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function setSharedPackActive(packId: string, isActive: boolean): Promise<void> {
  if (!ID_PATTERN.test(packId)) throw new Error('Invalid pack identifier.');
  const path = `sharedPacks/${packId}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'sharedPacks', packId), {
      isActive,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function getPublicSharedPack(packId: string): Promise<SharedReadinessPack | null> {
  if (!ID_PATTERN.test(packId)) return null;
  const path = `sharedPacks/${packId}`;
  try {
    const snap = await getDoc(doc(db, 'sharedPacks', packId));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      id: snap.id,
      businessId: String(data.businessId ?? ''),
      businessName: String(data.businessName ?? ''),
      sector: String(data.sector ?? ''),
      location: String(data.location ?? ''),
      legalStructure: (data.legalStructure ?? 'informal') as SmeBusiness['legalStructure'],
      hasTin: Boolean(data.hasTin),
      hasBankAccount: Boolean(data.hasBankAccount),
      score: Number(data.score ?? 0),
      scoreBand: String(data.scoreBand ?? ''),
      recordsScore: Number(data.recordsScore ?? 0),
      cashflowScore: Number(data.cashflowScore ?? 0),
      complianceScore: Number(data.complianceScore ?? 0),
      planningScore: Number(data.planningScore ?? 0),
      totalInflowNgn: Number(data.totalInflowNgn ?? 0),
      totalOutflowNgn: Number(data.totalOutflowNgn ?? 0),
      verifiedTxCount: Number(data.verifiedTxCount ?? 0),
      completedActionsCount: Number(data.completedActionsCount ?? 0),
      totalActionsCount: Number(data.totalActionsCount ?? 0),
      isActive: Boolean(data.isActive),
      ownerId: String(data.ownerId ?? ''),
      createdAt: data.createdAt ?? null,
      updatedAt: data.updatedAt ?? null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function deleteBusinessData(uid: string, businessId: string): Promise<void> {
  if (!ID_PATTERN.test(businessId)) throw new Error('Invalid business ID.');
  try {
    const subcollections = [
      'transactions',
      'actionItems',
      'dailyTasks',
      'expertRequests',
      'documents',
      'chatMessages',
    ] as const;
    for (const sub of subcollections) {
      const snap = await getDocs(
        query(collection(db, 'businesses', businessId, sub), where('ownerId', '==', uid), limit(400))
      );
      if (!snap.empty) {
        const batch = writeBatch(db);
        for (const d of snap.docs) batch.delete(d.ref);
        await batch.commit();
      }
    }
    const packSnap = await getDocs(
      query(collection(db, 'sharedPacks'), where('ownerId', '==', uid), limit(50))
    );
    const matchingPacks = packSnap.docs.filter((d) => d.data().businessId === businessId);
    if (matchingPacks.length > 0) {
      const pBatch = writeBatch(db);
      for (const p of matchingPacks) pBatch.delete(p.ref);
      await pBatch.commit();
    }
    const bizBatch = writeBatch(db);
    bizBatch.delete(doc(db, 'businesses', businessId));
    await bizBatch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `businesses/${businessId}`);
  }
}
