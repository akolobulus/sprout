import assert from 'node:assert/strict';
import test from 'node:test';
import {
  COMPLIANCE_GUIDES,
  VETTED_EXPERTS,
  buildSampleLagosBusiness,
  calculateSproutCreditScore,
  formatBusinessStage,
  formatLegalStructure,
  formatNaira,
  generateGapPlan,
  moveActionItemStep,
  parseWhatsAppAlertDeterministic,
  reorderActionItems,
  routeSpecialistHeuristic,
  setActionItemPriority,
  summarizeFinancials,
  validateBusinessName,
  validateDailyTaskTitle,
  validateLocation,
  validateSector,
  validateTransactionInput,
} from '../src/lib/sproutEngine.ts';

test('formatNaira formats Nigerian Naira cleanly with comma grouping', () => {
  assert.equal(formatNaira(48500), '₦48,500');
  assert.equal(formatNaira(0), '₦0');
  assert.equal(formatNaira(-12500.4), '-₦12,500');
});

test('formatLegalStructure and formatBusinessStage return readable labels', () => {
  assert.equal(formatLegalStructure('informal'), 'Unregistered / Informal');
  assert.equal(formatLegalStructure('cac_business_name'), 'CAC Business Name');
  assert.equal(formatLegalStructure('cac_ltd'), 'CAC Limited Liability (Ltd)');
  assert.equal(formatBusinessStage('informal_trader'), 'Micro / Informal Trade');
  assert.equal(formatBusinessStage('registered_sme'), 'Growing SME');
  assert.equal(formatBusinessStage('growth_startup'), 'Early-Stage Startup');
});

test('business metadata and daily task validators enforce non-empty trimmed bounds', () => {
  assert.equal(validateBusinessName("  Amina's Adire  "), "Amina's Adire");
  assert.equal(validateLocation('  Surulere, Lagos  '), 'Surulere, Lagos');
  assert.equal(validateSector('  Retail & Textiles  '), 'Retail & Textiles');
  assert.equal(validateDailyTaskTitle('  Send invoice to Chidinma  '), 'Send invoice to Chidinma');
  assert.throws(() => validateBusinessName('   '), /Business name is required/);
  assert.throws(() => validateLocation(''), /city or state is required/);
  assert.throws(() => validateSector(''), /Sector/i);
  assert.throws(() => validateDailyTaskTitle('   '), /Enter a task description/);
});

test('validateTransactionInput validates ISO dates, positive Naira bounds, and fields', () => {
  const valid = validateTransactionInput({
    date: '2026-12-10',
    type: 'inflow',
    amountNgn: 48500.456,
    category: ' Sales & Transfers ',
    counterparty: ' Chidinma Okafor ',
    description: ' Wholesale transfer ',
  });
  assert.equal(valid.amountNgn, 48500.46);
  assert.equal(valid.category, 'Sales & Transfers');
  assert.equal(valid.counterparty, 'Chidinma Okafor');

  assert.throws(
    () =>
      validateTransactionInput({
        date: '10-12-2026',
        type: 'inflow',
        amountNgn: 5000,
        category: 'Sales',
        counterparty: 'Buyer',
        description: 'Sale',
      }),
    /YYYY-MM-DD/
  );

  assert.throws(
    () =>
      validateTransactionInput({
        date: '2026-12-10',
        type: 'outflow',
        amountNgn: 0,
        category: 'Fuel',
        counterparty: 'Station',
        description: 'Diesel',
      }),
    /greater than ₦0/
  );
});

test('parseWhatsAppAlertDeterministic parses GTBank credit alerts and OPay debit alerts', () => {
  const creditAlert =
    'Credit Alert! Acct: 012***489 Amt: NGN48,500.00 Desc: TRF/ADIRE WHOLESALE/CHIDINMA OKAFOR Date: 2026-12-10 Bal: NGN312,400.00';
  const parsedCredit = parseWhatsAppAlertDeterministic(creditAlert);
  assert.ok(parsedCredit);
  assert.equal(parsedCredit.type, 'inflow');
  assert.equal(parsedCredit.amountNgn, 48500);
  assert.equal(parsedCredit.date, '2026-12-10');
  assert.equal(parsedCredit.counterparty, 'CHIDINMA OKAFOR');
  assert.equal(parsedCredit.source, 'whatsapp_alert');

  const debitAlert =
    'Debit Alert: Paid ₦18,200.00 to GIGL Logistics for waybill dispatch Date: 2026-12-09';
  const parsedDebit = parseWhatsAppAlertDeterministic(debitAlert);
  assert.ok(parsedDebit);
  assert.equal(parsedDebit.type, 'outflow');
  assert.equal(parsedDebit.amountNgn, 18200);
  assert.equal(parsedDebit.category, 'Logistics & Fuel');

  assert.equal(parseWhatsAppAlertDeterministic('Hello how is business today?'), null);
  assert.equal(parseWhatsAppAlertDeterministic('   '), null);
});

test('generateGapPlan tailors compliance, legal, operations, and startup steps with whyItMatters', () => {
  const informalPlan = generateGapPlan({
    businessStage: 'informal_trader',
    legalStructure: 'informal',
    hasTin: false,
    hasBankAccount: false,
    hasContracts: false,
    hasOperationsDocs: false,
    recordKeepingMethod: 'notebooks',
    fundingGoal: 'contract_readiness',
  });
  assert.equal(informalPlan.length, 8);
  assert.equal(informalPlan[0].category, 'compliance');
  assert.equal(informalPlan[0].estimatedCostNgn, 15000);
  assert.ok(informalPlan.every((a) => a.whyItMatters.length > 15 && a.whyItMatters.length <= 240));
  assert.ok(informalPlan.some((a) => a.title.includes('FIRS Tax Identification Number')));
  assert.ok(informalPlan.some((a) => a.title.includes('dedicated SME bank account')));
  assert.ok(informalPlan.some((a) => a.category === 'legal'));
  assert.ok(informalPlan.some((a) => a.category === 'operations'));

  const formalStartupPlan = generateGapPlan({
    businessStage: 'growth_startup',
    legalStructure: 'cac_ltd',
    hasTin: true,
    hasBankAccount: true,
    hasContracts: true,
    hasOperationsDocs: true,
    recordKeepingMethod: 'spreadsheets',
    fundingGoal: 'seed_investment',
  });
  assert.equal(formalStartupPlan.length, 3);
  assert.ok(formalStartupPlan.some((a) => a.title.includes('Business Model Canvas')));
  assert.ok(!formalStartupPlan.some((a) => a.title.includes('Register Business Name with CAC')));
});

test('summarizeFinancials and calculateSproutCreditScore reward verification, compliance, and completion', () => {
  const seed = buildSampleLagosBusiness('demo-user');
  assert.ok(seed.dailyTasks.length >= 3);
  const summary = summarizeFinancials(seed.transactions);

  assert.equal(summary.totalInflowNgn, 355500);
  assert.equal(summary.totalOutflowNgn, 117500);
  assert.equal(summary.netCashflowNgn, 238000);
  assert.equal(summary.verifiedCount, 5);
  assert.equal(summary.unverifiedCount, 1);

  const baselineScore = calculateSproutCreditScore(
    seed.business,
    seed.transactions,
    seed.actionItems,
    seed.documents
  );
  assert.ok(baselineScore.recordsScore >= 0 && baselineScore.recordsScore <= 30);
  assert.ok(baselineScore.cashflowScore >= 0 && baselineScore.cashflowScore <= 25);
  assert.ok(baselineScore.complianceScore >= 0 && baselineScore.complianceScore <= 25);
  assert.ok(baselineScore.planningScore >= 0 && baselineScore.planningScore <= 20);
  assert.ok(baselineScore.total >= 55 && baselineScore.total <= 100);

  // Completing TIN + CAC Ltd + contracts + all actions should lift the score to Lender & Investor Ready
  const improvedBusiness = {
    ...seed.business,
    hasTin: true,
    hasContracts: true,
    legalStructure: 'cac_ltd' as const,
  };
  const completedActions = seed.actionItems.map((a) => ({ ...a, done: true }));
  const improvedScore = calculateSproutCreditScore(
    improvedBusiness,
    seed.transactions,
    completedActions,
    seed.documents
  );
  assert.ok(
    improvedScore.total >= baselineScore.total + 10,
    `Expected score lift >= 10, got ${improvedScore.total} vs ${baselineScore.total}`
  );
  assert.equal(improvedScore.band, 'Lender & Investor Ready');
});

test('compliance guides and vetted experts include transparent pricing and steps', () => {
  assert.ok(COMPLIANCE_GUIDES.length >= 3);
  assert.ok(COMPLIANCE_GUIDES.every((g) => g.steps.length >= 3 && g.whyFinanciersCare.length > 10));
  assert.ok(VETTED_EXPERTS.length >= 5);
  assert.ok(VETTED_EXPERTS.every((e) => e.startingPriceNgn >= 10000 && e.turnaround.length > 0));
});

test('routeSpecialistHeuristic routes Nigerian SME topics to the right specialist', () => {
  assert.equal(routeSpecialistHeuristic('How do I get my CAC and FIRS TIN?'), 'compliance');
  assert.equal(
    routeSpecialistHeuristic('Draft a supplier agreement with payment clauses'),
    'contracts'
  );
  assert.equal(
    routeSpecialistHeuristic('Build a 12-month business plan and break-even forecast'),
    'planning'
  );
  assert.equal(
    routeSpecialistHeuristic('Calculate profit margin and cash flow from my receipts'),
    'bookkeeping'
  );
  assert.equal(
    routeSpecialistHeuristic('How do I raise my credit score for a microfinance loan?'),
    'readiness'
  );
  assert.equal(routeSpecialistHeuristic('Hello Sprout'), 'router');
});

test('roadmap action items can be dragged, stepped, and re-prioritized cleanly', () => {
  const seed = buildSampleLagosBusiness('demo-user');
  const openItems = seed.actionItems.filter((a) => !a.done);
  assert.ok(openItems.length >= 3);

  const lastOpen = openItems[openItems.length - 1];
  const firstOpen = openItems[0];

  const { nextItems, updates } = reorderActionItems(seed.actionItems, lastOpen.id, firstOpen.id);
  assert.equal(nextItems[0].id, lastOpen.id);
  assert.equal(nextItems[0].priority, firstOpen.priority);
  assert.equal(nextItems[0].sortOrder, 0);
  assert.ok(updates.length >= 2);

  const stepped = moveActionItemStep(nextItems, nextItems[1].id, 'up');
  assert.equal(stepped.nextItems[0].id, nextItems[1].id);

  const reprioritized = setActionItemPriority(stepped.nextItems, firstOpen.id, 3);
  const movedTarget = reprioritized.nextItems.find((a) => a.id === firstOpen.id);
  assert.equal(movedTarget?.priority, 3);
});
