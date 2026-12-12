import type { BrandDefinition, GateDimension } from '@/data/iconicBrands';
import type { WallRunSummary } from '@/engine/brandWallsTypes';

export const BREAD_OUTER_PATH =
  'M 78,108 C 66,64 88,16 180,12 C 272,16 294,64 282,108 C 278,122 269,130 262,134 C 268,144 272,210 272,282 C 272,302 260,312 240,312 L 120,312 C 100,312 88,302 88,282 C 88,210 92,144 98,134 C 91,130 82,122 78,108 Z';

export const BREAD_INNER_PATH =
  'M 86,106 C 75,68 95,24 180,20 C 265,24 285,68 274,106 C 270,118 262,125 256,129 C 262,139 264,208 264,279 C 264,295 254,304 237,304 L 123,304 C 106,304 96,295 96,279 C 96,208 98,139 104,129 C 98,125 90,118 86,106 Z';

export interface BreadJamSkin {
  slug: string;
  isLightSurface: boolean;
  useStudPlate?: boolean;
  cardStops: [string, string, string, string, string];
  borderHex: string;
  textHex: string;
  kickerHex: string;
  strokeStops: [string, string, string, string, string];
  breadFillStops: [string, string, string];
  dashHex: string;
  dashOpacity: number;
  dotFillHex: string;
  dotStrokeHex: string;
  taglineLine1: string;
  taglineLine2: string;
  monogram: string;
  monogramBgFrom: string;
  monogramBgTo: string;
  monogramTextHex: string;
  readyCardFrom: string;
  readyCardTo: string;
  readyCardTextHex: string;
  readyMutedHex: string;
  readyStarHex: string;
  barTopFrom: string;
  barTopTo: string;
  barMidFill: string;
  barLowFill: string;
  ctaFrom: string;
  ctaVia: string;
  ctaTo: string;
  ctaTextHex: string;
  ctaLeftHex: string;
  slopBadgeBg: string;
  slopBadgeBorder: string;
  slopBadgeText: string;
  pillBorderHex: string;
  pillBg: string;
  pillTextHex: string;
  emojis: string[];
}

const ICONIC_SKINS: Record<string, BreadJamSkin> = {
  zomato: {
    slug: 'zomato',
    isLightSurface: false,
    cardStops: ['#EC4C56', '#CB202D', '#96101B', '#D8313E', '#820C16'],
    borderHex: 'rgba(255,180,186,0.5)',
    textHex: '#FFFFFF',
    kickerHex: 'rgba(255,248,240,0.92)',
    strokeStops: ['#FFFFFF', '#FFE4E6', '#FDA4AF', '#FFFFFF', '#FECDD3'],
    breadFillStops: ['#D22836', '#B01926', '#820D17'],
    dashHex: '#FFF8F0',
    dashOpacity: 0.55,
    dotFillHex: '#1C1917',
    dotStrokeHex: '#FFF8F0',
    taglineLine1: 'the cultural craving',
    taglineLine2: 'engine, drafted',
    monogram: 'Z',
    monogramBgFrom: '#E53945',
    monogramBgTo: '#8E1019',
    monogramTextHex: '#FFF8F0',
    readyCardFrom: '#FFFDF9',
    readyCardTo: '#F3E6D8',
    readyCardTextHex: '#1C1917',
    readyMutedHex: '#78716C',
    readyStarHex: '#D97706',
    barTopFrom: '#FFFDF9',
    barTopTo: '#EAD7C3',
    barMidFill: '#FFF8F0',
    barLowFill: 'rgba(255,248,240,0.78)',
    ctaFrom: '#FFFDF9',
    ctaVia: '#FFF3E4',
    ctaTo: '#EBD8C3',
    ctaTextHex: '#CB202D',
    ctaLeftHex: '#1C1917',
    slopBadgeBg: 'rgba(0,0,0,0.22)',
    slopBadgeBorder: 'rgba(255,248,240,0.75)',
    slopBadgeText: '#FFFFFF',
    pillBorderHex: 'rgba(255,248,240,0.6)',
    pillBg: 'rgba(255,255,255,0.1)',
    pillTextHex: '#FFFFFF',
    emojis: ['☕', '🌮', '🍔', '🍕', '🍛', '🍜', '🍟', '🍩', '🛵'],
  },
  cred: {
    slug: 'cred',
    isLightSurface: false,
    cardStops: ['#32333D', '#17181E', '#0A0A0D', '#262730', '#0C0C10'],
    borderHex: 'rgba(229,193,88,0.48)',
    textHex: '#FFFFFF',
    kickerHex: '#F7DC88',
    strokeStops: ['#FFF3C4', '#E5C158', '#9A761F', '#FCE89C', '#D4AF37'],
    breadFillStops: ['#272832', '#141418', '#0B0B0E'],
    dashHex: '#E5C158',
    dashOpacity: 0.6,
    dotFillHex: '#E5C158',
    dotStrokeHex: '#141418',
    taglineLine1: 'the high-trust taste',
    taglineLine2: 'architect, drafted',
    monogram: 'C',
    monogramBgFrom: '#2B2C36',
    monogramBgTo: '#0D0D11',
    monogramTextHex: '#E5C158',
    readyCardFrom: '#FFFFFF',
    readyCardTo: '#E5E7EB',
    readyCardTextHex: '#141418',
    readyMutedHex: '#6B7280',
    readyStarHex: '#C99E2C',
    barTopFrom: '#FFF3C4',
    barTopTo: '#D4AF37',
    barMidFill: '#FCE89C',
    barLowFill: 'rgba(229,193,88,0.72)',
    ctaFrom: '#FCE89C',
    ctaVia: '#E5C158',
    ctaTo: '#B89028',
    ctaTextHex: '#141418',
    ctaLeftHex: '#141418',
    slopBadgeBg: 'rgba(20,20,24,0.75)',
    slopBadgeBorder: 'rgba(229,193,88,0.75)',
    slopBadgeText: '#FCE89C',
    pillBorderHex: 'rgba(229,193,88,0.62)',
    pillBg: 'rgba(255,255,255,0.08)',
    pillTextHex: '#FFF3C4',
    emojis: ['💎', '💰', '💳', '💵', '💸', '🪙'],
  },
  minimalist: {
    slug: 'minimalist',
    isLightSurface: false,
    cardStops: ['#12B07E', '#065F46', '#033527', '#0E8A63', '#022B20'],
    borderHex: 'rgba(167,243,208,0.48)',
    textHex: '#FFFFFF',
    kickerHex: '#A7F3D0',
    strokeStops: ['#FFFFFF', '#D1FAE5', '#6EE7B7', '#FFFFFF', '#A7F3D0'],
    breadFillStops: ['#0B7D59', '#054E3A', '#033124'],
    dashHex: '#D1FAE5',
    dashOpacity: 0.55,
    dotFillHex: '#0F172A',
    dotStrokeHex: '#D1FAE5',
    taglineLine1: 'the radical truth',
    taglineLine2: 'formulator, drafted',
    monogram: 'M',
    monogramBgFrom: '#10B981',
    monogramBgTo: '#043E2E',
    monogramTextHex: '#E6F4F1',
    readyCardFrom: '#FFFFFF',
    readyCardTo: '#D7ECE6',
    readyCardTextHex: '#0F172A',
    readyMutedHex: '#64748B',
    readyStarHex: '#059669',
    barTopFrom: '#FFFFFF',
    barTopTo: '#D1FAE5',
    barMidFill: '#A7F3D0',
    barLowFill: 'rgba(167,243,208,0.7)',
    ctaFrom: '#FFFFFF',
    ctaVia: '#E6F4F1',
    ctaTo: '#C4E3DA',
    ctaTextHex: '#065F46',
    ctaLeftHex: '#0F172A',
    slopBadgeBg: 'rgba(3,53,39,0.5)',
    slopBadgeBorder: 'rgba(167,243,208,0.75)',
    slopBadgeText: '#FFFFFF',
    pillBorderHex: 'rgba(167,243,208,0.6)',
    pillBg: 'rgba(255,255,255,0.1)',
    pillTextHex: '#FFFFFF',
    emojis: ['✨', '🌸', '🌿', '💄', '💅', '💆', '💧', '🛁'],
  },
  netflix: {
    slug: 'netflix',
    isLightSurface: false,
    cardStops: ['#540C13', '#24060A', '#0D0B0E', '#3E090E', '#0B0B0E'],
    borderHex: 'rgba(229,9,20,0.52)',
    textHex: '#FFFFFF',
    kickerHex: '#FF4D58',
    strokeStops: ['#FFFFFF', '#D1D5DB', '#FF6B73', '#FFFFFF', '#9CA3AF'],
    breadFillStops: ['#3B080D', '#1B0508', '#0B0B0E'],
    dashHex: '#FFFFFF',
    dashOpacity: 0.45,
    dotFillHex: '#E50914',
    dotStrokeHex: '#FFFFFF',
    taglineLine1: 'the cultural',
    taglineLine2: 'showrunner, drafted',
    monogram: 'N',
    monogramBgFrom: '#FF2936',
    monogramBgTo: '#99050D',
    monogramTextHex: '#FFFFFF',
    readyCardFrom: '#FFFFFF',
    readyCardTo: '#E5E7EB',
    readyCardTextHex: '#0B0B0E',
    readyMutedHex: '#6B7280',
    readyStarHex: '#E50914',
    barTopFrom: '#FFFFFF',
    barTopTo: '#E5E7EB',
    barMidFill: '#FF4D58',
    barLowFill: 'rgba(255,255,255,0.7)',
    ctaFrom: '#FF2A36',
    ctaVia: '#E50914',
    ctaTo: '#99050D',
    ctaTextHex: '#FFFFFF',
    ctaLeftHex: '#FFFFFF',
    slopBadgeBg: 'rgba(0,0,0,0.5)',
    slopBadgeBorder: 'rgba(255,77,88,0.75)',
    slopBadgeText: '#FFFFFF',
    pillBorderHex: 'rgba(255,255,255,0.55)',
    pillBg: 'rgba(255,255,255,0.08)',
    pillTextHex: '#FFFFFF',
    emojis: ['🍿', '🎞️', '🎥', '🎫', '🎬', '🎭', '📹', '📽️'],
  },
  nothing: {
    slug: 'nothing',
    isLightSurface: true,
    useStudPlate: true,
    cardStops: ['#F3F5F8', '#B8C0CC', '#8B95A5', '#CFD5DF', '#98A2B2'],
    borderHex: 'rgba(255,255,255,0.65)',
    textHex: '#111114',
    kickerHex: '#C4121A',
    strokeStops: ['#111114', '#4B5563', '#FFFFFF', '#1F2937', '#111114'],
    breadFillStops: ['#E8ECF1', '#C3CAD6', '#9CA6B5'],
    dashHex: '#111114',
    dashOpacity: 0.55,
    dotFillHex: '#C4121A',
    dotStrokeHex: '#FFFFFF',
    taglineLine1: 'the uncompromising',
    taglineLine2: 'purist, drafted',
    monogram: 'N',
    monogramBgFrom: '#2D313B',
    monogramBgTo: '#0E0F12',
    monogramTextHex: '#FFFFFF',
    readyCardFrom: '#FFFFFF',
    readyCardTo: '#E5E7EB',
    readyCardTextHex: '#111114',
    readyMutedHex: '#6B7280',
    readyStarHex: '#C4121A',
    barTopFrom: '#2A2D35',
    barTopTo: '#111114',
    barMidFill: '#FFFFFF',
    barLowFill: '#EF4444',
    ctaFrom: '#262930',
    ctaVia: '#141519',
    ctaTo: '#0B0C0E',
    ctaTextHex: '#FFFFFF',
    ctaLeftHex: 'rgba(255,255,255,0.85)',
    slopBadgeBg: 'rgba(255,255,255,0.75)',
    slopBadgeBorder: 'rgba(17,17,20,0.6)',
    slopBadgeText: '#111114',
    pillBorderHex: 'rgba(17,17,20,0.55)',
    pillBg: 'rgba(255,255,255,0.28)',
    pillTextHex: '#111114',
    emojis: [],
  },
  rapido: {
    slug: 'rapido',
    isLightSurface: true,
    cardStops: ['#FFE875', '#F9C935', '#D49B0A', '#FFDC5E', '#C48B06'],
    borderHex: 'rgba(255,247,194,0.7)',
    textHex: '#111114',
    kickerHex: '#111114',
    strokeStops: ['#111114', '#374151', '#FFFBEB', '#111114', '#1F2937'],
    breadFillStops: ['#FFE474', '#F5C228', '#D49A08'],
    dashHex: '#111114',
    dashOpacity: 0.5,
    dotFillHex: '#111114',
    dotStrokeHex: '#FFFBEB',
    taglineLine1: 'the hyper-local',
    taglineLine2: 'velocitor, drafted',
    monogram: 'R',
    monogramBgFrom: '#2B2E36',
    monogramBgTo: '#0E0F12',
    monogramTextHex: '#F9C935',
    readyCardFrom: '#FFFDF7',
    readyCardTo: '#EFE6CC',
    readyCardTextHex: '#111114',
    readyMutedHex: '#6B7280',
    readyStarHex: '#D97706',
    barTopFrom: '#2A2D35',
    barTopTo: '#111114',
    barMidFill: '#FFFDF7',
    barLowFill: '#111114',
    ctaFrom: '#2A2D35',
    ctaVia: '#141519',
    ctaTo: '#0B0C0E',
    ctaTextHex: '#F9C935',
    ctaLeftHex: '#FFFFFF',
    slopBadgeBg: 'rgba(255,253,247,0.72)',
    slopBadgeBorder: 'rgba(17,17,20,0.6)',
    slopBadgeText: '#111114',
    pillBorderHex: 'rgba(17,17,20,0.55)',
    pillBg: 'rgba(255,255,255,0.28)',
    pillTextHex: '#111114',
    emojis: ['⚡', '🏁', '🏍️', '💨', '📍', '🗺️', '🚦', '🛵', '🛺'],
  },
};

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16) || 17,
      parseInt(clean[1] + clean[1], 16) || 17,
      parseInt(clean[2] + clean[2], 16) || 20,
    ];
  }
  const num = parseInt(clean.slice(0, 6), 16);
  if (Number.isNaN(num)) return [215, 25, 47];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function shadeHex(hex: string, factor: number): string {
  const [r, g, b] = hexToRgb(hex);
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  const nr = clamp(factor > 1 ? r + (255 - r) * (factor - 1) : r * factor);
  const ng = clamp(factor > 1 ? g + (255 - g) * (factor - 1) : g * factor);
  const nb = clamp(factor > 1 ? b + (255 - b) * (factor - 1) : b * factor);
  return `#${nr.toString(16).padStart(2, '0')}${ng.toString(16).padStart(2, '0')}${nb.toString(16).padStart(2, '0')}`;
}

export function getBreadJamSkin(brand: BrandDefinition): BreadJamSkin {
  if (ICONIC_SKINS[brand.slug]) return ICONIC_SKINS[brand.slug];

  const base = brand.accentColor || '#D7192F';
  const [r, g, b] = hexToRgb(base);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const isLightSurface = luminance > 0.68;
  const initial = (brand.name.trim()[0] || 'B').toUpperCase();

  return {
    slug: brand.slug,
    isLightSurface,
    cardStops: [
      shadeHex(base, 1.18),
      base,
      shadeHex(base, 0.56),
      shadeHex(base, 0.92),
      shadeHex(base, 0.44),
    ],
    borderHex: isLightSurface ? 'rgba(17,17,20,0.35)' : 'rgba(255,255,255,0.42)',
    textHex: isLightSurface ? '#111114' : '#FFFFFF',
    kickerHex: isLightSurface ? '#111114' : '#FDE047',
    strokeStops: isLightSurface
      ? ['#111114', '#374151', '#FFFFFF', '#1F2937', '#111114']
      : ['#FFFFFF', '#F6F3EC', shadeHex(base, 1.35), '#FFFFFF', '#E5E7EB'],
    breadFillStops: [shadeHex(base, 0.96), shadeHex(base, 0.72), shadeHex(base, 0.48)],
    dashHex: isLightSurface ? '#111114' : '#FFF8F0',
    dashOpacity: 0.52,
    dotFillHex: '#111114',
    dotStrokeHex: isLightSurface ? '#FFFFFF' : '#FFF8F0',
    taglineLine1: 'the category-defining',
    taglineLine2: 'voice, drafted',
    monogram: initial,
    monogramBgFrom: shadeHex(base, 1.05),
    monogramBgTo: shadeHex(base, 0.45),
    monogramTextHex: isLightSurface ? '#111114' : '#FFFFFF',
    readyCardFrom: '#FFFDF9',
    readyCardTo: '#EAE6DC',
    readyCardTextHex: '#111114',
    readyMutedHex: '#6B7280',
    readyStarHex: base,
    barTopFrom: isLightSurface ? '#2A2D35' : '#FFFDF9',
    barTopTo: isLightSurface ? '#111114' : '#E5E7EB',
    barMidFill: isLightSurface ? '#FFFFFF' : '#F6F3EC',
    barLowFill: isLightSurface ? '#111114' : 'rgba(255,255,255,0.72)',
    ctaFrom: isLightSurface ? '#2A2D35' : '#FFFDF9',
    ctaVia: isLightSurface ? '#141519' : '#FFF3E4',
    ctaTo: isLightSurface ? '#0B0C0E' : '#E5DEC9',
    ctaTextHex: isLightSurface ? base : '#111114',
    ctaLeftHex: isLightSurface ? '#FFFFFF' : '#52525B',
    slopBadgeBg: isLightSurface ? 'rgba(255,255,255,0.72)' : 'rgba(0,0,0,0.32)',
    slopBadgeBorder: isLightSurface ? 'rgba(17,17,20,0.6)' : 'rgba(255,255,255,0.7)',
    slopBadgeText: isLightSurface ? '#111114' : '#FFFFFF',
    pillBorderHex: isLightSurface ? 'rgba(17,17,20,0.55)' : 'rgba(255,255,255,0.6)',
    pillBg: isLightSurface ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.1)',
    pillTextHex: isLightSurface ? '#111114' : '#FFFFFF',
    emojis: ['🚀', '⚡', '🔥', '💎', '🎯', '✨', '🧠', '🏆', '📣'],
  };
}

export interface GatePillState {
  dimension: GateDimension;
  shortLabel: string;
  passed: boolean | null;
}

const GATE_PILL_ORDER: Array<{ dimension: GateDimension; shortLabel: string }> = [
  { dimension: 'buyer', shortLabel: 'buyer' },
  { dimension: 'brief', shortLabel: 'brief' },
  { dimension: 'ai_slop', shortLabel: 'slop' },
  { dimension: 'rival', shortLabel: 'rival' },
];

export function deriveGatePillStates(summary: WallRunSummary): GatePillState[] {
  return GATE_PILL_ORDER.map(({ dimension, shortLabel }) => {
    const records = summary.wallHistory.filter((w) => w.scenario.dimension === dimension);
    if (records.length === 0) {
      return { dimension, shortLabel, passed: null };
    }
    const correctInDim = records.filter((r) => r.isCorrect).length;
    return {
      dimension,
      shortLabel,
      passed: correctInDim >= Math.ceil(records.length / 2),
    };
  });
}

export function getBreadRoleLines(
  brand: BrandDefinition,
  summary: WallRunSummary
): [string, string] {
  const bName = brand.name.toUpperCase();
  if (summary.legacyScore4 >= 4) return ['NEW CEO OF', bName];
  if (summary.legacyScore4 === 3) return ['BRAND VP OF', bName];
  if (summary.legacyScore4 === 2) return ['AGENCY RISK', `AT ${bName}`];
  return ['FIRED INTERN', `AT ${bName}`];
}
