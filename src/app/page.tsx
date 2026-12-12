import type { Metadata } from 'next';
import { getIconicBrand } from '@/data/iconicBrands';
import { RunMyBrandApp } from '@/components/RunMyBrandApp';

export const dynamic = 'force-dynamic';

type SearchParams = Promise<{
  brand?: string;
  by?: string;
  score?: string;
  mode?: string;
  ref?: string;
}>;

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const sp = await searchParams;
  const brandSlug = sp.brand;
  const by = sp.by;
  const score = sp.score;

  if (brandSlug) {
    const brand = getIconicBrand(brandSlug);
    const title = by
      ? `${by} scored ${score || '4'}/4 on ${brand?.name || brandSlug.toUpperCase()} — Beat it!`
      : `Run ${brand?.name || brandSlug.toUpperCase()} in 25s — RUN MY BRAND × JAMMIE`;
    const ogUrl = `/api/og?brand=${encodeURIComponent(brandSlug)}&by=${encodeURIComponent(
      by || 'A Founder'
    )}&score=${encodeURIComponent(score || '4')}`;

    return {
      title,
      description: 'Survive 4 real brand calls in 25 seconds and outrun GENERIC AI SLOP.',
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

  return {
    title: 'RUN MY BRAND × JAMMIE — Can Your Brand Outrun AI Slop?',
    openGraph: {
      images: [{ url: '/api/og?brand=cred&score=4', width: 1200, height: 630 }],
    },
  };
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  const initialBrand = sp.brand ? getIconicBrand(sp.brand) || null : null;
  const parsedScore = Number(sp.score);
  const referralChallenge =
    sp.by && Number.isFinite(parsedScore)
      ? { by: sp.by.slice(0, 24), score: Math.min(4, Math.max(0, Math.round(parsedScore))) }
      : null;

  const founderMode = sp.mode === 'founder' || sp.ref === 'li_founder';
  const refSource = sp.ref || 'direct';

  return (
    <RunMyBrandApp
      initialBrand={initialBrand}
      referralChallenge={referralChallenge}
      founderMode={founderMode}
      refSource={refSource}
    />
  );
}
