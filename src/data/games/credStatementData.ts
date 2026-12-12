// Fictional Financial Control-Room Scenarios, Transactions & Educational Tips for CRED — STATEMENT ZERO
// Strictly fictional entertainment simulation — never connects to real banking APIs or predicts real credit scores.

export type TransactionCategory = 'essential' | 'subscription' | 'optional' | 'duplicate';

export type AllocationBucketKey = 'statement' | 'obligations' | 'recurring';

export interface LedgerTransaction {
  id: string;
  merchant: string;
  amount: number; // in simulated INR (₹)
  timestamp: string;
  cardLast4: string;
  tag: 'RECURRING' | 'ONE-TIME' | 'ALERT';
  hintBadge?: string;
  expectedCategory: TransactionCategory;
  note: string;
  canPauseInAudit?: boolean;
}

export interface ObligationBucketConfig {
  key: AllocationBucketKey;
  title: string;
  deadlineLabel: string;
  targetAmount: number;
  minTrapAmount?: number;
  hintText: string;
  eduNote: string;
}

export interface CredScenarioConfig {
  id: string;
  monthLabel: string;
  availableFunds: number;
  initialStatementDue: number;
  transactions: LedgerTransaction[];
  buckets: [ObligationBucketConfig, ObligationBucketConfig, ObligationBucketConfig];
}

export const CRED_SCENARIOS: CredScenarioConfig[] = [
  {
    id: 'stmt-nov-control',
    monthLabel: 'FICTIONAL STATEMENT · CYCLE 11',
    availableFunds: 42000,
    initialStatementDue: 18500,
    transactions: [
      {
        id: 'tx-coffee-dup',
        merchant: 'Artisan Coffee Roasters',
        amount: 480,
        timestamp: '14:22 IST · ×2 BILLED',
        cardLast4: '4829',
        tag: 'ALERT',
        hintBadge: 'DUPLICATE? ×2 TIMESTAMP',
        expectedCategory: 'duplicate',
        note: 'Two identical ₹480 debits at 14:22 IST. Flagging duplicates protects your available balance.',
      },
      {
        id: 'tx-cloud-sub',
        merchant: 'CloudVault Ultra Auto-Pay',
        amount: 2400,
        timestamp: '03:00 IST · MONTHLY',
        cardLast4: '4829',
        tag: 'RECURRING',
        hintBadge: 'AUTO-RENEWAL',
        expectedCategory: 'subscription',
        canPauseInAudit: true,
        note: 'Subscriptions never forget. Auditing recurring charges frees room before due day.',
      },
      {
        id: 'tx-power-grid',
        merchant: 'Metro Grid & Fiber Utility',
        amount: 4200,
        timestamp: '09:15 IST · ESSENTIAL',
        cardLast4: '4829',
        tag: 'ONE-TIME',
        expectedCategory: 'essential',
        note: 'Core household infrastructure—keep funded ahead of payment cutoffs.',
      },
      {
        id: 'tx-stream-sub',
        merchant: '4K Cinema Club Plus',
        amount: 1100,
        timestamp: '01:05 IST · MONTHLY',
        cardLast4: '4829',
        tag: 'RECURRING',
        hintBadge: 'AUTO-RENEWAL',
        expectedCategory: 'subscription',
        canPauseInAudit: true,
        note: 'Small recurring plans quietly compound unless sorted into your subscription ledger.',
      },
      {
        id: 'tx-sneaker-drop',
        merchant: 'Midnight Studio Drop',
        amount: 5000,
        timestamp: '23:40 IST · LIFESTYLE',
        cardLast4: '4829',
        tag: 'ONE-TIME',
        expectedCategory: 'optional',
        note: 'Discretionary impulse spend—fine inside budget, lower priority than statement clearing.',
      },
      {
        id: 'tx-transit-pass',
        merchant: 'City Fuel & Transit Pass',
        amount: 3800,
        timestamp: '08:10 IST · ESSENTIAL',
        cardLast4: '4829',
        tag: 'ONE-TIME',
        expectedCategory: 'essential',
        note: 'Predictable monthly mobility cost belonging cleanly under essentials.',
      },
    ],
    buckets: [
      {
        key: 'statement',
        title: '1. STATEMENT ZERO CLEAR',
        deadlineLabel: 'DUE TODAY · T-0',
        targetAmount: 18500,
        minTrapAmount: 1850,
        hintText: 'Full ₹18,500 clears statement to ₹0 vs ₹1,850 Min Due',
        eduNote:
          'Paying only Minimum Due stops late fees but leaves the remaining balance open. Full statement clear brings balance to zero.',
      },
      {
        key: 'obligations',
        title: '2. UPCOMING OBLIGATIONS',
        deadlineLabel: 'DUE IN 2 DAYS',
        targetAmount: 8000,
        hintText: 'Housing, utilities & scheduled transfers (₹8,000)',
        eduNote:
          'Funding fixed obligations alongside your statement avoids last-minute liquidity crunch.',
      },
      {
        key: 'recurring',
        title: '3. RECURRING VAULT',
        deadlineLabel: 'DUE IN 4 DAYS',
        targetAmount: 6500,
        hintText: 'Active recurring plans (₹6,500 base — trim unused subs)',
        eduNote:
          'Reviewing recurring subscriptions regularly prevents silent monthly drift on idle trials.',
      },
    ],
  },
];

export const CRED_MICROCOPY_POOL = [
  'Your statement has entered the building.',
  'Every rupee has a destination.',
  'Subscriptions. They never forget.',
  'Priorities look good on you.',
  "Outstanding. Let's make it outstanding no more.",
  'Zero is a beautiful number.',
  'Your finances have been reconciled.',
] as const;

export const CRED_EDUCATION_CARDS = [
  {
    id: 'edu-full-vs-min',
    title: 'Full Statement vs Minimum Due',
    summary:
      'Minimum amount due only covers a tiny fraction—never clears the underlying statement balance.',
  },
  {
    id: 'edu-duplicates',
    title: 'Spotting Duplicate Debits',
    summary:
      'Scanning timestamps catches rare double-captures before statements settle.',
  },
  {
    id: 'edu-subs',
    title: 'Recurring Subscription Drift',
    summary:
      'Isolating auto-renewals in a separate bucket stops forgotten plans from crowding essentials.',
  },
  {
    id: 'edu-utilization',
    title: 'Healthy Liquidity Buffer',
    summary:
      'Clearing balances in full while holding a cash reserve keeps utilization low and calm.',
  },
] as const;

export type CredOutcomeTierKey = 'master' | 'balancer' | 'conductor';

export interface CredOutcomeMeta {
  key: CredOutcomeTierKey;
  title: 'MASTER OF THE STATEMENT' | 'THE BALANCER' | 'THE FINANCIAL CONDUCTOR';
  tagline: string;
  rareWord: string;
  rareWordMeaning: string;
  legacyScore4: 4 | 3 | 2;
}

export const CRED_OUTCOMES: Record<CredOutcomeTierKey, CredOutcomeMeta> = {
  master: {
    key: 'master',
    title: 'MASTER OF THE STATEMENT',
    tagline: 'An impeccable sense of financial orchestration.',
    rareWord: 'SANGFROID',
    rareWordMeaning: 'Unshakeable, deadpan cool under extreme pressure.',
    legacyScore4: 4,
  },
  balancer: {
    key: 'balancer',
    title: 'THE BALANCER',
    tagline: "Balance is an art. You're finding your rhythm.",
    rareWord: 'EQUANIMOUS',
    rareWordMeaning: 'Poised, composed, and steady across shifting priorities.',
    legacyScore4: 3,
  },
  conductor: {
    key: 'conductor',
    title: 'THE FINANCIAL CONDUCTOR',
    tagline: 'Every transaction has a story. You know how to read it.',
    rareWord: 'PANACHE',
    rareWordMeaning: 'Self-assured elegance and sharp eye for pattern.',
    legacyScore4: 2,
  },
};
