import type { Metadata } from 'next';
import { RunMyBrandApp } from '@/components/RunMyBrandApp';

// Serve `/` directly from Vercel Edge CDN as pre-rendered static HTML for instant global load & 100+ concurrency
export const dynamic = 'force-static';

export const metadata: Metadata = {
  title: 'RUN MY BRAND × JAMMIE — Can Your Brand Outrun AI Slop?',
  description:
    'Pick a brand jar and survive 45 seconds of real brand challenges. Made with Jammie.',
  openGraph: {
    title: 'RUN MY BRAND × JAMMIE — Can Your Brand Outrun AI Slop?',
    images: [{ url: '/api/og?brand=cred&score=4', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'RUN MY BRAND × JAMMIE — Can Your Brand Outrun AI Slop?',
    images: ['/api/og?brand=cred&score=4'],
  },
};

export default function HomePage() {
  return <RunMyBrandApp />;
}
