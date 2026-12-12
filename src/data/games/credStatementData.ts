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

export interface CredSpriteQuote {
  id: string;
  emotion: 'sprint' | 'hyped' | 'panicked';
  speaker: string;
  quote: string;
  beginnerNote: string;
}

export const CRED_SPRITE_QUOTES: CredSpriteQuote[] = [
  {
    id: 'q-indiranagar',
    emotion: 'panicked',
    speaker: 'CARD MASCOT · DEADPAN',
    quote: '"Indiranagar ka Gunda hoon main... until a duplicate ₹480 latte hits my bill."',
    beginnerNote: 'Quick tip: Always check timestamps — same amount twice at the same minute means double billing!',
  },
  {
    id: 'q-zero-number',
    emotion: 'hyped',
    speaker: 'CRED ARCHIVE',
    quote: '"Everyone pays bills. Only legends make ₹0 look effortless."',
    beginnerNote: 'Beginner guide: Clearing your FULL Statement Due brings debt to ₹0 so zero interest piles up.',
  },
  {
    id: 'q-min-due-trap',
    emotion: 'panicked',
    speaker: 'STATEMENT TRUTH',
    quote: '"Minimum Due is basically interest wearing a polite tuxedo."',
    beginnerNote: 'Why avoid Min Due? Paying just ₹1,850 leaves ₹16,650 unpaid — and banks charge steep interest on it.',
  },
  {
    id: 'q-subs-never-forget',
    emotion: 'sprint',
    speaker: 'CRED RESEARCH',
    quote: '"That free trial from 2023? Subscriptions. They never forget."',
    beginnerNote: 'Beginner guide: Pausing unused auto-renewals frees up cash you can use to clear real bills.',
  },
  {
    id: 'q-javelin-precision',
    emotion: 'hyped',
    speaker: 'GOLD MEDAL LOGIC',
    quote: '"Pay on time with deadpan calm. Celebrate like you just cleared the stadium."',
    beginnerNote: 'Order matters: Essentials + Full Statement first, discretionary lifestyle spends last.',
  },
  {
    id: 'q-retro-drama',
    emotion: 'sprint',
    speaker: '90s REPLAY DESK',
    quote: '"When you spot every auto-debit before due date — pure main-character energy."',
    beginnerNote: 'No finance degree needed: Just sort each card by what it is, then fill the buckets to zero!',
  },
];

export const CRED_JARGON_EXPLAINERS = {
  availableFunds: {
    term: 'Available Funds',
    simple: 'The cash currently sitting in your bank account ready to pay this month’s bills.',
  },
  statementDue: {
    term: 'Statement Due',
    simple: 'Your total monthly card bill. Bring this down to ₹0 so you pay zero interest charges.',
  },
  minDueTrap: {
    term: 'Minimum Due vs Full Clear',
    simple: 'Min Due (₹1,850) only stops a late-fee fine — banks still charge high monthly interest on the rest!',
  },
  duplicateAlert: {
    term: 'Duplicate Debit',
    simple: 'A swipe accidentally charged twice at the exact same minute. Flagging it gets your ₹480 refunded.',
  },
  recurringVault: {
    term: 'Subscriptions Vault',
    simple: 'Monthly auto-debits (streaming, cloud storage). Pausing ones you ignore keeps extra cash in your pocket.',
  },
} as const;

export const CRED_EDUCATION_CARDS = [
  {
    id: 'edu-full-vs-min',
    title: 'Full Statement vs Minimum Due',
    summary:
      'Minimum Due (₹1,850) avoids late fines, but leaves ₹16,650 open. Pay Full Statement to hit ₹0!',
  },
  {
    id: 'edu-duplicates',
    title: 'Spotting Duplicate Debits',
    summary:
      'Check timestamps! Two identical charges at 14:22 IST means an accidental double swipe you can recover.',
  },
  {
    id: 'edu-subs',
    title: 'Recurring Subscription Drift',
    summary:
      'Isolate auto-renewals in their own bucket and pause unused trials before due day.',
  },
  {
    id: 'edu-utilization',
    title: 'Healthy Liquidity Buffer',
    summary:
      'Clear bills in full while keeping leftover reserve cash in your account for real-life flexibility.',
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

