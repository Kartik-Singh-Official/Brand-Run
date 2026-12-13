// Adapter mapping the preserved 4-gate Bullet-Time gameplay results into
// the locked Page 3 VerdictPlaybook & WaitlistBridge contract without modifying Page 3.

import { getExecutiveVerdict, type BrandDefinition } from '@/data/iconicBrands';
import type { GatePlayResult } from '@/lib/canvasExporter';
import type {
  StrategyAttributeKey,
  StrategyAttributes,
  VerdictIdentityTitle,
  WallPlayRecord,
  WallRunSummary,
} from '@/engine/brandWallsTypes';

const ATTR_LABEL: Record<StrategyAttributeKey, string> = {
  differentiation: 'Differentiation',
  relevance: 'Audience Fit',
  consistency: 'Consistency',
  trust: 'Consumer Trust',
  effectiveness: 'Effectiveness',
  advantage: 'Competitive Edge',
};

export function buildSummaryFrom4Gates(
  results: GatePlayResult[],
  brand: BrandDefinition
): WallRunSummary {
  const correctCount = results.filter((r) => r.isCorrect).length;
  const incorrectCount = results.length - correctCount;
  const firstMissed = results.find((r) => !r.isCorrect);
  const verdict = getExecutiveVerdict(
    correctCount,
    brand.name,
    firstMissed?.gate.dimensionLabel
  );

  // Track peak streak across the 4 gates
  let cur = 0;
  let highestCombo = 0;
  for (const r of results) {
    if (r.isCorrect) {
      cur += 1;
      if (cur > highestCombo) highestCombo = cur;
    } else {
      cur = 0;
    }
  }

  const attrs: StrategyAttributes = {
    differentiation: 56,
    relevance: 56,
    consistency: 56,
    trust: 56,
    effectiveness: 56,
    advantage: 56,
  };

  const wallHistory: WallPlayRecord[] = results.map((item, idx) => {
    const dim = item.gate.dimension;
    const delta = item.isCorrect ? 18 : -10;
    if (dim === 'buyer') {
      attrs.differentiation += delta;
      attrs.relevance += delta;
    } else if (dim === 'brief') {
      attrs.effectiveness += delta;
      attrs.consistency += delta;
    } else if (dim === 'ai_slop') {
      attrs.differentiation += delta;
      attrs.trust += delta;
    } else {
      attrs.advantage += delta;
      attrs.effectiveness += delta;
    }

    const correctLane = Math.max(
      0,
      item.gate.options.findIndex((o) => o.kind === 'correct')
    ) as 0 | 1 | 2;

    return {
      wallIndex: idx,
      scenario: {
        id: item.gate.id,
        category: item.gate.dimensionLabel.toUpperCase(),
        dimension: dim,
        wallType:
          dim === 'buyer'
            ? 'concrete'
            : dim === 'brief'
              ? 'standard'
              : dim === 'ai_slop'
                ? 'glass'
                : 'boss',
        difficulty: (idx + 1) as 1 | 2 | 3 | 4,
        isBoss: idx === results.length - 1,
        question: item.gate.crisis,
        description: item.gate.dimensionLabel,
        choices: item.gate.options.map((opt) => ({
          id: opt.id,
          label: opt.label,
          icon: opt.kind === 'correct' ? '✓' : '⚡',
          isCorrect: opt.kind === 'correct',
          qualityScore: opt.kind === 'correct' ? 75 : opt.kind === 'trap' ? 25 : 0,
          consequences: {},
        })) as WallPlayRecord['scenario']['choices'],
        correctIndex: correctLane,
        explanation: item.gate.founderTip,
        approachDurationSec: 6.0,
      },
      chosenLane: (item.pickedIndex as 0 | 1 | 2) ?? 1,
      isCorrect: item.isCorrect,
      pointsEarned: item.isCorrect ? 250 : 0,
      comboAtResolution: highestCombo,
      livesRemaining: Math.max(0, 3 - incorrectCount),
    };
  });

  (Object.keys(attrs) as StrategyAttributeKey[]).forEach((k) => {
    attrs[k] = Math.max(20, Math.min(100, attrs[k]));
  });

  const sorted = (Object.keys(attrs) as StrategyAttributeKey[])
    .map((key) => ({ key, label: ATTR_LABEL[key], value: attrs[key] }))
    .sort((a, b) => b.value - a.value);

  const identityMap: Record<number, VerdictIdentityTitle> = {
    4: 'THE BRAND ARCHITECT',
    3: 'THE STRATEGY GENIUS',
    2: 'THE AI SLOP SURVIVOR',
    1: 'THE GENERIC MARKETING DEPT',
    0: 'THE FIRED BRAND INTERN',
  };

  const customPivot =
    brand.isCustom && brand.customAudit
      ? `${brand.customAudit.jammieAdConcept} Missing gaps: ${brand.customAudit.missingGaps[0] || 'interactive buyer hook'}.`
      : verdict.waitlistPivot;
  const customCta = brand.isCustom
    ? `Build ${brand.name}'s Playable Game Ad on Jammie →`
    : verdict.waitlistCta;

  return {
    brandSlug: brand.slug,
    brandName: brand.name,
    totalWalls: results.length || 4,
    wallsCleared: correctCount,
    correctCount,
    incorrectCount,
    score: correctCount * 250 + highestCombo * 50,
    legacyScore4: verdict.score,
    highestCombo,
    livesRemaining: Math.max(0, 3 - incorrectCount),
    maxLives: 3,
    attributes: attrs,
    strongestAttribute: sorted[0],
    weakestAttribute: sorted[sorted.length - 1],
    identity: identityMap[verdict.score] ?? 'THE AI SLOP SURVIVOR',
    tierKey: verdict.tierKey,
    badgeColor: verdict.badgeColor,
    insight: verdict.shareHook,
    shareHook: `${verdict.score}/4 GATES · ${verdict.title}`,
    waitlistPivot: customPivot,
    waitlistCta: customCta,
    wallHistory,
    missedDimension: firstMissed?.gate.dimension,
    challengeSeed: 1,
  };
}
