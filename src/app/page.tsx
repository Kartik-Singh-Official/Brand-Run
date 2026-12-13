import type { Metadata } from 'next';
import { RunMyBrandApp } from '@/components/RunMyBrandApp';

// Serve `/` directly from Vercel Edge CDN as pre-rendered static HTML for instant global load & 100+ concurrency
export const dynamic = 'force-static';

export const metadata: Metadata = {
  title: 'BRAND ARCADE × JAMMIE — Play 6 Iconic Brand Games',
  description:
    'Pick a brand game—Glyph Chase, Statement Zero, Silk Board Rush, Biryani Run, Minimalist Index, Streamverse Escape. Made with Jammie.',
  openGraph: {
    title: 'BRAND ARCADE × JAMMIE — Can Your Brand Outrun AI Slop?',
    images: [{ url: '/api/og?brand=cred&score=4', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'BRAND ARCADE × JAMMIE — Can Your Brand Outrun AI Slop?',
    images: ['/api/og?brand=cred&score=4'],
  },
};

export default function HomePage() {
  return <RunMyBrandApp />;
}
