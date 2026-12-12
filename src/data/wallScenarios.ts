import type { BrandDefinition, BrandGate, GateDimension, LaneIndex } from '@/data/iconicBrands';
import type { EngineSnapshot } from '@/engine/brandWallsEngine';
import type {
  StrategyAttributeKey,
  StrategyAttributes,
  VerdictIdentityTitle,
  WallChoice,
  WallRunSummary,
  WallScenario,
  WallType,
} from '@/engine/brandWallsTypes';

/** Deterministic PRNG so challenge links replay exact scenario order and lane placements */
function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function deriveSeedFromString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) || 424242;
}

function shuffleWithRng<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const DIMENSION_TO_WALL: Record<GateDimension, { wallType: WallType; iconOk: string; iconTrap: string; iconFail: string }> = {
  buyer: { wallType: 'concrete', iconOk: '🛡', iconTrap: '⚖', iconFail: '💨' },
  brief: { wallType: 'standard', iconOk: '🎯', iconTrap: '📄', iconFail: '📢' },
  ai_slop: { wallType: 'glass', iconOk: '💎', iconTrap: '🪞', iconFail: '🤖' },
  rival: { wallType: 'competitor', iconOk: '⚔', iconTrap: '📉', iconFail: '🏳' },
};

const DIMENSION_DELTAS: Record<
  GateDimension,
  {
    ok: Partial<StrategyAttributes>;
    trap: Partial<StrategyAttributes>;
    fail: Partial<StrategyAttributes>;
  }
> = {
  buyer: {
    ok: { differentiation: 9, relevance: 8, consistency: 7 },
    trap: { relevance: 2, differentiation: -6, consistency: -4 },
    fail: { differentiation: -12, consistency: -10, trust: -6 },
  },
  brief: {
    ok: { effectiveness: 9, trust: 7, relevance: 6 },
    trap: { effectiveness: -4, consistency: 2, advantage: -4 },
    fail: { trust: -10, effectiveness: -10, relevance: -6 },
  },
  ai_slop: {
    ok: { differentiation: 10, consistency: 9, trust: 6 },
    trap: { differentiation: -5, effectiveness: -4 },
    fail: { differentiation: -14, trust: -10, consistency: -10 },
  },
  rival: {
    ok: { advantage: 11, differentiation: 8, effectiveness: 6 },
    trap: { advantage: -6, effectiveness: -4 },
    fail: { advantage: -14, differentiation: -10, trust: -6 },
  },
};

function convertGateToWallScenario(
  gate: BrandGate,
  difficulty: 1 | 2 | 3,
  rng: () => number
): WallScenario {
  const style = DIMENSION_TO_WALL[gate.dimension];
  const deltas = DIMENSION_DELTAS[gate.dimension];

  const mapped: WallChoice[] = gate.options.map((opt) => {
    if (opt.kind === 'correct') {
      return {
        id: opt.id,
        label: opt.label,
        icon: style.iconOk,
        isCorrect: true,
        qualityScore: 70,
        consequences: deltas.ok,
      };
    }
    if (opt.kind === 'trap') {
      return {
        id: opt.id,
        label: opt.label,
        icon: style.iconTrap,
        isCorrect: false,
        qualityScore: 25,
        consequences: deltas.trap,
      };
    }
    return {
      id: opt.id,
      label: opt.label,
      icon: style.iconFail,
      isCorrect: false,
      qualityScore: 0,
      consequences: deltas.fail,
    };
  });

  const shuffled = shuffleWithRng(mapped, rng) as [WallChoice, WallChoice, WallChoice];
  const correctIndex = shuffled.findIndex((c) => c.isCorrect) as LaneIndex;

  return {
    id: gate.id,
    category: gate.dimensionLabel.toUpperCase(),
    dimension: gate.dimension,
    wallType: style.wallType,
    difficulty,
    question: gate.crisis,
    description: `${gate.dimensionLabel} call — protect the brand.`,
    choices: shuffled,
    correctIndex: correctIndex >= 0 ? correctIndex : 1,
    explanation: gate.founderTip,
    approachDurationSec: difficulty === 1 ? 7.0 : difficulty === 2 ? 6.5 : 6.0,
  };
}

interface StrategicTemplate {
  id: string;
  category: string;
  dimension: GateDimension;
  wallType: WallType;
  difficulty: 1 | 2 | 3;
  buildQuestion: (brand: BrandDefinition) => string;
  description: string;
  choices: [
    { label: string; icon: string; isCorrect: boolean; qualityScore: number; consequences: Partial<StrategyAttributes> },
    { label: string; icon: string; isCorrect: boolean; qualityScore: number; consequences: Partial<StrategyAttributes> },
    { label: string; icon: string; isCorrect: boolean; qualityScore: number; consequences: Partial<StrategyAttributes> },
  ];
  explanation: string;
  approachDurationSec: number;
}

const STRATEGIC_SCENARIO_PACK: StrategicTemplate[] = [
  {
    id: 'pack-viral-rival',
    category: 'COMPETITOR DUEL',
    dimension: 'rival',
    wallType: 'competitor',
    difficulty: 2,
    buildQuestion: (b) => `A funded rival copies ${b.name}'s look in a viral ad stealing your feed.`,
    description: 'High-heat competitor confrontation.',
    choices: [
      {
        label: 'Attack unmet buyer pain',
        icon: '⚔',
        isCorrect: true,
        qualityScore: 85,
        consequences: { advantage: 11, differentiation: 9, relevance: 7 },
      },
      {
        label: 'Copy their ad format',
        icon: '🪞',
        isCorrect: false,
        qualityScore: 15,
        consequences: { differentiation: -12, advantage: -10, relevance: 3 },
      },
      {
        label: 'Post angry legal thread',
        icon: '🚨',
        isCorrect: false,
        qualityScore: 0,
        consequences: { trust: -11, effectiveness: -9, advantage: -5 },
      },
    ],
    explanation: 'Punching upward at an unmet buyer craving steals oxygen back without looking rattled.',
    approachDurationSec: 6.5,
  },
  {
    id: 'pack-trend-meme',
    category: 'CULTURAL PULSE',
    dimension: 'brief',
    wallType: 'trend',
    difficulty: 2,
    buildQuestion: (b) => `A bizarre sound meme peaks for 48h—does ${b.name} jump in?`,
    description: 'Fast-moving internet trend wall.',
    choices: [
      {
        label: 'Filter through your voice',
        icon: '🔥',
        isCorrect: true,
        qualityScore: 78,
        consequences: { relevance: 10, effectiveness: 8, consistency: 5 },
      },
      {
        label: 'Repost template verbatim',
        icon: '🤖',
        isCorrect: false,
        qualityScore: 20,
        consequences: { differentiation: -9, consistency: -8, relevance: 2 },
      },
      {
        label: 'Hold 3 legal meetings',
        icon: '⏳',
        isCorrect: false,
        qualityScore: 0,
        consequences: { relevance: -10, effectiveness: -8 },
      },
    ],
    explanation: 'Trends work only when filtered cleanly through your unmistakable brand POV.',
    approachDurationSec: 5.5,
  },
  {
    id: 'pack-crisis-trust',
    category: 'BRAND CRISIS',
    dimension: 'buyer',
    wallType: 'crisis',
    difficulty: 3,
    buildQuestion: (b) => `Top buyers call out a real product flaw on ${b.name}'s main thread.`,
    description: 'High-stakes trust & reputation wall.',
    choices: [
      {
        label: 'Own fix publicly fast',
        icon: '🛡',
        isCorrect: true,
        qualityScore: 90,
        consequences: { trust: 14, consistency: 8, advantage: 6 },
      },
      {
        label: 'Hide replies quietly',
        icon: '🗑',
        isCorrect: false,
        qualityScore: 0,
        consequences: { trust: -16, consistency: -10 },
      },
      {
        label: 'Drop sterile PR apology',
        icon: '🤖',
        isCorrect: false,
        qualityScore: 20,
        consequences: { trust: -8, differentiation: -7 },
      },
    ],
    explanation: 'Radical transparency turns early critics into lifelong brand defenders.',
    approachDurationSec: 6.2,
  },
  {
    id: 'pack-opportunity-superfan',
    category: 'CULT DROP',
    dimension: 'buyer',
    wallType: 'opportunity',
    difficulty: 2,
    buildQuestion: (b) => `100 obsessives wait in line for ${b.name}. How do you turn them into lore?`,
    description: 'Break through to recover +1 life & bonus points!',
    choices: [
      {
        label: 'Gift numbered founder edition',
        icon: '🌟',
        isCorrect: true,
        qualityScore: 85,
        consequences: { trust: 10, relevance: 9, differentiation: 8 },
      },
      {
        label: 'Pitch mass email newsletter',
        icon: '📩',
        isCorrect: false,
        qualityScore: 25,
        consequences: { relevance: -6, effectiveness: -5 },
      },
      {
        label: 'Hand out 5% coupons',
        icon: '🏷',
        isCorrect: false,
        qualityScore: 0,
        consequences: { differentiation: -10, advantage: -8 },
      },
    ],
    explanation: 'Treating early believers like insiders builds organic word-of-mouth no ad budget can buy.',
    approachDurationSec: 6.4,
  },
  {
    id: 'pack-neon-cac',
    category: 'HIGH-STAKES AD',
    dimension: 'ai_slop',
    wallType: 'neon',
    difficulty: 3,
    buildQuestion: () => 'Paid CPA spikes 40%. Media buyer suggests chasing broad clickbait.',
    description: 'Neon 1.5x multiplier strategic trade-off.',
    choices: [
      {
        label: 'Lead with polarizing truth',
        icon: '⚡',
        isCorrect: true,
        qualityScore: 88,
        consequences: { effectiveness: 11, differentiation: 9, advantage: 8 },
      },
      {
        label: 'Spam "50% OFF TODAY!"',
        icon: '🚨',
        isCorrect: false,
        qualityScore: 10,
        consequences: { trust: -10, consistency: -11, effectiveness: 2 },
      },
      {
        label: 'Auto-translate generic hooks',
        icon: '🤖',
        isCorrect: false,
        qualityScore: 0,
        consequences: { differentiation: -12, relevance: -8 },
      },
    ],
    explanation: 'Broad clickbait inflates cheap clicks while starving high-intent brand recall.',
    approachDurationSec: 6.0,
  },
];

function buildBossScenario(brand: BrandDefinition, rng: () => number): WallScenario {
  const choices = shuffleWithRng(
    [
      {
        id: `${brand.slug}-boss-ok`,
        label: `Unleash raw "${brand.brief.voice}"`,
        icon: '👑',
        isCorrect: true,
        qualityScore: 100,
        consequences: {
          differentiation: 12,
          consistency: 10,
          advantage: 12,
          effectiveness: 8,
        },
      },
      {
        id: `${brand.slug}-boss-trap`,
        label: 'Blend in for 2x reach',
        icon: '⚖',
        isCorrect: false,
        qualityScore: 20,
        consequences: {
          differentiation: -12,
          advantage: -10,
          relevance: 2,
        },
      },
      {
        id: `${brand.slug}-boss-fail`,
        label: `Copy ${brand.brief.enemy}`,
        icon: '💥',
        isCorrect: false,
        qualityScore: 0,
        consequences: {
          differentiation: -16,
          consistency: -14,
          trust: -10,
        },
      },
    ],
    rng
  ) as [WallChoice, WallChoice, WallChoice];

  const correctIndex = choices.findIndex((c) => c.isCorrect) as LaneIndex;

  return {
    id: `${brand.slug}-boss-finale`,
    category: 'FINAL SHOWDOWN',
    dimension: 'rival',
    wallType: 'boss',
    difficulty: 4,
    isBoss: true,
    question: `${brand.name} scales 10x—investors demand dropping your edge against ${brand.brief.enemy}.`,
    description: 'FINAL BOSS WALL · 2x POINTS ON BREAKTHROUGH',
    choices,
    correctIndex: correctIndex >= 0 ? correctIndex : 1,
    explanation: `Scale multiplies whoever you already are—protecting "${brand.brief.voice}" keeps ${brand.name} untouchable.`,
    approachDurationSec: 7.4,
  };
}

export function buildWallRunForBrand(
  brand: BrandDefinition,
  seedInput?: number
): { scenarios: WallScenario[]; seed: number } {
  const seed = seedInput ?? deriveSeedFromString(`${brand.slug}-${Date.now()}`);
  const rng = mulberry32(seed);

  // Convert brand's 4 bespoke gates (works identically for 6 Iconic Brands AND Slot #7 Custom Brands)
  const signatureWalls: WallScenario[] = [
    convertGateToWallScenario(brand.gates[0], 1, rng),
    convertGateToWallScenario(brand.gates[1], 1, rng),
    convertGateToWallScenario(brand.gates[2], 2, rng),
    convertGateToWallScenario(brand.gates[3], 3, rng),
  ];

  // Pick 4 complementary tactical pack walls covering Trend, Opportunity, Crisis & Neon
  const pickedTemplates = shuffleWithRng(STRATEGIC_SCENARIO_PACK, rng).slice(0, 4);
  const packWalls: WallScenario[] = pickedTemplates.map((tpl) => {
    const shuffled = shuffleWithRng(
      tpl.choices.map((c, idx) => ({
        id: `${tpl.id}-${idx}`,
        ...c,
      })),
      rng
    ) as [WallChoice, WallChoice, WallChoice];

    const correctIndex = shuffled.findIndex((c) => c.isCorrect) as LaneIndex;
    return {
      id: `${brand.slug}-${tpl.id}`,
      category: tpl.category,
      dimension: tpl.dimension,
      wallType: tpl.wallType,
      difficulty: tpl.difficulty,
      question: tpl.buildQuestion(brand),
      description: tpl.description,
      choices: shuffled,
      correctIndex: correctIndex >= 0 ? correctIndex : 1,
      explanation: tpl.explanation,
      approachDurationSec: tpl.approachDurationSec,
    };
  });

  // Curated 9-wall pacing (~45-60s): Early -> Mid -> Trend/Opportunity -> Late/Crisis -> Boss
  const ordered = [
    signatureWalls[0], // W1: Early concrete identity
    signatureWalls[1], // W2: Early brief
    packWalls[0], // W3: Mid tactical wall
    signatureWalls[2], // W4: Mid AI slop glass wall
    packWalls[1], // W5: Trend / Opportunity
    packWalls[2], // W6: Late high-stakes
    signatureWalls[3], // W7: Late rival duel
    packWalls[3], // W8: Pre-boss gauntlet
    buildBossScenario(brand, rng), // W9: Final Boss Wall
  ];

  return { scenarios: ordered, seed };
}

export function computeWallVerdict(
  snapshot: EngineSnapshot,
  brand: BrandDefinition,
  challengeSeed: number
): WallRunSummary {
  const { wallHistory, attributes, totalWalls, wallsCleared, correctCount, incorrectCount, score, highestCombo, lives, maxLives } =
    snapshot;

  const attrEntries = (Object.keys(attributes) as StrategyAttributeKey[]).map((key) => ({
    key,
    label:
      key === 'differentiation'
        ? 'Differentiation'
        : key === 'relevance'
          ? 'Audience Fit'
          : key === 'consistency'
            ? 'Consistency'
            : key === 'trust'
              ? 'Consumer Trust'
              : key === 'effectiveness'
                ? 'Effectiveness'
                : 'Competitive Edge',
    value: attributes[key],
  }));
  attrEntries.sort((a, b) => b.value - a.value);
  const strongestAttribute = attrEntries[0];
  const weakestAttribute = attrEntries[attrEntries.length - 1];

  const accuracy = totalWalls > 0 ? correctCount / totalWalls : 0;
  const survivedRun = lives > 0 && wallsCleared >= totalWalls;
  const firstMissed = wallHistory.find((r) => !r.isCorrect);

  let identity: VerdictIdentityTitle;
  let tierKey: 'ceo' | 'md' | 'probation' | 'intern';
  let badgeColor: string;
  let insight: string;
  let legacyScore4: number;

  if (survivedRun && incorrectCount === 0 && attributes.differentiation >= 80) {
    identity = 'THE BRAND ARCHITECT';
    tierKey = 'ceo';
    badgeColor = '#10B981';
    legacyScore4 = 4;
    insight = `Flawless ${wallsCleared}/${totalWalls} sweep—you defended ${brand.name}'s DNA without a single generic compromise.`;
  } else if (survivedRun && incorrectCount === 0) {
    identity = 'THE CATEGORY DOMINATOR';
    tierKey = 'ceo';
    badgeColor = '#10B981';
    legacyScore4 = 4;
    insight = `Unbroken ${highestCombo}x streak across all ${totalWalls} walls. Competitors cannot clone your conviction.`;
  } else if (survivedRun && accuracy >= 0.85) {
    identity = strongestAttribute.key === 'relevance' ? 'THE CULTURAL DISRUPTOR' : 'THE STRATEGY GENIUS';
    tierKey = 'md';
    badgeColor = '#FACC15';
    legacyScore4 = 3;
    insight = `${strongestAttribute.label} hit ${strongestAttribute.value}/100—tightening ${weakestAttribute.label} makes ${brand.name} unstoppable.`;
  } else if (survivedRun && accuracy >= 0.65) {
    identity = highestCombo >= 3 ? 'THE ATTENTION ENGINEER' : 'THE AI SLOP SURVIVOR';
    tierKey = 'md';
    badgeColor = '#F59E0B';
    legacyScore4 = 3;
    insight = `You fought past ${wallsCleared} brand walls, but ${weakestAttribute.label} (${weakestAttribute.value}/100) nearly cracked under pressure.`;
  } else if (wallsCleared >= 4) {
    identity = 'THE GENERIC MARKETING DEPT';
    tierKey = 'probation';
    badgeColor = '#FB923C';
    legacyScore4 = 2;
    insight = `${firstMissed?.scenario.category || 'Consistency'} cracked first—safe consensus picks eroded ${brand.name}'s edge.`;
  } else {
    identity = 'THE FIRED BRAND INTERN';
    tierKey = 'intern';
    badgeColor = '#E63946';
    legacyScore4 = wallsCleared >= 2 ? 1 : 0;
    insight = `${wallsCleared}/${totalWalls} walls smashed before the walls flattened you. Lock in a sharper Brand Brain before launching.`;
  }

  const shareHook = `SMASHED ${wallsCleared}/${totalWalls} BRAND WALLS · ${highestCombo}x STREAK`;

  return {
    brandSlug: brand.slug,
    brandName: brand.name,
    totalWalls,
    wallsCleared,
    correctCount,
    incorrectCount,
    score,
    legacyScore4,
    highestCombo,
    livesRemaining: lives,
    maxLives,
    attributes,
    strongestAttribute,
    weakestAttribute,
    identity,
    tierKey,
    badgeColor,
    insight,
    shareHook,
    waitlistPivot:
      legacyScore4 === 4
        ? `Rare 100% instinct. Encode ${brand.name}'s rules in Jammie so every freelancer & AI draft stays razor sharp.`
        : `Your ${weakestAttribute.label} dipped to ${weakestAttribute.value}/100. Jammie turns your brand strategy into unbreakable guardrails.`,
    waitlistCta:
      legacyScore4 >= 3
        ? `Save ${brand.name}'s Winning Brain in Jammie →`
        : `Fix Your ${weakestAttribute.label} Leak with Jammie →`,
    wallHistory,
    missedDimension: firstMissed?.scenario.dimension,
    challengeSeed,
  };
}
