// Domain models & state machine types for BRAND RUN: BREAK THROUGH THE BRAND WALLS

import type { GateDimension, LaneIndex } from '@/data/iconicBrands';

export type WallType =
  | 'standard'
  | 'glass'
  | 'concrete'
  | 'neon'
  | 'crisis'
  | 'competitor'
  | 'trend'
  | 'opportunity'
  | 'boss';

export type StrategyAttributeKey =
  | 'differentiation'
  | 'relevance'
  | 'consistency'
  | 'trust'
  | 'effectiveness'
  | 'advantage';

export type StrategyAttributes = Record<StrategyAttributeKey, number>;

export const STRATEGY_ATTRIBUTE_LABELS: Record<StrategyAttributeKey, string> = {
  differentiation: 'Differentiation',
  relevance: 'Audience Fit',
  consistency: 'Consistency',
  trust: 'Consumer Trust',
  effectiveness: 'Effectiveness',
  advantage: 'Competitive Edge',
};

export interface WallChoice {
  id: string;
  label: string;
  icon: string;
  isCorrect: boolean;
  /** Strategic quality bonus (0 for fail, 25 for trap/mixed, 60-90 for sharp strategy) */
  qualityScore: number;
  consequences: Partial<StrategyAttributes>;
}

export interface WallScenario {
  id: string;
  category: string;
  dimension: GateDimension;
  wallType: WallType;
  difficulty: 1 | 2 | 3 | 4;
  isBoss?: boolean;
  question: string;
  description: string;
  choices: [WallChoice, WallChoice, WallChoice];
  correctIndex: LaneIndex;
  explanation: string;
  compatibleBrands?: string[];
  approachDurationSec: number;
}

export type GameState =
  | 'INITIALIZING'
  | 'READY'
  | 'COUNTDOWN'
  | 'RUNNING'
  | 'WALL_APPROACHING'
  | 'DECISION_LOCKED'
  | 'WALL_BREAKING'
  | 'WALL_COLLISION'
  | 'FEEDBACK'
  | 'NEXT_WALL'
  | 'FINAL_CHALLENGE'
  | 'GAME_OVER'
  | 'RESULT';

export type ComboMilestone = 'NONE' | 'COMBO' | 'ON FIRE' | 'BRAND DOMINATION' | 'UNSTOPPABLE';

export interface WallPlayRecord {
  wallIndex: number;
  scenario: WallScenario;
  chosenLane: LaneIndex;
  isCorrect: boolean;
  pointsEarned: number;
  comboAtResolution: number;
  livesRemaining: number;
}

export type VerdictIdentityTitle =
  | 'THE BRAND ARCHITECT'
  | 'THE CULTURAL DISRUPTOR'
  | 'THE CATEGORY DOMINATOR'
  | 'THE STRATEGY GENIUS'
  | 'THE ATTENTION ENGINEER'
  | 'THE AI SLOP SURVIVOR'
  | 'THE GENERIC MARKETING DEPT'
  | 'THE FIRED BRAND INTERN';

export interface WallRunSummary {
  brandSlug: string;
  brandName: string;
  totalWalls: number;
  wallsCleared: number;
  correctCount: number;
  incorrectCount: number;
  score: number;
  /** Normalized 0-4 score preserved strictly for existing /api/track + referral compatibility */
  legacyScore4: number;
  highestCombo: number;
  livesRemaining: number;
  maxLives: number;
  attributes: StrategyAttributes;
  strongestAttribute: { key: StrategyAttributeKey; label: string; value: number };
  weakestAttribute: { key: StrategyAttributeKey; label: string; value: number };
  identity: VerdictIdentityTitle;
  tierKey: 'ceo' | 'md' | 'probation' | 'intern';
  badgeColor: string;
  insight: string;
  shareHook: string;
  waitlistPivot: string;
  waitlistCta: string;
  wallHistory: WallPlayRecord[];
  missedDimension?: GateDimension;
  challengeSeed: number;
  ideologiesCollected?: string[];
  ideologiesMissed?: string[];
  capturedBy?: string | null;
  rarePersonalityWord?: string;
  rarePersonalityMeaning?: string;
  viralTagline?: string;
  gameDurationSec?: number;
}

export interface WallVisualStyle {
  badgeLabel: string;
  accentHex: string;
  borderHex: string;
  panelBgHex: string;
  shardColorHex: string;
  crackColorHex: string;
  scoreMultiplier: number;
}

export const WALL_STYLES: Record<WallType, WallVisualStyle> = {
  standard: {
    badgeLabel: 'STANDARD WALL',
    accentHex: '#CBD5E1',
    borderHex: '#475569',
    panelBgHex: '#181A22',
    shardColorHex: '#94A3B8',
    crackColorHex: '#E2E8F0',
    scoreMultiplier: 1.0,
  },
  glass: {
    badgeLabel: 'GLASS WALL',
    accentHex: '#38BDF8',
    borderHex: '#0284C7',
    panelBgHex: '#0C2133',
    shardColorHex: '#7DD3FC',
    crackColorHex: '#E0F2FE',
    scoreMultiplier: 1.15,
  },
  concrete: {
    badgeLabel: 'CONCRETE WALL',
    accentHex: '#9CA3AF',
    borderHex: '#6B7280',
    panelBgHex: '#23252C',
    shardColorHex: '#D1D5DB',
    crackColorHex: '#F3F4F6',
    scoreMultiplier: 1.2,
  },
  neon: {
    badgeLabel: 'NEON WALL · 1.5x',
    accentHex: '#A855F7',
    borderHex: '#9333EA',
    panelBgHex: '#1E1035',
    shardColorHex: '#D8B4FE',
    crackColorHex: '#F3E8FF',
    scoreMultiplier: 1.5,
  },
  crisis: {
    badgeLabel: 'CRISIS WALL',
    accentHex: '#E63946',
    borderHex: '#DC2626',
    panelBgHex: '#2A1015',
    shardColorHex: '#FCA5A5',
    crackColorHex: '#FEE2E2',
    scoreMultiplier: 1.35,
  },
  competitor: {
    badgeLabel: 'COMPETITOR WALL',
    accentHex: '#F97316',
    borderHex: '#EA580C',
    panelBgHex: '#29150B',
    shardColorHex: '#FDBA74',
    crackColorHex: '#FFEDD5',
    scoreMultiplier: 1.25,
  },
  trend: {
    badgeLabel: 'TREND WALL · FAST',
    accentHex: '#EC4899',
    borderHex: '#DB2777',
    panelBgHex: '#2C1022',
    shardColorHex: '#F9A8D4',
    crackColorHex: '#FCE7F3',
    scoreMultiplier: 1.25,
  },
  opportunity: {
    badgeLabel: 'OPPORTUNITY · +♥/PTS',
    accentHex: '#10B981',
    borderHex: '#059669',
    panelBgHex: '#0D261F',
    shardColorHex: '#6EE7B7',
    crackColorHex: '#D1FAE5',
    scoreMultiplier: 1.4,
  },
  boss: {
    badgeLabel: 'FINAL BOSS WALL · 2x',
    accentHex: '#D4AF37',
    borderHex: '#FACC15',
    panelBgHex: '#1A1508',
    shardColorHex: '#FDE047',
    crackColorHex: '#FEF9C3',
    scoreMultiplier: 2.0,
  },
};
