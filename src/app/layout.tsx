import type { Metadata, Viewport } from 'next';
import {
  Baloo_2,
  Hanken_Grotesk,
  Instrument_Serif,
  JetBrains_Mono,
  Plus_Jakarta_Sans,
  Sofia_Sans_Extra_Condensed,
  Syne,
} from 'next/font/google';
import { Toaster } from 'sonner';
import './globals.css';

const syne = Syne({
  subsets: ['latin'],
  weight: ['700', '800'],
  preload: false,
  variable: '--font-syne',
});

const instrumentSerif = Instrument_Serif({
  subsets: ['latin'],
  weight: ['400'],
  style: ['normal', 'italic'],
  preload: false,
  variable: '--font-serif',
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  preload: false,
  variable: '--font-jakarta',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['500', '700'],
  variable: '--font-mono',
});

const hankenGrotesk = Hanken_Grotesk({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-hanken',
});

const sofiaExtraCondensed = Sofia_Sans_Extra_Condensed({
  subsets: ['latin'],
  weight: ['800', '900'],
  variable: '--font-sofia',
});

const baloo2 = Baloo_2({
  subsets: ['latin'],
  weight: ['600', '800'],
  preload: false,
  variable: '--font-baloo',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#F6F3EC',
};

function resolveMetadataBase(): URL {
  const raw =
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : 'http://localhost:3000');
  try {
    return new URL(raw);
  } catch {
    return new URL('https://brand-arcade-official.vercel.app');
  }
}

export const metadata: Metadata = {
  metadataBase: resolveMetadataBase(),
  title: 'BRAND ARCADE × JAMMIE — Play 6 Iconic Brand Games',
  description:
    'Play bespoke brand arcade games for Nothing, CRED, Rapido, Zomato, Minimalist & Netflix—or put your own brand on the track. Made with Jammie.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${syne.variable} ${instrumentSerif.variable} ${plusJakarta.variable} ${jetbrainsMono.variable} ${hankenGrotesk.variable} ${sofiaExtraCondensed.variable} ${baloo2.variable}`}
    >
      <body className="antialiased" suppressHydrationWarning>
        {children}
        <Toaster richColors position="top-center" />
      </body>
    </html>
  );
}
