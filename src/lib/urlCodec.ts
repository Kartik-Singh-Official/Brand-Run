import type { BrandDefinition } from '@/data/iconicBrands';

/**
 * UTF-8 safe Base64URL encoder for zero-DB #g= custom brand sharing fallback.
 */
export function encodeCustomBrandPayload(brand: BrandDefinition): string {
  const json = JSON.stringify(brand);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeCustomBrandPayload(encoded: string): BrandDefinition | null {
  try {
    const padded = encoded.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((encoded.length + 3) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as BrandDefinition;
    if (!parsed || !parsed.name || !Array.isArray(parsed.gates) || parsed.gates.length !== 4) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function buildChallengeShareUrl(params: {
  origin: string;
  brand: BrandDefinition;
  playerName?: string;
  score: number;
  seed?: number;
}): string {
  const { origin, brand, playerName, score, seed } = params;
  const by = (playerName || 'Founder').trim().slice(0, 24);
  const query = new URLSearchParams({
    by,
    score: String(score),
    ref: 'friend_share',
  });
  if (typeof seed === 'number' && Number.isFinite(seed)) {
    query.set('seed', String(Math.round(seed)));
  }

  if (brand.isCustom) {
    // Prefer clean /play/[slug] route when saved, plus #g= payload so it works even offline/without Supabase!
    const encoded = encodeCustomBrandPayload(brand);
    return `${origin}/play/${encodeURIComponent(brand.slug)}?${query.toString()}#g=${encoded}`;
  }

  query.set('brand', brand.slug);
  return `${origin}/play/${encodeURIComponent(brand.slug)}?${query.toString()}`;
}

export function getJammieWaitlistUrl(
  score: number,
  brandSlug: string,
  missedGate?: string,
  founderBrand?: string
): string {
  const base =
    process.env.NEXT_PUBLIC_JAMMIE_WAITLIST_URL ||
    'https://jammie.ai/?utm_source=runmybrand&utm_medium=viral_game&utm_campaign=thenextbet_team';
  try {
    const url = new URL(base);
    url.searchParams.set('score', `${score}_4`);
    url.searchParams.set('brand', brandSlug);
    if (missedGate) url.searchParams.set('leak', missedGate);
    const cleaned = founderBrand?.trim().slice(0, 48);
    if (cleaned) url.searchParams.set('founder_brand', cleaned);
    return url.toString();
  } catch {
    return base;
  }
}
