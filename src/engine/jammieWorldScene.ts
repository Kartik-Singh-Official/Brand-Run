// Environmental Zone Definitions & Brand-Specific 2.5D Visual Themes for JAMMIE BRAND CITY

import type { GateDimension } from '@/data/iconicBrands';
import type { SpriteSlug } from '@/lib/caricatureSvg';

export type WorldZoneId =
  | 'identity-avenue'
  | 'creator-district'
  | 'ai-slop-factory'
  | 'rival-boulevard';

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
  slopWords: readonly string[];
}

export const WORLD_ZONES: Record<WorldZoneId, WorldZoneConfig> = {
  'identity-avenue': {
    id: 'identity-avenue',
    code: 'WORLD 01',
    title: 'IDENTITY AVENUE',
    skyTop: '#070914',
    skyMid: '#11162B',
    horizonGlow: '#38BDF8',
    roadBase: '#0E111A',
    roadRib: 'rgba(148, 163, 184, 0.14)',
    curbAccent: '#38BDF8',
    slopWords: ['MASS APPEAL', 'SAFE BEIGE', 'CLONE'],
  },
  'creator-district': {
    id: 'creator-district',
    code: 'WORLD 02',
    title: 'CREATOR DISTRICT',
    skyTop: '#0E0717',
    skyMid: '#1C0E2E',
    horizonGlow: '#EC4899',
    roadBase: '#110D1B',
    roadRib: 'rgba(236, 72, 153, 0.15)',
    curbAccent: '#EC4899',
    slopWords: ['PDF BRIEF', 'FAKE HYPE', 'SCRIPTED'],
  },
  'ai-slop-factory': {
    id: 'ai-slop-factory',
    code: 'WORLD 03',
    title: 'AI SLOP FACTORY',
    skyTop: '#0A100F',
    skyMid: '#15201D',
    horizonGlow: '#10B981',
    roadBase: '#0C1211',
    roadRib: 'rgba(16, 185, 129, 0.14)',
    curbAccent: '#10B981',
    slopWords: ['SYNERGY', 'ELEVATE', 'CURATED', 'SEAMLESS', 'PARADIGM'],
  },
  'rival-boulevard': {
    id: 'rival-boulevard',
    code: 'WORLD 04',
    title: 'RIVAL BOULEVARD',
    skyTop: '#13070B',
    skyMid: '#240C14',
    horizonGlow: '#E63946',
    roadBase: '#120C10',
    roadRib: 'rgba(230, 57, 70, 0.16)',
    curbAccent: '#F59E0B',
    slopWords: ['50% OFF', 'COUPON WAR', 'COPYCAT'],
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
  motif:
    | 'nothing-glyph'
    | 'cred-vault'
    | 'rapido-transit'
    | 'zomato-bazaar'
    | 'minimalist-lab'
    | 'netflix-cinema'
    | 'custom-studio';
  skylineSymbols: readonly string[];
}

export function resolveBrandWorldTheme(
  mascotSlug: SpriteSlug,
  accentColor: string
): BrandWorldPersonality {
  switch (mascotSlug) {
    case 'nothing':
      return {
        slug: 'nothing',
        primary: '#E63946',
        secondary: '#E5E7EB',
        highlight: '#FFFFFF',
        motif: 'nothing-glyph',
        skylineSymbols: ['(●)', 'GLYPH', '01', 'PURE'],
      };
    case 'cred':
      return {
        slug: 'cred',
        primary: '#D4AF37',
        secondary: '#1F242D',
        highlight: '#FDE047',
        motif: 'cred-vault',
        skylineSymbols: ['750+', 'ELITE', 'VAULT', 'GOLD'],
      };
    case 'rapido':
      return {
        slug: 'rapido',
        primary: '#F9C935',
        secondary: '#1E293B',
        highlight: '#FDE047',
        motif: 'rapido-transit',
        skylineSymbols: ['3 MIN', 'FAST', 'ZIP', 'GO!'],
      };
    case 'zomato':
      return {
        slug: 'zomato',
        primary: '#E23744',
        secondary: '#FB923C',
        highlight: '#FECACA',
        motif: 'zomato-bazaar',
        skylineSymbols: ['2AM', 'HOT', 'ORDER', 'YUM'],
      };
    case 'minimalist':
      return {
        slug: 'minimalist',
        primary: '#94A3B8',
        secondary: '#38BDF8',
        highlight: '#F8FAFC',
        motif: 'minimalist-lab',
        skylineSymbols: ['10%', 'pH 5.5', 'LAB', 'PURE'],
      };
    case 'netflix':
      return {
        slug: 'netflix',
        primary: '#E50914',
        secondary: '#18181B',
        highlight: '#FCA5A5',
        motif: 'netflix-cinema',
        skylineSymbols: ['PLAY', 'DROP', 'LIVE', 'SERIES'],
      };
    default:
      return {
        slug: mascotSlug,
        primary: accentColor || '#D7192F',
        secondary: '#F59E0B',
        highlight: '#F6F3EC',
        motif: 'custom-studio',
        skylineSymbols: ['BRAND', 'CRAFT', 'MINT', '100%'],
      };
  }
}
