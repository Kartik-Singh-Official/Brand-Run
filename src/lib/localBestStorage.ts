// Browser-only local personal best, 6/6 jar mastery & daily return streak retention
// Gracefully no-ops when storage is unavailable and remains SSR hydration-safe.

import { ICONIC_BRANDS, type BrandDefinition } from '@/data/iconicBrands';
import type { StrategyAttributes, VerdictIdentityTitle, WallRunSummary } from '@/engine/brandWallsTypes';

export interface LocalPersonalBest {
  bestScore: number;
  bestScore4: number;
  highestCombo: number;
  highestWallsCleared: number;
  lastIdentity?: VerdictIdentityTitle;
  lastScore?: number;
  bestAttributes?: StrategyAttributes;
  runsCount: number;
  updatedAt: number;
}

export interface DailyStreakRecord {
  streakDays: number;
  lastPlayedDate: string; // YYYY-MM-DD local
  dailyCompletedDate?: string; // YYYY-MM-DD if today's featured jar finished
}

export interface RetentionSnapshot {
  streakDays: number;
  todaySlug: string;
  todayCompleted: boolean;
  masteredSlugs: string[];
  scoresBySlug: Record<string, number>;
  totalRuns: number;
}

const STORAGE_PREFIX = 'rmb_walls_pb_';
const STORAGE_DAILY_KEY = 'rmb_daily_streak_v1';

export function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDailyChallengeSlug(date = new Date()): string {
  const key = getLocalDateKey(date);
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return ICONIC_BRANDS[hash % ICONIC_BRANDS.length]?.slug || 'zomato';
}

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

export function readDailyStreak(): DailyStreakRecord {
  if (typeof window === 'undefined') {
    return { streakDays: 0, lastPlayedDate: '' };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_DAILY_KEY);
    if (!raw) return { streakDays: 0, lastPlayedDate: '' };
    const parsed = JSON.parse(raw) as DailyStreakRecord;
    const today = getLocalDateKey();
    const yesterday = getLocalDateKey(new Date(Date.now() - 86400000));
    const isActive = parsed.lastPlayedDate === today || parsed.lastPlayedDate === yesterday;
    return {
      streakDays: isActive ? Math.max(1, parsed.streakDays || 1) : 0,
      lastPlayedDate: parsed.lastPlayedDate || '',
      dailyCompletedDate: parsed.dailyCompletedDate,
    };
  } catch {
    return { streakDays: 0, lastPlayedDate: '' };
  }
}

export function readRetentionSnapshot(): RetentionSnapshot {
  const daily = readDailyStreak();
  const today = getLocalDateKey();
  const todaySlug = getDailyChallengeSlug();
  const scoresBySlug: Record<string, number> = {};
  const masteredSlugs: string[] = [];
  let totalRuns = 0;

  for (const b of ICONIC_BRANDS) {
    const pb = readPersonalBest(b.slug);
    if (pb) {
      totalRuns += pb.runsCount || 0;
      const s4 = typeof pb.bestScore4 === 'number' ? pb.bestScore4 : Math.min(4, pb.highestWallsCleared || 0);
      scoresBySlug[b.slug] = s4;
      if (s4 >= 4) {
        masteredSlugs.push(b.slug);
      }
    }
  }

  return {
    streakDays: daily.streakDays,
    todaySlug,
    todayCompleted: daily.dailyCompletedDate === today,
    masteredSlugs,
    scoresBySlug,
    totalRuns,
  };
}

export function getNextRecommendedBrand(currentSlug: string): BrandDefinition {
  const snap = readRetentionSnapshot();
  // Priority 1: Today's Daily Challenge jar if not yet finished and different from current
  if (!snap.todayCompleted && snap.todaySlug !== currentSlug) {
    const dailyBrand = ICONIC_BRANDS.find((b) => b.slug === snap.todaySlug);
    if (dailyBrand) return dailyBrand;
  }
  // Priority 2: Next unmastered jar (< 4/4)
  const unmastered = ICONIC_BRANDS.find(
    (b) => b.slug !== currentSlug && (snap.scoresBySlug[b.slug] ?? 0) < 4
  );
  if (unmastered) return unmastered;
  // Fallback: Next brand in rotation
  const idx = ICONIC_BRANDS.findIndex((b) => b.slug === currentSlug);
  return ICONIC_BRANDS[(idx + 1 + ICONIC_BRANDS.length) % ICONIC_BRANDS.length];
}

export function recordPersonalBest(summary: WallRunSummary): {
  previousBestScore: number;
  isNewBestScore: boolean;
  record: LocalPersonalBest;
  streakDays: number;
  completedDailyChallenge: boolean;
} {
  const existing = readPersonalBest(summary.brandSlug);
  const previousBestScore = existing?.bestScore ?? 0;
  const isNewBestScore = summary.score > previousBestScore;
  const prevBest4 = existing?.bestScore4 ?? 0;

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
    bestScore4: Math.max(prevBest4, summary.legacyScore4),
    highestCombo: Math.max(existing?.highestCombo ?? 0, summary.highestCombo),
    highestWallsCleared: Math.max(existing?.highestWallsCleared ?? 0, summary.wallsCleared),
    lastIdentity: summary.identity,
    lastScore: summary.score,
    bestAttributes: mergedAttrs,
    runsCount: (existing?.runsCount ?? 0) + 1,
    updatedAt: Date.now(),
  };

  let streakDays = 1;
  let completedDailyChallenge = false;

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(`${STORAGE_PREFIX}${summary.brandSlug}`, JSON.stringify(updated));

      const today = getLocalDateKey();
      const yesterday = getLocalDateKey(new Date(Date.now() - 86400000));
      const daily = readDailyStreak();
      if (daily.lastPlayedDate === today) {
        streakDays = Math.max(1, daily.streakDays);
      } else if (daily.lastPlayedDate === yesterday) {
        streakDays = Math.max(1, daily.streakDays) + 1;
      } else {
        streakDays = 1;
      }

      const todaySlug = getDailyChallengeSlug();
      const hitDailyToday = summary.brandSlug === todaySlug;
      const dailyCompletedDate = hitDailyToday ? today : daily.dailyCompletedDate;
      completedDailyChallenge = hitDailyToday && daily.dailyCompletedDate !== today;

      const nextDaily: DailyStreakRecord = {
        streakDays,
        lastPlayedDate: today,
        dailyCompletedDate,
      };
      window.localStorage.setItem(STORAGE_DAILY_KEY, JSON.stringify(nextDaily));
    } catch {
      // Ignore quota/privacy-mode storage errors
    }
  }

  return {
    previousBestScore,
    isNewBestScore,
    record: updated,
    streakDays,
    completedDailyChallenge,
  };
}
