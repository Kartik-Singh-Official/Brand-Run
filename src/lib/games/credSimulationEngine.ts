// Deterministic Ledger State & Reconciliation Scoring Engine for CRED — STATEMENT ZERO
// Pure local math — no external banking connections, no randomness, no negative verdicts.

import {
  CRED_OUTCOMES,
  CRED_SCENARIOS,
  type AllocationBucketKey,
  type CredOutcomeMeta,
  type CredScenarioConfig,
  type TransactionCategory,
} from '@/data/games/credStatementData';
import type { BrandDefinition } from '@/data/iconicBrands';
import type {
  StrategyAttributeKey,
  StrategyAttributes,
  VerdictIdentityTitle,
  WallPlayRecord,
  WallRunSummary,
} from '@/engine/brandWallsTypes';

export interface CredSimulationState {
  scenario: CredScenarioConfig;
  sortedMap: Record<string, TransactionCategory>;
  sortAccuracyCount: number;
  duplicateCaught: boolean;
  subscriptionsTrimmed: boolean;
  trimmedSavings: number;
  recoveredDuplicateAmount: number;
  usedMinimumDueTrap: boolean;
  allocations: Record<AllocationBucketKey, number>;
  elapsedSec: number;
}

export interface CredReconciliationMetrics {
  availablePool: number;
  totalAllocated: number;
  remainingFunds: number;
  effectiveRecurringTarget: number;
  outstandingStatementBalance: number;
  statementClearedZero: boolean;
  obligationsFunded: boolean;
  recurringFunded: boolean;
  deadlinesManagedCount: number;
  sortedCount: number;
  sortAccuracyCount: number;
  duplicateCaught: boolean;
  simulationScore: number;
  outcome: CredOutcomeMeta;
}

export function createInitialCredState(
  scenario: CredScenarioConfig = CRED_SCENARIOS[0]
): CredSimulationState {
  return {
    scenario,
    sortedMap: {},
    sortAccuracyCount: 0,
    duplicateCaught: false,
    subscriptionsTrimmed: false,
    trimmedSavings: 0,
    recoveredDuplicateAmount: 0,
    usedMinimumDueTrap: false,
    allocations: {
      statement: 0,
      obligations: 0,
      recurring: 0,
    },
    elapsedSec: 0,
  };
}

export function sortTransaction(
  state: CredSimulationState,
  txId: string,
  chosenCategory: TransactionCategory
): { next: CredSimulationState; isExpected: boolean } {
  const tx = state.scenario.transactions.find((t) => t.id === txId);
  if (!tx) return { next: state, isExpected: false };

  const sortedMap: Record<string, TransactionCategory> = {
    ...state.sortedMap,
    [txId]: chosenCategory,
  };

  let sortAccuracyCount = 0;
  let duplicateCaught = false;
  let recoveredDuplicateAmount = 0;

  for (const item of state.scenario.transactions) {
    const picked = sortedMap[item.id];
    if (picked && picked === item.expectedCategory) {
      sortAccuracyCount++;
      if (item.expectedCategory === 'duplicate') {
        duplicateCaught = true;
        recoveredDuplicateAmount += item.amount;
      }
    }
  }

  return {
    isExpected: chosenCategory === tx.expectedCategory,
    next: {
      ...state,
      sortedMap,
      sortAccuracyCount,
      duplicateCaught,
      recoveredDuplicateAmount,
    },
  };
}

export function computeCredMetrics(state: CredSimulationState): CredReconciliationMetrics {
  const { scenario, allocations } = state;
  const availablePool = scenario.availableFunds + state.recoveredDuplicateAmount;

  const statementBucket = scenario.buckets.find((b) => b.key === 'statement')!;
  const obligationsBucket = scenario.buckets.find((b) => b.key === 'obligations')!;
  const recurringBucket = scenario.buckets.find((b) => b.key === 'recurring')!;

  const effectiveRecurringTarget = Math.max(
    1000,
    recurringBucket.targetAmount - state.trimmedSavings
  );

  const totalAllocated = allocations.statement + allocations.obligations + allocations.recurring;
  const remainingFunds = Math.max(0, availablePool - totalAllocated);

  const outstandingStatementBalance = Math.max(
    0,
    statementBucket.targetAmount - allocations.statement
  );
  const statementClearedZero = outstandingStatementBalance === 0;
  const obligationsFunded = allocations.obligations >= obligationsBucket.targetAmount;
  const recurringFunded = allocations.recurring >= effectiveRecurringTarget;

  let deadlinesManagedCount = 0;
  if (statementClearedZero) deadlinesManagedCount++;
  if (obligationsFunded) deadlinesManagedCount++;
  if (recurringFunded) deadlinesManagedCount++;

  const sortedCount = Object.keys(state.sortedMap).length;
  const totalTx = scenario.transactions.length;

  const sortScore = state.sortAccuracyCount * 55;
  const dupBonus = state.duplicateCaught ? 120 : 0;
  const trimBonus = state.subscriptionsTrimmed ? 90 : 0;
  const clearBonus = statementClearedZero
    ? 260
    : Math.round((allocations.statement / Math.max(1, statementBucket.targetAmount)) * 160);
  const obligationBonus = obligationsFunded
    ? 120
    : Math.round((allocations.obligations / Math.max(1, obligationsBucket.targetAmount)) * 75);
  const recurringBonus = recurringFunded
    ? 80
    : Math.round((allocations.recurring / Math.max(1, effectiveRecurringTarget)) * 50);

  const simulationScore =
    sortScore + dupBonus + trimBonus + clearBonus + obligationBonus + recurringBonus;

  let outcome = CRED_OUTCOMES.conductor;
  if (
    statementClearedZero &&
    obligationsFunded &&
    state.sortAccuracyCount >= Math.max(4, totalTx - 2)
  ) {
    outcome = CRED_OUTCOMES.master;
  } else if (statementClearedZero || deadlinesManagedCount >= 2 || simulationScore >= 540) {
    outcome = CRED_OUTCOMES.balancer;
  }

  return {
    availablePool,
    totalAllocated,
    remainingFunds,
    effectiveRecurringTarget,
    outstandingStatementBalance,
    statementClearedZero,
    obligationsFunded,
    recurringFunded,
    deadlinesManagedCount,
    sortedCount,
    sortAccuracyCount: state.sortAccuracyCount,
    duplicateCaught: state.duplicateCaught,
    simulationScore,
    outcome,
  };
}

export function allocateFundsToBucket(
  state: CredSimulationState,
  bucketKey: AllocationBucketKey,
  nextAmountRaw: number
): CredSimulationState {
  const { scenario } = state;
  const availablePool = scenario.availableFunds + state.recoveredDuplicateAmount;
  const bucket = scenario.buckets.find((b) => b.key === bucketKey);
  if (!bucket) return state;

  const maxBucketTarget =
    bucketKey === 'recurring'
      ? Math.max(1000, bucket.targetAmount - state.trimmedSavings)
      : bucket.targetAmount;

  const otherAllocated = (Object.keys(state.allocations) as AllocationBucketKey[])
    .filter((k) => k !== bucketKey)
    .reduce((acc, k) => acc + state.allocations[k], 0);

  const maxAffordable = Math.max(0, availablePool - otherAllocated);
  const clamped = Math.max(0, Math.min(nextAmountRaw, maxBucketTarget, maxAffordable));

  return {
    ...state,
    usedMinimumDueTrap:
      bucketKey === 'statement'
        ? clamped > 0 && clamped === bucket.minTrapAmount
        : state.usedMinimumDueTrap,
    allocations: {
      ...state.allocations,
      [bucketKey]: clamped,
    },
  };
}

export function toggleSubscriptionAudit(state: CredSimulationState): CredSimulationState {
  const nextTrimmed = !state.subscriptionsTrimmed;
  const savings = nextTrimmed ? 2400 : 0;
  const recurringBucket = state.scenario.buckets.find((b) => b.key === 'recurring')!;
  const newTarget = Math.max(1000, recurringBucket.targetAmount - savings);
  return {
    ...state,
    subscriptionsTrimmed: nextTrimmed,
    trimmedSavings: savings,
    allocations: {
      ...state.allocations,
      recurring: Math.min(state.allocations.recurring, newTarget),
    },
  };
}

const ATTR_LABELS: Record<StrategyAttributeKey, string> = {
  differentiation: 'Ledger Precision',
  relevance: 'Priority Sense',
  consistency: 'Subscription Discipline',
  trust: 'Risk Awareness',
  effectiveness: 'Statement Clearing',
  advantage: 'Reserve Buffer',
};

export function buildCredVerdictSummary(
  brand: BrandDefinition,
  state: CredSimulationState
): WallRunSummary {
  const m = computeCredMetrics(state);
  const pctReserve = Math.min(
    100,
    Math.round((m.remainingFunds / Math.max(1, m.availablePool)) * 220)
  );
  const pctClear = m.statementClearedZero
    ? 96
    : Math.max(
        32,
        Math.round((state.allocations.statement / Math.max(1, state.scenario.initialStatementDue)) * 90)
      );

  const attrs: StrategyAttributes = {
    differentiation: Math.min(98, 50 + m.sortAccuracyCount * 8),
    relevance: Math.min(98, 52 + m.deadlinesManagedCount * 15),
    consistency: m.recurringFunded || state.subscriptionsTrimmed ? 90 : 60,
    trust: m.duplicateCaught ? 96 : 64,
    effectiveness: Math.min(98, pctClear),
    advantage: Math.max(54, Math.min(95, pctReserve)),
  };

  const sortedAttrs = (Object.keys(attrs) as StrategyAttributeKey[])
    .map((key) => ({ key, label: ATTR_LABELS[key], value: attrs[key] }))
    .sort((a, b) => b.value - a.value);

  const wallHistory: WallPlayRecord[] = [
    {
      wallIndex: 0,
      scenario: {
        id: 'cred-sort-ledger',
        category: 'LEDGER SORT',
        dimension: 'buyer',
        wallType: 'concrete',
        difficulty: 1,
        question: 'Separated essentials, subscriptions, optional & duplicates?',
        description: 'Ledger Sort',
        choices: [
          {
            id: 's-ok',
            label: `${m.sortAccuracyCount}/${state.scenario.transactions.length} transactions accurately sorted`,
            icon: '✓',
            isCorrect: true,
            qualityScore: 90,
            consequences: {},
          },
          { id: 's-alt', label: 'Left ledger unsorted', icon: '⚡', isCorrect: false, qualityScore: 0, consequences: {} },
          { id: 's-alt2', label: 'Mixed subs with essentials', icon: '⚡', isCorrect: false, qualityScore: 0, consequences: {} },
        ],
        correctIndex: 0,
        explanation: m.duplicateCaught
          ? `Sorted ${m.sortAccuracyCount}/${state.scenario.transactions.length} entries and flagged the duplicate ₹${state.recoveredDuplicateAmount} debit.`
          : 'Inspecting timestamps helps isolate duplicate captures and recurring auto-renewals early.',
        approachDurationSec: 12,
      },
      chosenLane: m.sortAccuracyCount >= 4 ? 0 : 1,
      isCorrect: m.sortAccuracyCount >= 4,
      pointsEarned: m.sortAccuracyCount * 55,
      comboAtResolution: m.deadlinesManagedCount,
      livesRemaining: 1,
    },
    {
      wallIndex: 1,
      scenario: {
        id: 'cred-statement-zero',
        category: 'STATEMENT ZERO',
        dimension: 'brief',
        wallType: 'neon',
        difficulty: 2,
        question: 'Cleared simulated statement balance to ₹0 before cutoff?',
        description: 'Statement Clear',
        choices: [
          {
            id: 'st-ok',
            label: m.statementClearedZero
              ? '₹0 Remaining — Full Statement Cleared'
              : `₹${m.outstandingStatementBalance.toLocaleString('en-IN')} remaining balance`,
            icon: m.statementClearedZero ? '✓' : '✕',
            isCorrect: true,
            qualityScore: m.statementClearedZero ? 100 : 40,
            consequences: {},
          },
          { id: 'st-min', label: 'Paid only Minimum Due', icon: '⚡', isCorrect: false, qualityScore: 0, consequences: {} },
          { id: 'st-skip', label: 'Skipped statement cutoff', icon: '⚡', isCorrect: false, qualityScore: 0, consequences: {} },
        ],
        correctIndex: 0,
        explanation:
          'Minimum Amount Due only covers a small fraction; clearing the full statement brings outstanding balance to zero.',
        approachDurationSec: 12,
      },
      chosenLane: m.statementClearedZero ? 0 : 1,
      isCorrect: m.statementClearedZero,
      pointsEarned: m.statementClearedZero ? 260 : 100,
      comboAtResolution: m.deadlinesManagedCount,
      livesRemaining: 1,
    },
    {
      wallIndex: 2,
      scenario: {
        id: 'cred-obligations',
        category: 'OBLIGATIONS',
        dimension: 'ai_slop',
        wallType: 'standard',
        difficulty: 3,
        question: 'Prioritized upcoming housing, utility & subscription obligations?',
        description: 'Obligations',
        choices: [
          {
            id: 'ob-ok',
            label: `${m.deadlinesManagedCount}/3 deadlines funded cleanly`,
            icon: '✓',
            isCorrect: true,
            qualityScore: 85,
            consequences: {},
          },
          { id: 'ob-alt', label: 'Left utility due uncovered', icon: '⚡', isCorrect: false, qualityScore: 0, consequences: {} },
          { id: 'ob-alt2', label: 'Forgot recurring auto-pay', icon: '⚡', isCorrect: false, qualityScore: 0, consequences: {} },
        ],
        correctIndex: 0,
        explanation: 'Prioritizing near-term deadlines protects liquidity while keeping idle cash in reserve.',
        approachDurationSec: 12,
      },
      chosenLane: m.deadlinesManagedCount >= 2 ? 0 : 1,
      isCorrect: m.deadlinesManagedCount >= 2,
      pointsEarned: m.deadlinesManagedCount * 80,
      comboAtResolution: m.deadlinesManagedCount,
      livesRemaining: 1,
    },
    {
      wallIndex: 3,
      scenario: {
        id: 'cred-reserve-buffer',
        category: 'LIQUIDITY RESERVE',
        dimension: 'rival',
        wallType: 'boss',
        difficulty: 4,
        isBoss: true,
        question: 'Reconciled system while maintaining a healthy cash reserve?',
        description: 'Reserve Discipline',
        choices: [
          {
            id: 'rb-ok',
            label: `₹${m.remainingFunds.toLocaleString('en-IN')} healthy reserve preserved`,
            icon: '✓',
            isCorrect: true,
            qualityScore: 90,
            consequences: {},
          },
          { id: 'rb-alt', label: 'Depleted balance to ₹0 cash', icon: '⚡', isCorrect: false, qualityScore: 0, consequences: {} },
          { id: 'rb-alt2', label: 'Missed subscription audit', icon: '⚡', isCorrect: false, qualityScore: 0, consequences: {} },
        ],
        correctIndex: 0,
        explanation: 'Smart orchestration balances clearing obligations in full with retaining calm liquidity.',
        approachDurationSec: 10,
      },
      chosenLane: m.remainingFunds >= 4000 ? 0 : 1,
      isCorrect: m.remainingFunds >= 4000,
      pointsEarned: 120,
      comboAtResolution: m.deadlinesManagedCount,
      livesRemaining: 1,
    },
  ];

  const identityMap: Record<number, VerdictIdentityTitle> = {
    4: 'THE BRAND ARCHITECT',
    3: 'THE STRATEGY GENIUS',
    2: 'THE CATEGORY DOMINATOR',
  };

  return {
    brandSlug: brand.slug,
    brandName: brand.name,
    totalWalls: 4,
    wallsCleared: m.outcome.legacyScore4,
    correctCount: m.outcome.legacyScore4,
    incorrectCount: 4 - m.outcome.legacyScore4,
    score: m.simulationScore,
    legacyScore4: m.outcome.legacyScore4,
    highestCombo: m.deadlinesManagedCount,
    livesRemaining: 1,
    maxLives: 1,
    attributes: attrs,
    strongestAttribute: sortedAttrs[0],
    weakestAttribute: sortedAttrs[sortedAttrs.length - 1],
    identity: identityMap[m.outcome.legacyScore4] ?? 'THE STRATEGY GENIUS',
    tierKey: m.outcome.key === 'master' ? 'ceo' : m.outcome.key === 'balancer' ? 'md' : 'probation',
    badgeColor: '#E5C158',
    insight: m.outcome.tagline,
    shareHook: `${m.outcome.title} · STATEMENT ZERO`,
    waitlistPivot: m.statementClearedZero
      ? `You brought a fictional ₹18,500 statement cleanly to ₹0 while keeping ₹${m.remainingFunds.toLocaleString('en-IN')} in reserve. Precision like that deserves Jammie.`
      : `You orchestrated ${m.deadlinesManagedCount}/3 deadlines with ₹${m.remainingFunds.toLocaleString('en-IN')} reserve. Bring that same clarity to your brand voice with Jammie.`,
    waitlistCta: 'Bring The Same Precision To Jammie →',
    wallHistory,
    challengeSeed: 1,
    rarePersonalityWord: m.outcome.title,
    rarePersonalityMeaning: m.outcome.tagline,
    viralTagline: m.outcome.tagline,
    gameDurationSec: Number(state.elapsedSec.toFixed(1)),
  };
}
