// Environmental Zone & Brand-Themed 2.5D Meme World Definitions for JAMMIE BRAND CITY

import type { GateDimension } from '@/data/iconicBrands';
import type { SpriteSlug } from '@/lib/caricatureSvg';

export type WorldZoneId =
  | 'identity-avenue'
  | 'creator-district'
  | 'ai-slop-factory'
  | 'rival-boulevard';

export type StripMood = 'normal' | 'streak' | 'hit' | 'boss';

export interface WorldZoneConfig {
  id: WorldZoneId;
  code: string;
  title: string;
  skyTop: string;
  skyMid: string;
  horizonGlow: string;
  roadBase: string;
  roadRib: string;
  curbAccent: string;
  facadeTint: string;
  slopWords: readonly string[];
  stripBadges: readonly string[];
}

export const WORLD_ZONES: Record<WorldZoneId, WorldZoneConfig> = {
  'identity-avenue': {
    id: 'identity-avenue',
    code: 'WORLD 01',
    title: 'IDENTITY AVENUE',
    skyTop: '#080B18',
    skyMid: '#131B36',
    horizonGlow: '#38BDF8',
    roadBase: '#0E121D',
    roadRib: 'rgba(148, 163, 184, 0.16)',
    curbAccent: '#38BDF8',
    facadeTint: '#131A2C',
    slopWords: ['MASS APPEAL', 'SAFE BEIGE', 'CLONE'],
    stripBadges: ['NO CLONES', 'ICONIC', 'PURE DNA', 'CRAFT'],
  },
  'creator-district': {
    id: 'creator-district',
    code: 'WORLD 02',
    title: 'CREATOR DISTRICT',
    skyTop: '#10081B',
    skyMid: '#23113A',
    horizonGlow: '#EC4899',
    roadBase: '#120D1E',
    roadRib: 'rgba(236, 72, 153, 0.18)',
    curbAccent: '#EC4899',
    facadeTint: '#1D1230',
    slopWords: ['PDF BRIEF', 'FAKE HYPE', 'SCRIPTED'],
    stripBadges: ['ON AIR', 'REEL IT', 'LIVE CAM', 'HOT TAKE'],
  },
  'ai-slop-factory': {
    id: 'ai-slop-factory',
    code: 'WORLD 03',
    title: 'AI SLOP FACTORY',
    skyTop: '#0A1210',
    skyMid: '#162621',
    horizonGlow: '#10B981',
    roadBase: '#0C1412',
    roadRib: 'rgba(16, 185, 129, 0.16)',
    curbAccent: '#10B981',
    facadeTint: '#12211D',
    slopWords: ['SYNERGY', 'ELEVATE', 'CURATED', 'SEAMLESS', 'PARADIGM'],
    stripBadges: ['NO SLOP', 'GLITCH', 'PROMPT 99', 'REAL INK'],
  },
  'rival-boulevard': {
    id: 'rival-boulevard',
    code: 'WORLD 04',
    title: 'RIVAL BOULEVARD',
    skyTop: '#16080E',
    skyMid: '#2B0E18',
    horizonGlow: '#E63946',
    roadBase: '#150C11',
    roadRib: 'rgba(230, 57, 70, 0.18)',
    curbAccent: '#F59E0B',
    facadeTint: '#221018',
    slopWords: ['50% OFF', 'COUPON WAR', 'COPYCAT'],
    stripBadges: ['WIN BIG', 'BOSS RUN', 'OWN IT', 'FINALE'],
  },
};

export function resolveWorldZone(dimension: GateDimension, isBoss?: boolean): WorldZoneConfig {
  if (isBoss || dimension === 'rival') return WORLD_ZONES['rival-boulevard'];
  if (dimension === 'brief') return WORLD_ZONES['creator-district'];
  if (dimension === 'ai_slop') return WORLD_ZONES['ai-slop-factory'];
  return WORLD_ZONES['identity-avenue'];
}

export interface BrandWorldPersonality {
  slug: string;
  primary: string;
  secondary: string;
  highlight: string;
  skyTop: string;
  skyMid: string;
  roadBase: string;
  motif:
    | 'nothing-glyph'
    | 'cred-vault'
    | 'rapido-transit'
    | 'zomato-bazaar'
    | 'minimalist-lab'
    | 'netflix-cinema'
    | 'custom-studio';
  skylineSymbols: readonly string[];
  memeSigns: readonly string[];
  passMemes: readonly string[];
  hitMemes: readonly string[];
  slopWords: readonly string[];
}

export function resolveBrandWorldTheme(
  mascotSlug: SpriteSlug,
  accentColor: string,
  brandName?: string
): BrandWorldPersonality {
  switch (mascotSlug) {
    case 'nothing':
      return {
        slug: 'nothing',
        primary: '#E63946',
        secondary: '#E5E7EB',
        highlight: '#FFFFFF',
        skyTop: '#0A0B0E',
        skyMid: '#181A22',
        roadBase: '#111319',
        motif: 'nothing-glyph',
        skylineSymbols: ['(●)', 'GLYPH', '01', 'PURE'],
        memeSigns: ['GLYPH (●)', 'SELL BHAI!', 'NO BLOAT', '200K QUEUE', 'SEE INSIDE'],
        passMemes: ['CARL PEI APPROVED!', 'PURE GLYPH FLEX ✓', 'ZERO BLOAT DETECTED!'],
        hitMemes: ['ADDED GOLD CASE 💀', 'LOOKS LIKE IPHONE ✕', 'Q4 SALES CHART?!'],
        slopWords: ['GOLD CASE', 'Q4 CHART', 'CLONE SLAB'],
      };
    case 'cred':
      return {
        slug: 'cred',
        primary: '#D4AF37',
        secondary: '#1F242D',
        highlight: '#FDE047',
        skyTop: '#09090B',
        skyMid: '#1F180B',
        roadBase: '#110F0C',
        motif: 'cred-vault',
        skylineSymbols: ['750+', 'ELITE', 'VAULT', 'GOLD'],
        memeSigns: ['INDIRANAGAR', '750+ ONLY', 'COINS??', '90s REMIX', 'NO CASHBACK'],
        passMemes: ['INDIRANAGAR KA GUNDA!', 'TANMAY WRITERS ROOM ✓', 'PURE DEADPAN GOLD!'],
        hitMemes: ['CASHBACK SPAM?! 💀', 'LOUD BANK JINGLE ✕', 'SUB-750 SCORE ✕'],
        slopWords: ['5% CASHBACK', 'LOAN SMS', 'BORING QR'],
      };
    case 'rapido':
      return {
        slug: 'rapido',
        primary: '#F9C935',
        secondary: '#1E293B',
        highlight: '#FDE047',
        skyTop: '#121006',
        skyMid: '#292107',
        roadBase: '#14120B',
        motif: 'rapido-transit',
        skylineSymbols: ['5 MIN', '50 COINS', 'ZIP', 'GO!'],
        memeSigns: ['5M OR 50₹', 'DRIVER UNCLE', 'SILK BOARD', 'NO HAGGLE', 'SHAKTI'],
        passMemes: ['SILK BOARD CLEARED!', 'DRIVER UNCLE PROUD ✓', 'CRUSH NOT WAITING!'],
        hitMemes: ['STUCK IN JAM 💀', 'ENGINE SPECS PDF?!', 'AUTO SAID METER DOWN'],
        slopWords: ['45M JAM', 'SURGE 3X', 'NO HELMET'],
      };
    case 'zomato':
      return {
        slug: 'zomato',
        primary: '#E23744',
        secondary: '#FB923C',
        highlight: '#FECACA',
        skyTop: '#160609',
        skyMid: '#2F0A12',
        roadBase: '#160A0D',
        motif: 'zomato-bazaar',
        skylineSymbols: ['2AM', 'BIRYANI', 'KHEER', 'ORDER'],
        memeSigns: ['BIRYANI > BF', 'KHEER DENGE', '2AM ORDER', 'GHAR KHANA', 'PIZZA FRI'],
        passMemes: ['KHEER DELIVERED ✓', 'FRIDAY WANTS PIZZA!', 'PEAK ZOMATO ADMIN!'],
        hitMemes: ['90s GST TERMS 💀', 'PLAIN MENU SLIDE ✕', 'APP V4.2 IS LIVE?!'],
        slopWords: ['GST TERMS', 'DINNER 10%', 'PLAIN PDF'],
      };
    case 'minimalist':
      return {
        slug: 'minimalist',
        primary: '#38BDF8',
        secondary: '#94A3B8',
        highlight: '#F8FAFC',
        skyTop: '#071014',
        skyMid: '#10222B',
        roadBase: '#0A1318',
        motif: 'minimalist-lab',
        skylineSymbols: ['10%', 'pH 5.5', 'LAB', 'PURE'],
        memeSigns: ['10% NIACIN', 'CHEM CLASS', 'NO CELEB', 'REAL LAB', 'ZERO FLUFF'],
        passMemes: ['60% REPEAT BUYERS!', 'CHEMISTRY CLASS ✓', 'NO FILTER SCIENCE!'],
        hitMemes: ['MAGIC GLOW CREAM 💀', 'PAID MOVIE STAR ✕', 'CHEMICAL-FREE MYTH'],
        slopWords: ['MAGIC GLOW', 'CELEB FACE', '50% SALE'],
      };
    case 'netflix':
      return {
        slug: 'netflix',
        primary: '#E50914',
        secondary: '#18181B',
        highlight: '#FCA5A5',
        skyTop: '#140507',
        skyMid: '#2C080E',
        roadBase: '#13080A',
        motif: 'netflix-cinema',
        skylineSymbols: ['PLAY', 'BINOD', 'TUDUM', 'RIFT'],
        memeSigns: ['BINOD?!', 'GATEWAY RIFT', 'SQUID GAME', '1000 DRONE', 'TRAFFIC'],
        passMemes: ['BINOD MEME DEPLOYED!', '1000 DRONE FLEX ✓', 'CHRONICALLY ONLINE!'],
        hitMemes: ['POSTED "NOW IN 4K" 💀', 'TURNED OFF COMMENTS', 'US TRAILER ONLY ✕'],
        slopWords: ['NOW IN 4K', 'EMAIL BLAST', 'NO MEMES'],
      };
    default: {
      const cleanName = (brandName || mascotSlug || 'BRAND').trim().toUpperCase().slice(0, 10);
      return {
        slug: mascotSlug,
        primary: accentColor || '#D7192F',
        secondary: '#F59E0B',
        highlight: '#F6F3EC',
        skyTop: '#0B0B12',
        skyMid: '#191B29',
        roadBase: '#10121B',
        motif: 'custom-studio',
        skylineSymbols: [cleanName, 'CRAFT', 'MINT', '100%'],
        memeSigns: [cleanName, 'NO SLOP', 'BUILT DIFF', 'FOUNDER', 'REAL DNA'],
        passMemes: [`${cleanName} STAYED REAL ✓`, 'PURE FOUNDER TASTE!', 'AI SLOP REJECTED!'],
        hitMemes: ['APPROVED SYNERGY 💀', 'BEIGE AGENCY PDF ✕', 'BLAND CLONE AD'],
        slopWords: ['SYNERGY', 'CURATED', 'SEAMLESS'],
      };
    }
  }
}
