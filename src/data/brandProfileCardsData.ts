import type { BrandDefinition, GateDimension } from '@/data/iconicBrands';
import type { WallRunSummary } from '@/engine/brandWallsTypes';
import type { DuelVerdict, FounderDiagnosis } from '@/lib/founderDiagnosis';
import type { MinimalistIndexResult } from '@/lib/games/minimalistScoring';
import { getFounderDiagnosis } from '@/lib/founderDiagnosis';
import type { SpriteEmotion } from '@/lib/caricatureSvg';

function deriveGatePillStates(summary: WallRunSummary): Array<{
  dimension: GateDimension;
  shortLabel: string;
  passed: boolean | null;
}> {
  const dims: Array<{ dimension: GateDimension; shortLabel: string }> = [
    { dimension: 'buyer', shortLabel: 'Buyer' },
    { dimension: 'brief', shortLabel: 'Brief' },
    { dimension: 'ai_slop', shortLabel: 'Slop' },
    { dimension: 'rival', shortLabel: 'Rival' },
  ];
  return dims.map(({ dimension, shortLabel }) => {
    const rec = summary.wallHistory.find((w) => w.scenario.dimension === dimension);
    return { dimension, shortLabel, passed: rec ? rec.isCorrect : summary.legacyScore4 >= 4 ? true : null };
  });
}

export type TradingCardPattern =
  | 'stripes'
  | 'diagonal-foil'
  | 'perforated-steel'
  | 'molecular-mist'
  | 'cinema-strips'
  | 'checker-street'
  | 'studio-grid';

export interface BrandProfileCardTheme {
  editionLabel: string;
  gameTag: string;
  pattern: TradingCardPattern;
  shellBgFrom: string;
  shellBgTo: string;
  shellPatternColor: string;
  shellBorderHex: string;
  viewportBgHex: string;
  viewportBorderHex: string;
  ribbonHex: string;
  roleBannerBgHex: string;
  roleBannerTextHex: string;
  statBoxBgHex: string;
  statBoxTextHex: string;
  statHighlightBgHex: string;
  statHighlightTextHex: string;
  quoteBgHex: string;
  quoteBorderHex: string;
  quoteTextHex: string;
  quoteAccentHex: string;
  footerBgHex: string;
  footerTextHex: string;
  dotMatrixHeadline?: boolean;
  isLightShell?: boolean;
}

export interface ProfileCardMetric {
  label: string;
  value: string;
}

export interface ProfileCardPill {
  label: string;
  passed: boolean | null;
}

export interface SynchronizedProfileCardData {
  brandSlug: string;
  brandName: string;
  brandHandle: string;
  mascotSlug: BrandDefinition['mascotSlug'];
  accentColor: string;
  spriteEmotion: SpriteEmotion;
  editionBadge: string;
  gameTitleBadge: string;
  roleHeadline: string;
  roleSubline: string;
  playerBannerName: string;
  metrics: [ProfileCardMetric, ProfileCardMetric, ProfileCardMetric];
  quoteText: string;
  quoteSubline: string;
  pills: [ProfileCardPill, ProfileCardPill, ProfileCardPill, ProfileCardPill];
  footerTagline: string;
  rarityTag: string;
  brainMatchPct: number;
  legacyScore4: number;
  rawScoreLabel: string;
  theme: BrandProfileCardTheme;
}

export type StickerIconKind =
  | 'biryani-bowl'
  | 'speed-helmet'
  | 'crown-card'
  | 'vault-zero'
  | 'glyph-phone'
  | 'chip-pulse'
  | 'serum-drop'
  | 'molecule-ring'
  | 'clapper-star'
  | 'popcorn-ticket'
  | 'flame-rocket'
  | 'jammie-spark';

export type StickerShape = 'die-cut-pill' | 'circle-seal' | 'ticket-stub' | 'shield-crest';

export interface CompletionStickerSpec {
  id: string;
  brandSlug: string;
  title: string;
  subtitle: string;
  editionStamp: string;
  topTag: string;
  shape: StickerShape;
  icon: StickerIconKind;
  bgFrom: string;
  bgTo: string;
  inkHex: string;
  accentHex: string;
  textHex: string;
  badgeTextHex: string;
  unlockedByText: string;
  highlightMetric: string;
}

const BRAND_THEMES: Record<string, BrandProfileCardTheme> = {
  zomato: {
    editionLabel: 'EDITION #01',
    gameTag: 'BIRYANI RUN',
    pattern: 'stripes',
    shellBgFrom: '#E23744',
    shellBgTo: '#C51F2D',
    shellPatternColor: 'rgba(255,255,255,0.14)',
    shellBorderHex: '#14151B',
    viewportBgHex: '#FFF6EB',
    viewportBorderHex: '#14151B',
    ribbonHex: '#E23744',
    roleBannerBgHex: '#14151B',
    roleBannerTextHex: '#FFFFFF',
    statBoxBgHex: '#FFF6EB',
    statBoxTextHex: '#14151B',
    statHighlightBgHex: '#FFB547',
    statHighlightTextHex: '#14151B',
    quoteBgHex: '#14151B',
    quoteBorderHex: '#FFB547',
    quoteTextHex: '#FFF6EB',
    quoteAccentHex: '#FFB547',
    footerBgHex: '#14151B',
    footerTextHex: '#FFF6EB',
  },
  cred: {
    editionLabel: 'EDITION #02',
    gameTag: 'STATEMENT ZERO',
    pattern: 'diagonal-foil',
    shellBgFrom: '#161820',
    shellBgTo: '#0B0C10',
    shellPatternColor: 'rgba(229,193,88,0.16)',
    shellBorderHex: '#E5C158',
    viewportBgHex: '#FAF6EE',
    viewportBorderHex: '#111114',
    ribbonHex: '#D4A838',
    roleBannerBgHex: '#E5C158',
    roleBannerTextHex: '#111114',
    statBoxBgHex: '#181A22',
    statBoxTextHex: '#F9F4E8',
    statHighlightBgHex: '#E5C158',
    statHighlightTextHex: '#111114',
    quoteBgHex: '#121319',
    quoteBorderHex: '#E5C158',
    quoteTextHex: '#F9F4E8',
    quoteAccentHex: '#E5C158',
    footerBgHex: '#0A0B0E',
    footerTextHex: '#E5C158',
  },
  nothing: {
    editionLabel: 'EDITION #03',
    gameTag: 'GLYPH CHASE',
    pattern: 'perforated-steel',
    shellBgFrom: '#D6D9DF',
    shellBgTo: '#B8BDC7',
    shellPatternColor: 'rgba(17,17,20,0.15)',
    shellBorderHex: '#111114',
    viewportBgHex: '#F6F7F8',
    viewportBorderHex: '#111114',
    ribbonHex: '#D71921',
    roleBannerBgHex: '#111114',
    roleBannerTextHex: '#FFFFFF',
    statBoxBgHex: '#F6F7F8',
    statBoxTextHex: '#111114',
    statHighlightBgHex: '#D71921',
    statHighlightTextHex: '#FFFFFF',
    quoteBgHex: '#111114',
    quoteBorderHex: '#D71921',
    quoteTextHex: '#F6F7F8',
    quoteAccentHex: '#D71921',
    footerBgHex: '#111114',
    footerTextHex: '#FFFFFF',
    dotMatrixHeadline: true,
    isLightShell: true,
  },
  minimalist: {
    editionLabel: 'EDITION #04',
    gameTag: 'MINIMALIST INDEX',
    pattern: 'molecular-mist',
    shellBgFrom: '#E0F2EE',
    shellBgTo: '#BFE4DC',
    shellPatternColor: 'rgba(15,118,110,0.16)',
    shellBorderHex: '#115E59',
    viewportBgHex: '#FFFFFF',
    viewportBorderHex: '#134E4A',
    ribbonHex: '#0F766E',
    roleBannerBgHex: '#134E4A',
    roleBannerTextHex: '#FFFFFF',
    statBoxBgHex: '#F4FBF9',
    statBoxTextHex: '#134E4A',
    statHighlightBgHex: '#0F766E',
    statHighlightTextHex: '#FFFFFF',
    quoteBgHex: '#0F2A28',
    quoteBorderHex: '#5EEAD4',
    quoteTextHex: '#F0FDFA',
    quoteAccentHex: '#5EEAD4',
    footerBgHex: '#134E4A',
    footerTextHex: '#F0FDFA',
    isLightShell: true,
  },
  netflix: {
    editionLabel: 'EDITION #05',
    gameTag: 'STREAMVERSE',
    pattern: 'cinema-strips',
    shellBgFrom: '#1C1014',
    shellBgTo: '#09090B',
    shellPatternColor: 'rgba(229,9,20,0.22)',
    shellBorderHex: '#E50914',
    viewportBgHex: '#FAF7F5',
    viewportBorderHex: '#111114',
    ribbonHex: '#E50914',
    roleBannerBgHex: '#E50914',
    roleBannerTextHex: '#FFFFFF',
    statBoxBgHex: '#16161B',
    statBoxTextHex: '#FFFFFF',
    statHighlightBgHex: '#E50914',
    statHighlightTextHex: '#FFFFFF',
    quoteBgHex: '#111115',
    quoteBorderHex: '#E50914',
    quoteTextHex: '#FAF7F5',
    quoteAccentHex: '#FF4757',
    footerBgHex: '#09090B',
    footerTextHex: '#FFFFFF',
  },
  rapido: {
    editionLabel: 'EDITION #06',
    gameTag: 'SILK BOARD RUSH',
    pattern: 'checker-street',
    shellBgFrom: '#F9C935',
    shellBgTo: '#E5AE15',
    shellPatternColor: 'rgba(17,17,20,0.13)',
    shellBorderHex: '#111114',
    viewportBgHex: '#FFFDF5',
    viewportBorderHex: '#111114',
    ribbonHex: '#E63946',
    roleBannerBgHex: '#111114',
    roleBannerTextHex: '#F9C935',
    statBoxBgHex: '#FFFDF5',
    statBoxTextHex: '#111114',
    statHighlightBgHex: '#111114',
    statHighlightTextHex: '#F9C935',
    quoteBgHex: '#111114',
    quoteBorderHex: '#F9C935',
    quoteTextHex: '#FFFDF5',
    quoteAccentHex: '#F9C935',
    footerBgHex: '#111114',
    footerTextHex: '#F9C935',
    isLightShell: true,
  },
};

export function getBrandProfileCardTheme(brand: BrandDefinition): BrandProfileCardTheme {
  const preset = BRAND_THEMES[brand.slug];
  if (preset) return preset;

  const accent = brand.accentColor || '#E63946';
  return {
    editionLabel: 'EDITION #07',
    gameTag: 'FOUNDER BLITZ',
    pattern: 'studio-grid',
    shellBgFrom: accent,
    shellBgTo: '#161822',
    shellPatternColor: 'rgba(255,255,255,0.14)',
    shellBorderHex: '#111114',
    viewportBgHex: '#FCFBF8',
    viewportBorderHex: '#111114',
    ribbonHex: accent,
    roleBannerBgHex: '#111114',
    roleBannerTextHex: '#FFFFFF',
    statBoxBgHex: '#FCFBF8',
    statBoxTextHex: '#111114',
    statHighlightBgHex: accent,
    statHighlightTextHex: '#FFFFFF',
    quoteBgHex: '#14151B',
    quoteBorderHex: accent,
    quoteTextHex: '#FCFBF8',
    quoteAccentHex: accent,
    footerBgHex: '#111114',
    footerTextHex: '#FCFBF8',
  };
}

function parsePercentFromLine(line: string | undefined, pattern: RegExp, fallback: number): number {
  if (!line) return fallback;
  const match = line.match(pattern);
  if (!match?.[1]) return fallback;
  const val = Number(match[1]);
  return Number.isFinite(val) ? Math.max(0, Math.min(100, val)) : fallback;
}

/**
 * Generates game-synchronized 9:16 Trading Profile Card copy, telemetry stats,
 * role banner, quote, and 4 status pills tailored specifically to each brand's game.
 */
export function buildSynchronizedProfileCardData(params: {
  brand: BrandDefinition;
  summary: WallRunSummary;
  diagnosis?: FounderDiagnosis;
  duel?: DuelVerdict | null;
  playerName?: string;
  challengeUrl?: string;
}): SynchronizedProfileCardData {
  const { brand, summary, duel, playerName, challengeUrl } = params;
  const diagnosis = params.diagnosis ?? getFounderDiagnosis(brand, summary, challengeUrl);
  const theme = getBrandProfileCardTheme(brand);
  const s4 = summary.legacyScore4;
  const cleanHandle = brand.handle.startsWith('@') ? brand.handle : `@${brand.handle}`;
  const emotion: SpriteEmotion = s4 >= 3 ? 'hyped' : s4 === 2 ? 'sprint' : 'panicked';

  // BRAND 01: ZOMATO — Don't Spill the Biryani (Monsoon Night Delivery)
  if (brand.slug === 'zomato') {
    const won = summary.livesRemaining > 0;
    const foodPct = won
      ? parsePercentFromLine(summary.viralTagline, /(\d+)%\s*(?:biryani|food)\s*intact/i, summary.attributes.trust)
      : Math.max(12, Math.round(summary.attributes.consistency * 0.72));
    const dodges = summary.highestCombo;
    const roleHeadline =
      s4 >= 4
        ? 'HIRED · 2AM CEO OF ZOMATO'
        : s4 === 3
          ? 'PROMOTED · MONSOON CAPTAIN'
          : s4 === 2
            ? 'PROBATION · SHAKEN HANDI'
            : 'SPILLED · KITCHEN INTERN';

    return {
      brandSlug: brand.slug,
      brandName: brand.name,
      brandHandle: cleanHandle,
      mascotSlug: brand.mascotSlug,
      accentColor: brand.accentColor,
      spriteEmotion: emotion,
      editionBadge: theme.editionLabel,
      gameTitleBadge: theme.gameTag,
      roleHeadline,
      roleSubline: duel ? `DUEL ${duel.shortBadge}` : 'ORDER #402 · MONSOON',
      playerBannerName: (playerName?.trim() || summary.rarePersonalityWord || diagnosis.percentileBadge).toUpperCase(),
      metrics: [
        { label: 'BIRYANI INTACT', value: `${foodPct}%` },
        { label: 'CLOSE DODGES', value: `${dodges}×` },
        { label: 'ROUTE GRADE', value: `${s4}/4` },
      ],
      quoteText:
        summary.viralTagline ||
        diagnosis.personaLine ||
        'Piping hot at the marigold gate! Even the street cows gave way.',
      quoteSubline: summary.rarePersonalityMeaning || 'Monsoon Night Shift · Live Order #402',
      pills: [
        { label: 'NO SPILL', passed: won && foodPct >= 88 },
        { label: 'CROSSWIND', passed: won },
        { label: `${dodges}× DODGE`, passed: dodges >= 1 },
        { label: 'HOT GATE', passed: won },
      ],
      footerTagline: 'POWERED BY JAMMIE.AI · WE PULL FOUNDERS, FOUNDERS OWN THE NIGHT SHIFT.',
      rarityTag: s4 >= 4 ? 'LEGENDARY DROP' : s4 === 3 ? 'HOT DELIVERY' : 'RE-ORDER READY',
      brainMatchPct: diagnosis.brainMatchPct,
      legacyScore4: s4,
      rawScoreLabel: `${summary.score.toLocaleString()} PTS`,
      theme,
    };
  }

  // BRAND 02: CRED — Statement Zero (Financial Control Room)
  if (brand.slug === 'cred') {
    const statementZero = s4 >= 4 || Boolean(summary.wallHistory[1]?.isCorrect);
    const reserveHealthy = Boolean(summary.wallHistory[2]?.isCorrect ?? s4 >= 3);
    const deadlinesCleared = Math.min(3, Math.max(0, summary.highestCombo));
    const roleHeadline =
      s4 >= 4
        ? 'HIRED · OVERQUALIFIED ARCHITECT AT CRED'
        : s4 === 3
          ? 'VERIFIED · STATEMENT STRAT'
          : 'AUDITED · OVERQUALIFIED INTERN AT CRED';

    return {
      brandSlug: brand.slug,
      brandName: brand.name,
      brandHandle: cleanHandle,
      mascotSlug: brand.mascotSlug,
      accentColor: brand.accentColor,
      spriteEmotion: emotion,
      editionBadge: theme.editionLabel,
      gameTitleBadge: theme.gameTag,
      roleHeadline,
      roleSubline: duel ? `DUEL ${duel.shortBadge}` : 'BILL CONTROL · ₹18.5K',
      playerBannerName: (playerName?.trim() || summary.rarePersonalityWord || 'CREDIT ELITE').toUpperCase(),
      metrics: [
        { label: 'STATEMENT DUE', value: statementZero ? '₹0' : 'OPEN' },
        { label: 'BILL SCORE', value: `${s4}/4` },
        { label: 'DEADLINES', value: `${deadlinesCleared}/3` },
      ],
      quoteText:
        summary.viralTagline ||
        diagnosis.personaLine ||
        'Your money has a system. Zero minimum-due traps survived.',
      quoteSubline:
        summary.rarePersonalityWord && summary.rarePersonalityMeaning
          ? `${summary.rarePersonalityWord} · ${summary.rarePersonalityMeaning}`
          : 'Fictional Statement ₹18,500 Reconciliation',
      pills: [
        { label: 'CARD SORTED', passed: summary.wallHistory[0]?.isCorrect ?? s4 >= 2 },
        { label: '₹0 CLEAR', passed: statementZero },
        { label: 'RESERVE', passed: reserveHealthy },
        { label: 'NO SLOP', passed: s4 >= 3 },
      ],
      footerTagline: 'POWERED BY JAMMIE.AI · DISCERNING BRANDS NEVER SCREAM CASHBACK.',
      rarityTag: statementZero ? '₹0 STATEMENT SEAL' : 'AUDIT IN REVIEW',
      brainMatchPct: diagnosis.brainMatchPct,
      legacyScore4: s4,
      rawScoreLabel: `${summary.score.toLocaleString()} AURA`,
      theme,
    };
  }

  // BRAND 03 & 05: NOTHING (Glyph Chase) & NETFLIX (Streamverse Escape)
  if (brand.slug === 'nothing' || brand.slug === 'netflix') {
    const isNothing = brand.slug === 'nothing';
    const collectedTitles = new Set(summary.ideologiesCollected ?? []);
    const collectedCount = summary.ideologiesCollected?.length ?? s4;
    const escapedClean = !summary.capturedBy && collectedCount >= 4;
    const escapeVal = summary.capturedBy
      ? 'CAUGHT'
      : summary.gameDurationSec
        ? `${Math.round(summary.gameDurationSec)}s`
        : 'CLEAN';

    const roleHeadline = isNothing
      ? escapedClean
        ? 'HIRED · CHIEF GLYPH ARCHITECT OF NOTHING'
        : s4 >= 3
          ? 'ESCAPED · CULT HARDWARE PURIST'
          : `CORNERED · CAUGHT BY ${(summary.capturedBy || 'RIVALS').toUpperCase()}`
      : escapedClean
        ? 'HIRED · 3AM SHOWRUNNER OF NETFLIX'
        : s4 >= 3
          ? 'GREENLIT · STREAMVERSE DIRECTOR'
          : `PAUSED · CAUGHT BY ${(summary.capturedBy || 'RIVALS').toUpperCase()}`;

    const pills: [ProfileCardPill, ProfileCardPill, ProfileCardPill, ProfileCardPill] = isNothing
      ? [
          { label: 'GLYPH CORE', passed: collectedTitles.size > 0 ? collectedTitles.has('GLYPH IDENTITY CORE') || collectedCount >= 1 : s4 >= 1 },
          { label: 'INDIA VOICE', passed: collectedTitles.size > 0 ? collectedTitles.has('INDIA VOICE SIGNAL') || collectedCount >= 2 : s4 >= 2 },
          { label: 'CREATOR CHIP', passed: collectedTitles.size > 0 ? collectedTitles.has('CREATOR NETWORK CHIP') || collectedCount >= 3 : s4 >= 3 },
          { label: 'HYPE KEY', passed: collectedTitles.size > 0 ? collectedTitles.has('COMMUNITY HYPE KEY') || collectedCount >= 4 : s4 >= 4 },
        ]
      : [
          { label: 'PREMIERE', passed: collectedTitles.size > 0 ? collectedTitles.has('PREMIERE SPECTACLE') || collectedCount >= 1 : s4 >= 1 },
          { label: 'FANDOM', passed: collectedTitles.size > 0 ? collectedTitles.has('FANDOM PULSE') || collectedCount >= 2 : s4 >= 2 },
          { label: 'REMIX', passed: collectedTitles.size > 0 ? collectedTitles.has('INDIA REMIX TOKEN') || collectedCount >= 3 : s4 >= 3 },
          { label: 'CULTURE', passed: collectedTitles.size > 0 ? collectedTitles.has('CULTURE PULSE') || collectedCount >= 4 : s4 >= 4 },
        ];

    return {
      brandSlug: brand.slug,
      brandName: brand.name,
      brandHandle: cleanHandle,
      mascotSlug: brand.mascotSlug,
      accentColor: brand.accentColor,
      spriteEmotion: emotion,
      editionBadge: theme.editionLabel,
      gameTitleBadge: theme.gameTag,
      roleHeadline,
      roleSubline: duel ? `DUEL ${duel.shortBadge}` : isNothing ? '2D MAZE RUN' : 'STREAMVERSE MAZE',
      playerBannerName: (playerName?.trim() || summary.rarePersonalityWord || diagnosis.percentileBadge).toUpperCase(),
      metrics: [
        { label: isNothing ? 'IDEOLOGIES' : 'SIGNALS', value: `${collectedCount}/4` },
        { label: isNothing ? 'MAZE CLOCK' : 'RUNTIME', value: escapeVal },
        { label: 'BRAIN MATCH', value: `${diagnosis.brainMatchPct}%` },
      ],
      quoteText:
        summary.viralTagline ||
        diagnosis.personaLine ||
        (isNothing ? 'Protected the transparent edge and outran every clone.' : 'Owned Indian pop culture before rivals buffered.'),
      quoteSubline: summary.capturedBy
        ? `Intercepted by ${summary.capturedBy} · Rematch Ready`
        : summary.rarePersonalityMeaning || `${theme.gameTag} · Zero Rivals Caught You`,
      pills,
      footerTagline: 'POWERED BY JAMMIE.AI · WE PULL FOUNDERS, FOUNDERS BUILD CULT WORLDS.',
      rarityTag: escapedClean ? 'PERFECT ESCAPE' : summary.capturedBy ? 'RIVAL AMBUSH' : 'MAZE SURVIVOR',
      brainMatchPct: diagnosis.brainMatchPct,
      legacyScore4: s4,
      rawScoreLabel: `${summary.score.toLocaleString()} PTS`,
      theme,
    };
  }

  // BRAND 06 (Rapido) & SLOT #7 CUSTOM BRANDS — 4-Gate Brand Walls
  const gatePills = deriveGatePillStates(summary);
  const roleHeadline =
    brand.slug === 'rapido'
      ? s4 >= 4
        ? 'HIRED · SILK BOARD CEO OF RAPIDO'
        : s4 === 3
          ? 'PROMOTED · 3-MIN STREET CAPTAIN'
          : 'STUCK IN TRAFFIC · INTERN AT RAPIDO'
      : s4 >= 4
        ? `HIRED · FOUNDER OF ${brand.name.toUpperCase()}`
        : s4 === 3
          ? `VP BRAND · ${brand.name.toUpperCase()}`
          : `PROBATION · ${brand.name.toUpperCase()}`;

  return {
    brandSlug: brand.slug,
    brandName: brand.name,
    brandHandle: cleanHandle,
    mascotSlug: brand.mascotSlug,
    accentColor: brand.accentColor,
    spriteEmotion: emotion,
    editionBadge: theme.editionLabel,
    gameTitleBadge: brand.slug === 'rapido' ? 'SILK BOARD RUSH' : theme.gameTag,
    roleHeadline,
    roleSubline: duel ? `DUEL ${duel.shortBadge}` : '25s STRATEGY RUN',
    playerBannerName: (playerName?.trim() || diagnosis.percentileBadge).toUpperCase(),
    metrics: [
      { label: 'FOUNDER DNA', value: `${diagnosis.brainMatchPct}%` },
      { label: 'WALL STREAK', value: `${summary.highestCombo}×` },
      { label: 'GATES WON', value: `${s4}/4` },
    ],
    quoteText: diagnosis.personaLine,
    quoteSubline: `${summary.identity} · ${summary.score.toLocaleString()} PTS`,
    pills: [
      { label: gatePills[0].shortLabel.toUpperCase(), passed: gatePills[0].passed },
      { label: gatePills[1].shortLabel.toUpperCase(), passed: gatePills[1].passed },
      { label: gatePills[2].shortLabel.toUpperCase(), passed: gatePills[2].passed },
      { label: gatePills[3].shortLabel.toUpperCase(), passed: gatePills[3].passed },
    ],
    footerTagline: 'POWERED BY JAMMIE.AI · WE PULL FOUNDERS, FOUNDERS SKIP GENERIC SLOP.',
    rarityTag: s4 >= 4 ? 'HOLOGRAPHIC 4/4' : s4 === 3 ? 'SHARP OPERATOR' : 'SLOP ALERT',
    brainMatchPct: diagnosis.brainMatchPct,
    legacyScore4: s4,
    rawScoreLabel: `${summary.score.toLocaleString()} PTS`,
    theme,
  };
}

/**
 * Direct adapter for Minimalist Index (which renders its own reveal page
 * rather than VerdictPlaybook) so Minimalist shares the exact same Stitch 9:16
 * card architecture and completion sticker vault end-to-end.
 */
export function buildMinimalistProfileCardData(
  brand: BrandDefinition,
  result: MinimalistIndexResult,
  playerName?: string
): SynchronizedProfileCardData {
  const theme = BRAND_THEMES.minimalist;
  const topDim = result.topDimensions[0];
  const traits = result.signatureQualities;
  const cleanHandle = brand.handle.startsWith('@') ? brand.handle : `@${brand.handle}`;

  return {
    brandSlug: 'minimalist',
    brandName: brand.name,
    brandHandle: cleanHandle,
    mascotSlug: brand.mascotSlug,
    accentColor: brand.accentColor || '#0F766E',
    spriteEmotion: 'hyped',
    editionBadge: theme.editionLabel,
    gameTitleBadge: 'MINIMALIST INDEX',
    roleHeadline: `INDEX #${result.dominant.archiveNumber} · ${result.dominant.word}`,
    roleSubline: '8Q CLARITY SCAN',
    playerBannerName: (playerName?.trim() || result.dominant.word).toUpperCase(),
    metrics: [
      { label: 'TOP AXIS', value: `${topDim.score}` },
      { label: 'ARCHETYPE', value: `#${result.dominant.archiveNumber}` },
      { label: 'CLARITY', value: '8/8' },
    ],
    quoteText: result.personalization.oneLineStatement || result.dominant.defaultOneLiner,
    quoteSubline: `${result.dominant.word} — ${result.dominant.wordMeaning}`,
    pills: [
      { label: traits[0].slice(0, 11).toUpperCase(), passed: true },
      { label: traits[1].slice(0, 11).toUpperCase(), passed: true },
      { label: traits[2].slice(0, 11).toUpperCase(), passed: true },
      { label: `${topDim.label.split(' ')[0].toUpperCase()}`, passed: true },
    ],
    footerTagline: 'DISCOVER THE SCIENCE OF YOU · POWERED BY JAMMIE.AI',
    rarityTag: `ARCHIVE #${result.dominant.archiveNumber} VERIFIED`,
    brainMatchPct: topDim.score,
    legacyScore4: 4,
    rawScoreLabel: `${topDim.score} INDEX`,
    theme,
  };
}

/**
 * Generates 3 downloadable die-cut vinyl/enamel Completion Gift Stickers
 * synced dynamically to each brand's game & actual player performance.
 */
export function getCompletionGiftStickers(params: {
  brand: BrandDefinition;
  cardData: SynchronizedProfileCardData;
  minimalistResult?: MinimalistIndexResult;
}): CompletionStickerSpec[] {
  const { brand, cardData, minimalistResult } = params;

  if (brand.slug === 'zomato') {
    const foodStat = cardData.metrics[0].value;
    const dodgesStat = cardData.metrics[1].value;
    return [
      {
        id: 'zomato-2am-ceo',
        brandSlug: 'zomato',
        title: cardData.legacyScore4 >= 3 ? '2AM CEO' : 'NIGHT SHIFT',
        subtitle: 'MONSOON HANDI CLUB',
        editionStamp: 'GIFT #01',
        topTag: `${cardData.metrics[2].value} DELIVERED`,
        shape: 'die-cut-pill',
        icon: 'biryani-bowl',
        bgFrom: '#E23744',
        bgTo: '#B71C28',
        inkHex: '#14151B',
        accentHex: '#FFB547',
        textHex: '#FFFFFF',
        badgeTextHex: '#14151B',
        unlockedByText: 'Unlocked on completing Don\'t Spill the Biryani',
        highlightMetric: foodStat,
      },
      {
        id: 'zomato-restraint',
        brandSlug: 'zomato',
        title: `${foodStat} INTACT`,
        subtitle: `${dodgesStat} CLOSE DODGES`,
        editionStamp: 'GIFT #02',
        topTag: 'NO SPILL SEAL',
        shape: 'ticket-stub',
        icon: 'speed-helmet',
        bgFrom: '#FFF6EB',
        bgTo: '#FFE5C4',
        inkHex: '#14151B',
        accentHex: '#E23744',
        textHex: '#14151B',
        badgeTextHex: '#FFFFFF',
        unlockedByText: 'Synced to your food integrity score',
        highlightMetric: dodgesStat,
      },
      {
        id: 'zomato-no-ex',
        brandSlug: 'zomato',
        title: 'ONLY BIRYANI',
        subtitle: 'YOUR EX? IGNORED.',
        editionStamp: 'GIFT #03',
        topTag: 'ZOMATO × JAMMIE',
        shape: 'circle-seal',
        icon: 'biryani-bowl',
        bgFrom: '#14151B',
        bgTo: '#262834',
        inkHex: '#14151B',
        accentHex: '#FFB547',
        textHex: '#FFF6EB',
        badgeTextHex: '#14151B',
        unlockedByText: 'Shareable transparent story sticker',
        highlightMetric: '2 AM',
      },
    ];
  }

  if (brand.slug === 'cred') {
    const stmtVal = cardData.metrics[0].value;
    return [
      {
        id: 'cred-aura-850',
        brandSlug: 'cred',
        title: stmtVal === '₹0' ? 'STATEMENT: ₹0' : `${cardData.metrics[1].value} AUDIT`,
        subtitle: 'NO MINIMUM DUE TRAPS',
        editionStamp: 'GIFT #01',
        topTag: 'CRED STATEMENT ZERO',
        shape: 'die-cut-pill',
        icon: 'vault-zero',
        bgFrom: '#161820',
        bgTo: '#0B0C10',
        inkHex: '#E5C158',
        accentHex: '#E5C158',
        textHex: '#FAF6EE',
        badgeTextHex: '#111114',
        unlockedByText: 'Unlocked after finishing Statement Zero',
        highlightMetric: stmtVal,
      },
      {
        id: 'cred-850-aura',
        brandSlug: 'cred',
        title: '850+ AURA',
        subtitle: 'CERTIFIED CREDIT ELITE',
        editionStamp: 'GIFT #02',
        topTag: 'DEADLINE KEEPER',
        shape: 'shield-crest',
        icon: 'crown-card',
        bgFrom: '#E5C158',
        bgTo: '#C79B2E',
        inkHex: '#111114',
        accentHex: '#111114',
        textHex: '#111114',
        badgeTextHex: '#FAF6EE',
        unlockedByText: `Synced to ${cardData.metrics[2].value} deadlines cleared`,
        highlightMetric: cardData.metrics[1].value,
      },
      {
        id: 'cred-exclusive',
        brandSlug: 'cred',
        title: 'DISCERNING',
        subtitle: 'TOO EXCLUSIVE TO EXPLAIN',
        editionStamp: 'GIFT #03',
        topTag: 'CRED × JAMMIE',
        shape: 'circle-seal',
        icon: 'crown-card',
        bgFrom: '#181A22',
        bgTo: '#0E1015',
        inkHex: '#E5C158',
        accentHex: '#F3D878',
        textHex: '#FAF6EE',
        badgeTextHex: '#111114',
        unlockedByText: 'Limited gold-foil completion seal',
        highlightMetric: '0% SLOP',
      },
    ];
  }

  if (brand.slug === 'nothing') {
    return [
      {
        id: 'nothing-purist',
        brandSlug: 'nothing',
        title: '0% BLOAT',
        subtitle: '100% SIGNAL · NO CLONES',
        editionStamp: 'GIFT #01',
        topTag: 'GLYPH CHASE DROP',
        shape: 'die-cut-pill',
        icon: 'glyph-phone',
        bgFrom: '#111114',
        bgTo: '#1F2026',
        inkHex: '#111114',
        accentHex: '#D71921',
        textHex: '#FFFFFF',
        badgeTextHex: '#FFFFFF',
        unlockedByText: `Collected ${cardData.metrics[0].value} Nothing Ideologies`,
        highlightMetric: cardData.metrics[0].value,
      },
      {
        id: 'nothing-iconoclast',
        brandSlug: 'nothing',
        title: 'ICONOCLAST',
        subtitle: cardData.metrics[1].value === 'CAUGHT' ? 'REMATCH LOADED' : `ESCAPED IN ${cardData.metrics[1].value}`,
        editionStamp: 'GIFT #02',
        topTag: 'TRANSPARENT TECH',
        shape: 'ticket-stub',
        icon: 'chip-pulse',
        bgFrom: '#ECEEF2',
        bgTo: '#CFD4DD',
        inkHex: '#111114',
        accentHex: '#D71921',
        textHex: '#111114',
        badgeTextHex: '#FFFFFF',
        unlockedByText: 'Industrial brushed steel sticker',
        highlightMetric: cardData.metrics[2].value,
      },
      {
        id: 'nothing-tech-purist',
        brandSlug: 'nothing',
        title: 'TECH PURIST',
        subtitle: 'LESS NOISE · MORE GLYPH',
        editionStamp: 'GIFT #03',
        topTag: 'NOTHING × JAMMIE',
        shape: 'circle-seal',
        icon: 'glyph-phone',
        bgFrom: '#D71921',
        bgTo: '#A11017',
        inkHex: '#111114',
        accentHex: '#FFFFFF',
        textHex: '#FFFFFF',
        badgeTextHex: '#111114',
        unlockedByText: 'Nothing Red collector disc',
        highlightMetric: 'GLYPH',
      },
    ];
  }

  if (brand.slug === 'minimalist') {
    const word = minimalistResult?.dominant.word || 'VERACIOUS';
    const archive = minimalistResult?.dominant.archiveNumber || '01';
    const topScore = minimalistResult?.topDimensions[0]?.score ?? cardData.brainMatchPct;
    return [
      {
        id: 'minimalist-word-seal',
        brandSlug: 'minimalist',
        title: word,
        subtitle: `ARCHIVE #${archive} · ${minimalistResult?.dominant.title || 'TRUTH SEEKER'}`,
        editionStamp: 'GIFT #01',
        topTag: 'MINIMALIST INDEX SEAL',
        shape: 'circle-seal',
        icon: 'serum-drop',
        bgFrom: '#0F766E',
        bgTo: '#115E59',
        inkHex: '#134E4A',
        accentHex: '#99F6E4',
        textHex: '#FFFFFF',
        badgeTextHex: '#134E4A',
        unlockedByText: 'Personalized to your discovered rare archetype word',
        highlightMetric: `#${archive}`,
      },
      {
        id: 'minimalist-pure-active',
        brandSlug: 'minimalist',
        title: 'PURE ACTIVE',
        subtitle: '0% FLUFF · 100% CLARITY',
        editionStamp: 'GIFT #02',
        topTag: `${topScore} TOP AXIS`,
        shape: 'die-cut-pill',
        icon: 'molecule-ring',
        bgFrom: '#F0FDFA',
        bgTo: '#CCFBF1',
        inkHex: '#134E4A',
        accentHex: '#0F766E',
        textHex: '#134E4A',
        badgeTextHex: '#FFFFFF',
        unlockedByText: 'Clinical eucalyptus die-cut sticker',
        highlightMetric: '8/8',
      },
      {
        id: 'minimalist-science-of-you',
        brandSlug: 'minimalist',
        title: 'BARRIER SAFE',
        subtitle: 'LAB-CERTIFIED TASTE',
        editionStamp: 'GIFT #03',
        topTag: 'SCIENCE OF YOU',
        shape: 'ticket-stub',
        icon: 'serum-drop',
        bgFrom: '#18181B',
        bgTo: '#27272A',
        inkHex: '#18181B',
        accentHex: '#5EEAD4',
        textHex: '#FAFAFA',
        badgeTextHex: '#134E4A',
        unlockedByText: 'Clean mono dropper ticket badge',
        highlightMetric: `${topScore}`,
      },
    ];
  }

  if (brand.slug === 'netflix') {
    return [
      {
        id: 'netflix-showrunner',
        brandSlug: 'netflix',
        title: cardData.legacyScore4 >= 3 ? '3AM DIRECTOR' : 'ONE MORE EP',
        subtitle: `${cardData.metrics[0].value} SIGNALS LOCKED`,
        editionStamp: 'GIFT #01',
        topTag: 'STREAMVERSE ESCAPE',
        shape: 'die-cut-pill',
        icon: 'clapper-star',
        bgFrom: '#E50914',
        bgTo: '#B20710',
        inkHex: '#111114',
        accentHex: '#FFFFFF',
        textHex: '#FFFFFF',
        badgeTextHex: '#111114',
        unlockedByText: 'Unlocked after escaping Streamverse maze',
        highlightMetric: cardData.metrics[0].value,
      },
      {
        id: 'netflix-main-character',
        brandSlug: 'netflix',
        title: 'MAIN CHARACTER',
        subtitle: 'ZERO SKIP INTRO',
        editionStamp: 'GIFT #02',
        topTag: cardData.metrics[1].value,
        shape: 'ticket-stub',
        icon: 'popcorn-ticket',
        bgFrom: '#FAF7F5',
        bgTo: '#F0E6E0',
        inkHex: '#111114',
        accentHex: '#E50914',
        textHex: '#111114',
        badgeTextHex: '#FFFFFF',
        unlockedByText: 'Cinema admission stub collectible',
        highlightMetric: cardData.metrics[2].value,
      },
      {
        id: 'netflix-binge-shield',
        brandSlug: 'netflix',
        title: 'GREENLIT',
        subtitle: 'CULTURE OVER ALGORITHMS',
        editionStamp: 'GIFT #03',
        topTag: 'NETFLIX × JAMMIE',
        shape: 'shield-crest',
        icon: 'clapper-star',
        bgFrom: '#141418',
        bgTo: '#08080A',
        inkHex: '#E50914',
        accentHex: '#E50914',
        textHex: '#FFFFFF',
        badgeTextHex: '#FFFFFF',
        unlockedByText: 'Obsidian premiere crest sticker',
        highlightMetric: 'TUDUM',
      },
    ];
  }

  // RAPIDO & CUSTOM STUDIO BRANDS
  const isRapido = brand.slug === 'rapido';
  const accent = brand.accentColor || '#F9C935';
  return [
    {
      id: `${brand.slug}-captain`,
      brandSlug: brand.slug,
      title: isRapido ? 'TRAFFIC IMMUNE' : `${brand.name.toUpperCase()} CEO`,
      subtitle: isRapido ? 'SILK BOARD CERTIFIED' : `${cardData.metrics[0].value} FOUNDER DNA`,
      editionStamp: 'GIFT #01',
      topTag: `${cardData.metrics[2].value} WALLS CLEARED`,
      shape: 'die-cut-pill',
      icon: isRapido ? 'speed-helmet' : 'flame-rocket',
      bgFrom: isRapido ? '#F9C935' : accent,
      bgTo: isRapido ? '#E2AE12' : '#14151B',
      inkHex: '#111114',
      accentHex: isRapido ? '#111114' : '#FFB547',
      textHex: isRapido ? '#111114' : '#FFFFFF',
      badgeTextHex: isRapido ? '#F9C935' : '#111114',
      unlockedByText: `Awarded for completing the ${brand.name} run`,
      highlightMetric: cardData.metrics[2].value,
    },
    {
      id: `${brand.slug}-streak`,
      brandSlug: brand.slug,
      title: isRapido ? 'FULL SEND' : `${cardData.metrics[1].value} STREAK`,
      subtitle: isRapido ? 'ZERO GRIDLOCK · 3 MIN' : 'NO GENERIC AI SLOP',
      editionStamp: 'GIFT #02',
      topTag: `${brand.name.toUpperCase()} RUN`,
      shape: 'ticket-stub',
      icon: 'jammie-spark',
      bgFrom: '#FFFDF5',
      bgTo: '#F4EFE4',
      inkHex: '#111114',
      accentHex: isRapido ? '#E63946' : accent,
      textHex: '#111114',
      badgeTextHex: '#FFFFFF',
      unlockedByText: 'Synced to your highest combo streak',
      highlightMetric: cardData.metrics[1].value,
    },
    {
      id: `${brand.slug}-anti-slop`,
      brandSlug: brand.slug,
      title: '0% AI SLOP',
      subtitle: `${cardData.brainMatchPct}% BRAND CLARITY`,
      editionStamp: 'GIFT #03',
      topTag: 'POWERED BY JAMMIE',
      shape: 'circle-seal',
      icon: 'jammie-spark',
      bgFrom: '#14151B',
      bgTo: '#242632',
      inkHex: '#111114',
      accentHex: isRapido ? '#F9C935' : accent,
      textHex: '#FFFFFF',
      badgeTextHex: '#111114',
      unlockedByText: 'Anti-Slop Seal for social stories',
      highlightMetric: `${cardData.brainMatchPct}%`,
    },
  ];
}
