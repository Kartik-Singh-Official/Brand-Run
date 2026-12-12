// Browser-only local personal best retention (gracefully no-ops when storage is unavailable)

import type { StrategyAttributes, VerdictIdentityTitle, WallRunSummary } from '@/engine/brandWallsTypes';

export interface LocalPersonalBest {
  bestScore: number;
  highestCombo: number;
  highestWallsCleared: number;
  lastIdentity?: VerdictIdentityTitle;
  lastScore?: number;
  bestAttributes?: StrategyAttributes;
  runsCount: number;
  updatedAt: number;
}

const STORAGE_PREFIX = 'rmb_walls_pb_';

export function readPersonalBest(brandSlug: string): LocalPersonalBest | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${brandSlug}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LocalPersonalBest;
    if (!parsed || typeof parsed.bestScore !== 'number') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function recordPersonalBest(summary: WallRunSummary): {
  previousBestScore: number;
  isNewBestScore: boolean;
  record: LocalPersonalBest;
} {
  const existing = readPersonalBest(summary.brandSlug);
  const previousBestScore = existing?.bestScore ?? 0;
  const isNewBestScore = summary.score > previousBestScore;

  const mergedAttrs: StrategyAttributes = existing?.bestAttributes
    ? {
        differentiation: Math.max(existing.bestAttributes.differentiation, summary.attributes.differentiation),
        relevance: Math.max(existing.bestAttributes.relevance, summary.attributes.relevance),
        consistency: Math.max(existing.bestAttributes.consistency, summary.attributes.consistency),
        trust: Math.max(existing.bestAttributes.trust, summary.attributes.trust),
        effectiveness: Math.max(existing.bestAttributes.effectiveness, summary.attributes.effectiveness),
        advantage: Math.max(existing.bestAttributes.advantage, summary.attributes.advantage),
      }
    : summary.attributes;

  const updated: LocalPersonalBest = {
    bestScore: Math.max(previousBestScore, summary.score),
    highestCombo: Math.max(existing?.highestCombo ?? 0, summary.highestCombo),
    highestWallsCleared: Math.max(existing?.highestWallsCleared ?? 0, summary.wallsCleared),
    lastIdentity: summary.identity,
    lastScore: summary.score,
    bestAttributes: mergedAttrs,
    runsCount: (existing?.runsCount ?? 0) + 1,
    updatedAt: Date.now(),
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(`${STORAGE_PREFIX}${summary.brandSlug}`, JSON.stringify(updated));
    } catch {
      // Ignore quota/privacy-mode storage errors
    }
  }

  return {
    previousBestScore,
    isNewBestScore,
    record: updated,
  };
}
