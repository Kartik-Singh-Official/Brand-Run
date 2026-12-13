// Lightweight metadata for the 6 iconic brand jars, game titles & Slot #7 archetypes rendered on the Arcade Lobby
import type { ArchetypeSlug, SpriteSlug } from '@/lib/caricatureSvg';

export interface BrandCardSummary {
  slug: 'nothing' | 'cred' | 'rapido' | 'zomato' | 'minimalist' | 'netflix';
  romCode: string;
  name: string;
  gameTitle: string;
  shortGameTag: string;
  handle: string;
  mascotSlug: SpriteSlug;
  accentColor: string;
}

export const SLOT7_ARCHETYPES: Array<{
  slug: ArchetypeSlug;
  label: string;
  defaultColor: string;
}> = [
  { slug: 'coffee-cup', label: 'Coffee Cup', defaultColor: '#D97706' },
  { slug: 'dropper-bottle', label: 'Dropper Bottle', defaultColor: '#10B981' },
  { slug: 'sneaker', label: 'Sneaker', defaultColor: '#3B82F6' },
  { slug: 'delivery-box', label: 'Delivery Box', defaultColor: '#EA580C' },
  { slug: 'tee-hoodie', label: 'Tee / Hoodie', defaultColor: '#8B5CF6' },
  { slug: 'bakery-box', label: 'Bakery Box', defaultColor: '#EC4899' },
  { slug: 'candle-jar', label: 'Candle Jar', defaultColor: '#F59E0B' },
  { slug: 'tech-device', label: 'Tech Device', defaultColor: '#06B6D4' },
];

export const ICONIC_BRAND_CARDS: BrandCardSummary[] = [
  {
    slug: 'nothing',
    romCode: 'ROM-01',
    name: 'NOTHING',
    gameTitle: 'GLYPH CHASE',
    shortGameTag: 'GLYPH CHASE',
    handle: '@nothing',
    mascotSlug: 'nothing',
    accentColor: '#E11D48',
  },
  {
    slug: 'cred',
    romCode: 'ROM-02',
    name: 'CRED',
    gameTitle: 'STATEMENT ZERO',
    shortGameTag: 'STATEMENT ZERO',
    handle: '@cred_club',
    mascotSlug: 'cred',
    accentColor: '#D4AF37',
  },
  {
    slug: 'rapido',
    romCode: 'ROM-03',
    name: 'RAPIDO',
    gameTitle: 'SILK BOARD RUSH',
    shortGameTag: 'SILK BOARD RUSH',
    handle: '@rapidoapp',
    mascotSlug: 'rapido',
    accentColor: '#F59E0B',
  },
  {
    slug: 'zomato',
    romCode: 'ROM-04',
    name: 'ZOMATO',
    gameTitle: "DON'T SPILL THE BIRYANI",
    shortGameTag: 'BIRYANI RUN',
    handle: '@zomato',
    mascotSlug: 'zomato',
    accentColor: '#E23744',
  },
  {
    slug: 'minimalist',
    romCode: 'ROM-05',
    name: 'MINIMALIST',
    gameTitle: 'THE MINIMALIST INDEX',
    shortGameTag: 'MINIMALIST INDEX',
    handle: '@beminimalist__',
    mascotSlug: 'minimalist',
    accentColor: '#94A3B8',
  },
  {
    slug: 'netflix',
    romCode: 'ROM-06',
    name: 'NETFLIX',
    gameTitle: 'STREAMVERSE ESCAPE',
    shortGameTag: 'STREAMVERSE',
    handle: '@netflix_in',
    mascotSlug: 'netflix',
    accentColor: '#E50914',
  },
];

const GAME_TITLES_BY_SLUG: Record<string, { gameTitle: string; shortGameTag: string }> =
  Object.fromEntries(
    ICONIC_BRAND_CARDS.map((b) => [b.slug, { gameTitle: b.gameTitle, shortGameTag: b.shortGameTag }])
  );

export function getBrandGameTitle(slug: string, brandName?: string): {
  gameTitle: string;
  shortGameTag: string;
} {
  return (
    GAME_TITLES_BY_SLUG[slug] ?? {
      gameTitle: `${(brandName || slug).toUpperCase()} BLITZ`,
      shortGameTag: 'FOUNDER BLITZ',
    }
  );
}
