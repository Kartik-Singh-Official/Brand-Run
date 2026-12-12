// Zomato — Don't Spill the Biryani (Monsoon Night Delivery) Data & Verdict Mapper

import type { BrandDefinition } from '@/data/iconicBrands';
import type { StrategyAttributes, WallRunSummary } from '@/engine/brandWallsTypes';
import type { BiryaniRunResult } from '@/lib/games/biryaniRunEngine';
import type { SpriteEmotion } from '@/lib/caricatureSvg';

export interface ZomatoBanterItem {
  emotion: SpriteEmotion;
  tag: string;
  line: string;
}

export const ZOMATO_SHIFT_BANTER: Record<'start' | 'playing' | 'win' | 'toppled' | 'crashed', ZomatoBanterItem> = {
  start: {
    emotion: 'sprint',
    tag: 'ZOMATO · NIGHT SHIFT BRIEF',
    line: '2 AM monsoon rains, crosswinds & 5 stacked dishes. Deliver hot without whipping the handi past 32°!',
  },
  playing: {
    emotion: 'sprint',
    tag: 'LIVE ORDER #402 · DUM BIRYANI',
    line: 'Hold anywhere (or Space) to brake briefly before tight autos & potholes!',
  },
  win: {
    emotion: 'hyped',
    tag: 'CUSTOMER TIP UNLOCKED ★',
    line: 'Piping hot at the marigold gate! Even the street cows gave way.',
  },
  toppled: {
    emotion: 'panicked',
    tag: 'TOPPLE ALERT · >32° WHIP',
    line: 'Sudden swerves whipped the gulab jamun tub off the stack! Lean early, glide smooth.',
  },
  crashed: {
    emotion: 'panicked',
    tag: 'ROUTE OBSTACLE IMPACT',
    line: 'Auto or barricade caught the bumper! Use that 1.5s brake reserve before double-lane traps.',
  },
};

export function buildZomatoVerdictSummary(
  brand: BrandDefinition,
  result: BiryaniRunResult
): WallRunSummary {
  const won = result.reason === 'finished';
  const spotless = won && result.foodPercent >= 88;
  const legacyScore4: 4 | 3 | 2 | 1 | 0 = spotless
    ? 4
    : won
      ? 3
      : result.progress >= 60
        ? 2
        : result.progress >= 25
          ? 1
          : 0;

  const foodClamped = Math.max(0, Math.min(100, result.foodPercent));
  const attrs: StrategyAttributes = {
    differentiation: Math.min(98, 52 + Math.round(result.progress * 0.42)),
    relevance: Math.min(98, 55 + Math.min(28, result.nearMissCount * 7) + (won ? 15 : 0)),
    consistency: Math.min(98, 45 + Math.round(foodClamped * 0.52)),
    trust: won ? Math.max(82, foodClamped) : Math.max(38, Math.round(result.progress * 0.72)),
    effectiveness: Math.min(98, 42 + Math.round(result.progress * 0.56)),
    advantage: Math.min(98, 48 + Math.min(24, result.nearMissCount * 6) + (spotless ? 24 : won ? 12 : 0)),
  };

  const identity =
    legacyScore4 === 4
      ? 'THE CATEGORY DOMINATOR'
      : legacyScore4 === 3
        ? 'THE CULTURAL DISRUPTOR'
        : legacyScore4 === 2
          ? 'THE ATTENTION ENGINEER'
          : 'THE AI SLOP SURVIVOR';

  const tierKey: WallRunSummary['tierKey'] =
    legacyScore4 === 4
      ? 'ceo'
      : legacyScore4 === 3
        ? 'md'
        : legacyScore4 >= 2
          ? 'probation'
          : 'intern';

  const rarePersonalityWord = spotless
    ? 'EQUILIBRIUM'
    : won
      ? 'INTREPID'
      : result.reason === 'toppled'
        ? 'WHIPLASH'
        : 'RESILIENT';

  const rarePersonalityMeaning = spotless
    ? 'Grace under monsoon crosswinds — every course landed hot and upright.'
    : won
      ? 'Fearless night-shift hustle through honking autos, puddles, and cows.'
      : result.reason === 'toppled'
        ? 'Sharp reflexes slowed only by sudden >32° stack pendulum swings.'
        : 'High-speed grit across drenched lanes — one brake pulse away from the gate.';

  const viralTagline = spotless
    ? `${result.foodPercent}% biryani intact through 48s of crosswinds, autos, and monsoon lightning.`
    : won
      ? `Delivered hot in ${result.timeSec.toFixed(1)}s with ${result.foodPercent}% food intact & ${result.nearMissCount} close dodges.`
      : result.reason === 'toppled'
        ? `Whipped the biryani stack at ${result.progress}% route completion. Tilt early, win dirty.`
        : `Hit a monsoon hazard at ${result.progress}% route completion — rematch waiting.`;

  const totalScore =
    result.progress * 4 +
    result.foodPercent * 5 +
    result.nearMissCount * 90 +
    (won ? 400 : 0);

  return {
    brandSlug: brand.slug,
    brandName: brand.name,
    totalWalls: 4,
    wallsCleared: legacyScore4,
    correctCount: legacyScore4,
    incorrectCount: Math.max(0, 4 - legacyScore4),
    score: totalScore,
    legacyScore4,
    highestCombo: Math.max(1, result.nearMissCount),
    livesRemaining: won ? 3 : 0,
    maxLives: 3,
    attributes: attrs,
    strongestAttribute: won
      ? { key: 'trust', label: 'Consumer Trust', value: attrs.trust }
      : { key: 'effectiveness', label: 'Effectiveness', value: attrs.effectiveness },
    weakestAttribute:
      result.potholesHit > 0
        ? { key: 'consistency', label: 'Consistency', value: attrs.consistency }
        : { key: 'differentiation', label: 'Differentiation', value: attrs.differentiation },
    identity,
    tierKey,
    badgeColor: won ? '#FFB547' : '#E23744',
    insight:
      'Zomato wins midnight India by turning ordinary delivery urgency into hyper-relatable, culturally tuned moments.',
    shareHook: `Can you balance a 5-tier biryani tower through 48s of Zomato monsoon madness?`,
    waitlistPivot:
      'Want bespoke playable brand stunts like Zomato Monsoon Delivery? Build with Jammie.',
    waitlistCta: 'Launch Your Own Playable Brand Campaign on Jammie',
    wallHistory: [],
    challengeSeed: Date.now(),
    rarePersonalityWord,
    rarePersonalityMeaning,
    viralTagline,
    gameDurationSec: Math.round(result.timeSec),
  };
}
