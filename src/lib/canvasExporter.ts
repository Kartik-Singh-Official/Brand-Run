import type { BrandDefinition, ExecutiveVerdict, PreparedGate } from '@/data/iconicBrands';
import type { WallRunSummary } from '@/engine/brandWallsTypes';
import { getDuelVerdict, getFounderDiagnosis } from './founderDiagnosis';
import { buildSynchronizedProfileCardData } from '@/data/brandProfileCardsData';
import { exportTradingProfileCardPng } from './tradingCardExporter';

export interface GatePlayResult {
  gate: PreparedGate;
  pickedIndex: number;
  isCorrect: boolean;
}

export interface ExportCardResult {
  dataUrl: string;
  filename: string;
}

export type SocialCardFormat = 'ig-story' | 'ig-feed' | 'linkedin';

export async function exportWallShareCardPng(params: {
  format: SocialCardFormat;
  brand: BrandDefinition;
  summary: WallRunSummary;
  playerName?: string;
  referralChallenge?: { by: string; score: number } | null;
  challengeUrl?: string;
}): Promise<ExportCardResult> {
  const { format, brand, summary, playerName, referralChallenge, challengeUrl } = params;
  const diagnosis = getFounderDiagnosis(brand, summary, challengeUrl);
  const duel = getDuelVerdict(referralChallenge, summary, brand.name);
  const cardData = buildSynchronizedProfileCardData({
    brand,
    summary,
    diagnosis,
    duel,
    playerName,
    challengeUrl,
  });

  return exportTradingProfileCardPng({
    format,
    cardData,
    challengeUrl,
  });
}

// Legacy wrapper preserved strictly for any callers importing exportShareCardPng directly
export async function exportShareCardPng(params: {
  format: 'ig' | 'linkedin';
  brand: BrandDefinition;
  verdict: ExecutiveVerdict;
  results: GatePlayResult[];
}): Promise<ExportCardResult> {
  const { format, brand, verdict } = params;
  const fallbackSummary: WallRunSummary = {
    brandSlug: brand.slug,
    brandName: brand.name,
    totalWalls: 4,
    wallsCleared: verdict.score,
    correctCount: verdict.score,
    incorrectCount: 4 - verdict.score,
    score: verdict.score * 250,
    legacyScore4: verdict.score,
    highestCombo: verdict.score,
    livesRemaining: Math.max(0, 3 - (4 - verdict.score)),
    maxLives: 3,
    attributes: {
      differentiation: 60 + verdict.score * 8,
      relevance: 58 + verdict.score * 7,
      consistency: 62 + verdict.score * 7,
      trust: 60 + verdict.score * 6,
      effectiveness: 56 + verdict.score * 8,
      advantage: 60 + verdict.score * 8,
    },
    strongestAttribute: { key: 'differentiation', label: 'Differentiation', value: 60 + verdict.score * 8 },
    weakestAttribute: { key: 'trust', label: 'Consumer Trust', value: 60 + verdict.score * 6 },
    identity: 'THE BRAND ARCHITECT',
    tierKey: verdict.tierKey,
    badgeColor: verdict.badgeColor,
    insight: verdict.shareHook,
    shareHook: verdict.shareHook,
    waitlistPivot: verdict.waitlistPivot,
    waitlistCta: verdict.waitlistCta,
    wallHistory: [],
    challengeSeed: 1,
  };
  return exportWallShareCardPng({
    format: format === 'ig' ? 'ig-story' : 'linkedin',
    brand,
    summary: fallbackSummary,
  });
}
