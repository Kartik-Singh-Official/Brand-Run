import { ImageResponse } from 'next/og';
import { getExecutiveVerdict, getIconicBrand } from '@/data/iconicBrands';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const brandSlug = searchParams.get('brand') || 'cred';
  const brandNameParam = searchParams.get('name');
  const by = (searchParams.get('by') || 'A Founder').slice(0, 24);
  const scoreParam = Number(searchParams.get('score'));
  const score = Number.isFinite(scoreParam) ? Math.min(4, Math.max(0, Math.round(scoreParam))) : 4;

  const iconic = getIconicBrand(brandSlug);
  const brandName = brandNameParam || iconic?.name || brandSlug.toUpperCase();
  const accent = iconic?.accentColor || '#D7192F';
  const verdict = getExecutiveVerdict(score, brandName);

  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#F6F3EC',
          color: '#111114',
          padding: '48px 56px',
          border: '12px solid #111114',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', fontSize: '26px', fontWeight: 800 }}>
            <div style={{ width: '18px', height: '18px', borderRadius: '999px', backgroundColor: '#D7192F' }} />
            <span>BRAND ARCADE × JAMMIE</span>
          </div>
          <div
            style={{
              backgroundColor: '#0B0B0F',
              color: '#10B981',
              padding: '10px 22px',
              borderRadius: '10px',
              fontSize: '22px',
              fontWeight: 700,
              fontFamily: 'monospace',
            }}
          >
            {`CHALLENGE · ${score}/4`}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            backgroundColor: '#0B0B0F',
            color: '#F6F3EC',
            padding: '40px 44px',
            borderRadius: '20px',
            border: '4px solid #111114',
          }}
        >
          <div style={{ fontSize: '24px', color: accent, fontWeight: 700, fontFamily: 'monospace' }}>
            {`${by.toUpperCase()} SCORED ${score}/4 ON ${brandName}`}
          </div>
          <div style={{ fontSize: '56px', fontWeight: 900, lineHeight: 1.05 }}>
            {verdict.title}
          </div>
          <div style={{ fontSize: '26px', color: '#CBD5E1' }}>
            Think you can outrun GENERIC AI SLOP in 25 seconds?
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '22px' }}>
          <span style={{ fontWeight: 700 }}>Tap to start Gate 1 immediately · Zero signup</span>
          <span style={{ fontFamily: 'monospace', color: '#D7192F', fontWeight: 800 }}>
            MADE WITH JAMMIE
          </span>
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
