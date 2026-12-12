import type { BrandDefinition } from '@/data/iconicBrands';
import type { WallRunSummary } from '@/engine/brandWallsTypes';

export interface FounderDiagnosis {
  brainMatchPct: number;
  percentileBadge: string;
  personaTitle: string;
  personaLine: string;
  shareCaption: string;
}

export interface DuelVerdict {
  outcome: 'won' | 'tied' | 'lost';
  headline: string;
  subline: string;
  shortBadge: string;
}

const ICONIC_PERFECT_LINES: Record<string, string> = {
  nothing: 'Pure cult hardware instinct — you protected the transparent edge and starved discount clones.',
  cred: 'Zero fintech cringe. You chose deadpan absurdity over loud cashback spam like Kunal Shah himself.',
  rapido: 'Street-smart clarity all the way — 3-minute speed truth crushed hollow mobility buzzwords.',
  zomato: '2AM internet brain unlocked. You picked cheeky human banter over corporate push alerts.',
  minimalist: 'Ingredient honesty wins. You rejected fake glow claims and trusted transparent science.',
  netflix: 'Chronically online timing — local cultural stunts and instant memes beat stiff TV promos.',
};

export function getFounderDiagnosis(
  brand: BrandDefinition,
  summary: WallRunSummary,
  challengeUrl?: string
): FounderDiagnosis {
  const s4 = summary.legacyScore4;
  const missedLabel =
    summary.wallHistory.find((w) => !w.isCorrect)?.scenario.description ||
    summary.weakestAttribute.label;

  let brainMatchPct = 18;
  let percentileBadge = 'REPLACED BY CHATGPT';
  let personaTitle = 'APPROVED "ELEVATE SYNERGY"';
  let personaLine = `The AI Slop cloud caught ${brand.name} fast. Safe clichés slipped past ${missedLabel}.`;

  if (s4 >= 4) {
    brainMatchPct = 96;
    percentileBadge = 'TOP 8% FOUNDERS';
    personaTitle = `THINK LIKE ${brand.name.toUpperCase()}'S FOUNDER`;
    personaLine =
      ICONIC_PERFECT_LINES[brand.slug] ||
      `Zero AI slop survived. You guarded ${brand.name}'s signature voice under a 25-second clock.`;
  } else if (s4 === 3) {
    brainMatchPct = 79;
    percentileBadge = 'TOP 24% OPERATORS';
    personaTitle = 'ONE LEAK FROM THE CORNER OFFICE';
    personaLine = `Sharp founder instincts across 3 gates — only ${missedLabel} tripped you when the clock tightened.`;
  } else if (s4 === 2) {
    brainMatchPct = 54;
    percentileBadge = 'AGENCY RISK';
    personaTitle = 'HALF FOUNDER, HALF CORPORATE DECK';
    personaLine = `Half your calls stayed sharp; the other half sounded like an agency PDF. Rivals spot hesitation fast.`;
  } else if (s4 === 1) {
    brainMatchPct = 31;
    percentileBadge = 'SLOP MAGNET';
    personaTitle = 'OUTSOURCED TO GENERIC PROMPTS';
    personaLine = `Only 1 gate held. Panic discounts and bland corporate phrases drowned out ${brand.name}'s personality.`;
  }

  if (summary.rarePersonalityWord) {
    percentileBadge = summary.rarePersonalityWord;
    if (summary.rarePersonalityMeaning) {
      personaTitle = `${summary.rarePersonalityWord} — ${summary.rarePersonalityMeaning}`;
    }
  }
  if (summary.viralTagline) {
    personaLine = summary.viralTagline;
  }

  const tagHandle = brand.handle.startsWith('@') ? brand.handle : `@${brand.handle}`;
  const urlPart = challengeUrl ? `\n\nThink your team survives 25s? Beat my run: ${challengeUrl}` : '';
  const lexiconLine = summary.rarePersonalityWord
    ? `Personality: ${summary.rarePersonalityWord}${summary.rarePersonalityMeaning ? ` (${summary.rarePersonalityMeaning})` : ''}\n`
    : '';
  const shareCaption = `Just ran ${brand.name} in 25s: ${s4}/4 (${brainMatchPct}% Brain Match · ${summary.identity}).\n"${personaLine}"\n${lexiconLine}${urlPart}\n\nBuilt on @jammie.ai ${tagHandle}`;

  return {
    brainMatchPct,
    percentileBadge,
    personaTitle,
    personaLine,
    shareCaption,
  };
}

export function getDuelVerdict(
  referralChallenge: { by: string; score: number } | null | undefined,
  summary: WallRunSummary,
  brandName: string
): DuelVerdict | null {
  if (!referralChallenge) return null;
  const challenger = referralChallenge.by.trim().toUpperCase() || 'CHALLENGER';
  const myScore = summary.legacyScore4;
  const theirScore = referralChallenge.score;

  if (myScore > theirScore) {
    return {
      outcome: 'won',
      headline: `CROWN STOLEN! YOU BEAT ${challenger} (${myScore}/4 VS ${theirScore}/4)`,
      subline: `Outran AI Slop sharper than ${challenger} on ${brandName}. Post this card and make them rematch.`,
      shortBadge: `BEAT ${challenger} (${myScore}/4 VS ${theirScore}/4)`,
    };
  }

  if (myScore === theirScore) {
    return {
      outcome: 'tied',
      headline: `DEADLOCKED WITH ${challenger} (${myScore}/4 EACH)`,
      subline: `Neck-and-neck brand brain on ${brandName}. Run it back or post the standoff.`,
      shortBadge: `TIED ${challenger} (${myScore}/4)`,
    };
  }

  return {
    outcome: 'lost',
    headline: `${challenger} LEADS (${theirScore}/4 VS YOUR ${myScore}/4)`,
    subline: `${challenger} held onto ${brandName} better this round. Hit rematch or launch your own brand.`,
    shortBadge: `VS ${challenger}: ${myScore}/4 TO ${theirScore}/4`,
  };
}

/**
 * Generates an actionable copy-paste AI / agency Brand Guardrail Playbook from the run
 * so founders & marketers walk away with real reusable work value after 25 seconds.
 */
export function buildBrandGuardrailPrompt(
  brand: BrandDefinition,
  summary: WallRunSummary
): string {
  const rules = summary.wallHistory.slice(0, 4).map((item, idx) => {
    const right = item.scenario.choices[item.scenario.correctIndex]?.label || '';
    const wrong = item.scenario.choices.find((c) => !c.isCorrect)?.label || '';
    return `${idx + 1}. [${item.scenario.category}] DO: "${right}" | AVOID: "${wrong}" (${item.scenario.explanation})`;
  });

  return [
    `BRAND GUARDRAILS — ${brand.name.toUpperCase()} (${brand.handle})`,
    `Audience: ${brand.brief.forWho}`,
    `Voice: ${brand.brief.voice} (NEVER sound like: ${brand.brief.enemy})`,
    '',
    'Creative & AI Rules:',
    ...rules,
    '',
    'Check every Reel script, ad headline, and ChatGPT draft against these 4 rules before publishing.',
  ].join('\n');
}
