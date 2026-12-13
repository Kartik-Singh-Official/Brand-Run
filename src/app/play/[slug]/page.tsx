import { cache } from 'react';
import type { Metadata } from 'next';
import { getIconicBrand, type BrandDefinition } from '@/data/iconicBrands';
import { getSupabaseServerClient } from '@/lib/supabase';
import { RunMyBrandApp } from '@/components/RunMyBrandApp';

export const revalidate = 60;

type Params = Promise<{ slug: string }>;
type SearchParams = Promise<{ by?: string; score?: string; ref?: string }>;

const loadBrand = cache(async (slug: string): Promise<BrandDefinition | null> => {
  // Resolve iconic brands directly in memory with zero database roundtrip
  const iconic = getIconicBrand(slug);
  if (iconic) return iconic;

  const supabase = getSupabaseServerClient();
  if (!supabase) return null;

  try {
    const { data } = await supabase
      .from('custom_brands')
      .select('payload_json, play_count')
      .eq('slug', slug)
      .single();

    if (!data?.payload_json) return null;
    const brand = data.payload_json as BrandDefinition;
    brand.playCount = data.play_count ?? brand.playCount;
    return brand;
  } catch {
    return null;
  }
});

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}): Promise<Metadata> {
  const { slug } = await params;
  const sp = await searchParams;
  const brand = await loadBrand(slug);
  const brandName = brand?.name || slug.replace(/-/g, ' ').toUpperCase();
  const by = sp.by || 'A Founder';
  const score = sp.score || '4';

  const title = `${by} scored ${score}/4 on ${brandName} — Beat it!`;
  const ogUrl = `/api/og?brand=${encodeURIComponent(slug)}&name=${encodeURIComponent(
    brandName
  )}&by=${encodeURIComponent(by)}&score=${encodeURIComponent(score)}`;

  return {
    title,
    description: `Can ${brandName} outrun GENERIC AI SLOP? Survive 4 brand gates in 25 seconds.`,
    openGraph: {
      title,
      images: [{ url: ogUrl, width: 1200, height: 630 }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      images: [ogUrl],
    },
  };
}

export default async function CustomBrandPlayPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const brand = await loadBrand(slug);
  const parsedScore = Number(sp.score);
  const referralChallenge =
    sp.by && Number.isFinite(parsedScore)
      ? { by: sp.by.slice(0, 24), score: Math.min(4, Math.max(0, Math.round(parsedScore))) }
      : null;

  return (
    <RunMyBrandApp
      initialBrand={brand}
      referralChallenge={referralChallenge}
      refSource={sp.ref || 'friend_share'}
    />
  );
}
