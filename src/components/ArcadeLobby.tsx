'use client';

import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Coffee,
  Croissant,
  Flame,
  FlaskConical,
  Footprints,
  Moon,
  Package,
  Shirt,
  Smartphone,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getJammieWaitlistUrl } from '@/lib/urlCodec';
import {
  ICONIC_BRAND_CARDS,
  SLOT7_ARCHETYPES,
  type BrandCardSummary,
} from '@/data/iconicBrandCards';
import type { ChallengerItem } from '@/app/api/stats/route';
import type { ArchetypeSlug } from '@/lib/caricatureSvg';
import { audioSynth } from '@/lib/audioSynth';
import { readRetentionSnapshot, type RetentionSnapshot } from '@/lib/localBestStorage';
import { BrandSprite } from './ui/ConsolePrimitives';

type JarEyeType = 'wink' | 'hearts' | 'cool' | 'happy' | 'wide' | 'hyped';
type JarPropType = 'phone' | 'creditcard' | 'stopwatch' | 'awning' | 'dropper' | 'clapper';

interface JarVisualConfig {
  label: string;
  lidFill: string;
  jarFill: string;
  jarTopFill: string;
  eyeType: JarEyeType;
  propType: JarPropType;
  plinthClass: string;
}

const JAR_VISUALS: Record<string, JarVisualConfig> = {
  nothing: {
    label: 'NOTHING',
    lidFill: '#E5E7EB',
    jarFill: 'rgba(209, 213, 219, 0.78)',
    jarTopFill: 'rgba(243, 244, 246, 0.85)',
    eyeType: 'wink',
    propType: 'phone',
    plinthClass: 'bg-[#0D0F12] text-[#FFF4E2] font-mono-hud tracking-wider uppercase',
  },
  cred: {
    label: 'CRED',
    lidFill: '#FEF08A',
    jarFill: 'rgba(24, 26, 32, 0.88)',
    jarTopFill: 'rgba(39, 42, 52, 0.92)',
    eyeType: 'hearts',
    propType: 'creditcard',
    plinthClass: 'bg-[#0B0B0F] text-[#FFE07A] font-jammie-body font-extrabold tracking-widest uppercase',
  },
  rapido: {
    label: 'rapido',
    lidFill: '#FEE2E2',
    jarFill: 'rgba(249, 201, 53, 0.86)',
    jarTopFill: 'rgba(253, 224, 71, 0.92)',
    eyeType: 'cool',
    propType: 'stopwatch',
    plinthClass: 'bg-[#FFE07A] text-[#0D0F12] font-jammie-body font-extrabold italic lowercase',
  },
  zomato: {
    label: 'zomato',
    lidFill: '#FFEDD5',
    jarFill: 'rgba(226, 55, 68, 0.86)',
    jarTopFill: 'rgba(244, 63, 94, 0.88)',
    eyeType: 'happy',
    propType: 'awning',
    plinthClass: 'bg-[#D7192F] text-white font-jammie-body font-extrabold italic lowercase',
  },
  minimalist: {
    label: 'Minimalist',
    lidFill: '#DBEAFE',
    jarFill: 'rgba(219, 234, 254, 0.84)',
    jarTopFill: 'rgba(239, 246, 255, 0.92)',
    eyeType: 'wide',
    propType: 'dropper',
    plinthClass: 'bg-white text-[#0D0F12] font-jammie-body font-bold tracking-tight',
  },
  netflix: {
    label: 'NETFLIX',
    lidFill: '#FCE7F3',
    jarFill: 'rgba(24, 24, 27, 0.90)',
    jarTopFill: 'rgba(39, 39, 42, 0.92)',
    eyeType: 'hyped',
    propType: 'clapper',
    plinthClass: 'bg-[#0B0B0F] text-[#FF6B75] font-jammie-display font-black tracking-wider uppercase',
  },
};

function JarEyes({ type }: { type: JarEyeType }) {
  if (type === 'hearts') {
    return (
      <>
        <path
          d="M34 21C34 21 30 18.2 30 15.8C30 14.3 31.2 13.4 32.4 13.4C33.3 13.4 34 14 34 14C34 14 34.7 13.4 35.6 13.4C36.8 13.4 38 14.3 38 15.8C38 18.2 34 21 34 21Z"
          fill="#E63946"
          stroke="#0D0F12"
          strokeWidth="1.3"
        />
        <path
          d="M50 21C50 21 46 18.2 46 15.8C46 14.3 47.2 13.4 48.4 13.4C49.3 13.4 50 14 50 14C50 14 50.7 13.4 51.6 13.4C52.8 13.4 54 14.3 54 15.8C54 18.2 50 21 50 21Z"
          fill="#E63946"
          stroke="#0D0F12"
          strokeWidth="1.3"
        />
      </>
    );
  }
  if (type === 'wink') {
    return (
      <>
        <path d="M30 17.5C32 15 35 15 37 17.5" stroke="#0D0F12" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="49" cy="17.5" r="4.3" fill="#FFFFFF" stroke="#0D0F12" strokeWidth="2" />
        <circle cx="49.5" cy="17.5" r="1.9" fill="#0D0F12" />
      </>
    );
  }
  if (type === 'hyped') {
    return (
      <>
        <path
          d="M31 14.5L36 17.5L31 20.5"
          stroke="#D7192F"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M53 14.5L48 17.5L53 20.5"
          stroke="#D7192F"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    );
  }
  if (type === 'happy') {
    return (
      <>
        <path d="M30 18.5C31.5 15.5 35.5 15.5 37 18.5" stroke="#0D0F12" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M47 18.5C48.5 15.5 52.5 15.5 54 18.5" stroke="#0D0F12" strokeWidth="2.2" strokeLinecap="round" />
      </>
    );
  }
  if (type === 'wide') {
    return (
      <>
        <circle cx="34" cy="17.5" r="5" fill="#FFFFFF" stroke="#0D0F12" strokeWidth="2" />
        <circle cx="34" cy="17.5" r="2.2" fill="#0D0F12" />
        <circle cx="50" cy="17.5" r="5" fill="#FFFFFF" stroke="#0D0F12" strokeWidth="2" />
        <circle cx="50" cy="17.5" r="2.2" fill="#0D0F12" />
      </>
    );
  }
  return (
    <>
      <rect x="28" y="13.5" width="12" height="7.5" rx="2" fill="#0D0F12" />
      <rect x="44" y="13.5" width="12" height="7.5" rx="2" fill="#0D0F12" />
      <line x1="40" y1="16.5" x2="44" y2="16.5" stroke="#0D0F12" strokeWidth="2" />
      <line x1="30" y1="15.5" x2="33" y2="15.5" stroke="#FFFFFF" strokeWidth="1.3" strokeLinecap="round" />
      <line x1="46" y1="15.5" x2="49" y2="15.5" stroke="#FFFFFF" strokeWidth="1.3" strokeLinecap="round" />
    </>
  );
}

function JarProp({ type }: { type: JarPropType }) {
  if (type === 'phone') {
    return (
      <g transform="translate(57, 3) rotate(14)">
        <rect x="0" y="0" width="14" height="22" rx="3" fill="#E5E7EB" stroke="#0D0F12" strokeWidth="2" />
        <rect x="2.5" y="3" width="9" height="14" rx="1.2" fill="#FFFFFF" />
        <circle cx="7" cy="9" r="3" fill="none" stroke="#E63946" strokeWidth="1.2" strokeDasharray="2 1.5" />
        <circle cx="7" cy="19" r="1" fill="#0D0F12" />
      </g>
    );
  }
  if (type === 'creditcard') {
    return (
      <g transform="translate(52, 2) rotate(14)">
        <rect x="0" y="0" width="22" height="15" rx="3" fill="#16181B" stroke="#0D0F12" strokeWidth="2" />
        <rect x="3" y="4.5" width="5.5" height="4" rx="1" fill="#F9C935" />
        <line x1="3" y1="11.5" x2="15" y2="11.5" stroke="#F9C935" strokeWidth="1.6" strokeLinecap="round" />
      </g>
    );
  }
  if (type === 'stopwatch') {
    return (
      <>
        <rect x="37" y="-2" width="10" height="5" rx="1.5" fill="#EF4444" stroke="#0D0F12" strokeWidth="2" />
        <line x1="42" y1="3" x2="42" y2="7" stroke="#0D0F12" strokeWidth="2.2" />
        <g transform="translate(58, 5) rotate(20)">
          <circle cx="7.5" cy="7.5" r="7.5" fill="#F9C935" stroke="#0D0F12" strokeWidth="2" />
          <circle cx="7.5" cy="7.5" r="4.8" fill="#FFFFFF" />
          <path d="M7.5 7.5V4.8M7.5 7.5L10 8.5" stroke="#0D0F12" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      </>
    );
  }
  if (type === 'awning') {
    return (
      <>
        <path
          d="M17 9L22 2H62L67 9Z"
          fill="#FB923C"
          stroke="#0D0F12"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M27 2L25 9M37 2L36 9M47 2L48 9M57 2L59 9" stroke="#FFFFFF" strokeWidth="2.5" />
        <path
          d="M17 9C17 12 22 12 24 9C26 12 31 12 33 9C35 12 40 12 42 9C44 12 49 12 51 9C53 12 58 12 60 9C62 12 67 12 67 9"
          fill="#FB923C"
          stroke="#0D0F12"
          strokeWidth="1.8"
        />
      </>
    );
  }
  if (type === 'dropper') {
    return (
      <g transform="translate(57, 2) rotate(16)">
        <rect x="4" y="0" width="6" height="6" rx="2" fill="#0D0F12" />
        <rect x="2" y="5" width="10" height="3" rx="1" fill="#2563EB" stroke="#0D0F12" strokeWidth="1.6" />
        <rect x="1.5" y="8" width="11" height="13" rx="2.5" fill="#DBEAFE" stroke="#0D0F12" strokeWidth="2" />
        <line x1="4" y1="12" x2="10" y2="12" stroke="#0D0F12" strokeWidth="1.4" strokeLinecap="round" />
      </g>
    );
  }
  return (
    <g transform="translate(50, -3) rotate(12)">
      <rect x="0" y="6" width="22" height="14" rx="2" fill="#EC4899" stroke="#0D0F12" strokeWidth="2" />
      <path d="M0 6L22 1V5L0 10Z" fill="#18181B" stroke="#0D0F12" strokeWidth="1.8" />
      <line x1="5" y1="5" x2="8" y2="9" stroke="#FFFFFF" strokeWidth="2" />
      <line x1="12" y1="3.5" x2="15" y2="7.5" stroke="#FFFFFF" strokeWidth="2" />
    </g>
  );
}

function JarBrandLogo({ slug }: { slug: string }) {
  if (slug === 'nothing') {
    return (
      <>
        <circle
          cx="42"
          cy="68"
          r="14"
          fill="#FFFFFF"
          fillOpacity="0.72"
          stroke="#E63946"
          strokeWidth="2.2"
          strokeDasharray="4 3"
        />
        <g fill="#0D0F12">
          <circle cx="35.5" cy="62" r="1.8" />
          <circle cx="35.5" cy="68" r="1.8" />
          <circle cx="35.5" cy="74" r="1.8" />
          <circle cx="39.8" cy="65" r="1.8" />
          <circle cx="44.2" cy="71" r="1.8" />
          <circle cx="48.5" cy="62" r="1.8" />
          <circle cx="48.5" cy="68" r="1.8" />
          <circle cx="48.5" cy="74" r="1.8" />
        </g>
      </>
    );
  }
  if (slug === 'cred') {
    return (
      <>
        <rect x="28" y="56" width="28" height="24" rx="5" fill="#0D0F12" stroke="#F9C935" strokeWidth="1.8" />
        <rect x="32.5" y="62" width="8.5" height="6.5" rx="1.5" fill="#F9C935" />
        <path
          d="M46 61L49.5 68L46 75"
          stroke="#F9C935"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    );
  }
  if (slug === 'rapido') {
    return (
      <>
        <circle cx="42" cy="68" r="14" fill="#FFFFFF" stroke="#0D0F12" strokeWidth="2.2" />
        <path d="M44 58L36.5 69H42.5L39.5 78L48.5 66H42.5L44 58Z" fill="#0D0F12" />
      </>
    );
  }
  if (slug === 'zomato') {
    return (
      <>
        <rect x="28" y="55" width="28" height="26" rx="6" fill="#FFFFFF" stroke="#0D0F12" strokeWidth="2" />
        <path
          d="M35 62H49L35 74H49"
          stroke="#E23744"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    );
  }
  if (slug === 'minimalist') {
    return (
      <>
        <rect x="29" y="55" width="26" height="26" rx="4" fill="#FFFFFF" stroke="#0D0F12" strokeWidth="2.2" />
        <path
          d="M35 74V62L42 69L49 62V74"
          stroke="#0D0F12"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    );
  }
  return (
    <>
      <rect x="29" y="55" width="26" height="26" rx="4" fill="#0D0F12" stroke="#E50914" strokeWidth="1.8" />
      <path
        d="M35 75V61L49 75V61"
        stroke="#E50914"
        strokeWidth="3.6"
        strokeLinecap="square"
        strokeLinejoin="bevel"
      />
    </>
  );
}

function TransparentBrandJarSvg({
  slug,
  visual,
  idx,
}: {
  slug: string;
  visual: JarVisualConfig;
  idx: number;
}) {
  const delay = idx * 240;

  return (
    <svg viewBox="0 0 84 108" className="w-full h-28 overflow-visible" aria-hidden="true">
      <g className="jar-lid" style={{ animationDelay: `${delay}ms` }}>
        <JarProp type={visual.propType} />
        <rect
          x="20"
          y="7"
          width="44"
          height="17"
          rx="5"
          fill={visual.lidFill}
          stroke="#0D0F12"
          strokeWidth="2.4"
        />
        <line x1="22" y1="11.5" x2="62" y2="11.5" stroke="#0D0F12" strokeWidth="1.2" strokeOpacity="0.22" />
        <JarEyes type={visual.eyeType} />
      </g>

      <rect
        x="22"
        y="30"
        width="40"
        height="7"
        rx="3.5"
        fill="rgba(255,255,255,0.85)"
        stroke="#0D0F12"
        strokeWidth="2.3"
      />

      <rect
        x="15"
        y="36"
        width="54"
        height="66"
        rx="14"
        fill={visual.jarTopFill}
        stroke="#0D0F12"
        strokeWidth="2.6"
      />

      <path
        d="M16.5 47C26 44 35 49 44 46.5C53 44 60 48 67.5 46V88C67.5 95 62 100.5 55 100.5H29C22 100.5 16.5 95 16.5 88V47Z"
        fill={visual.jarFill}
      />

      <JarBrandLogo slug={slug} />

      <path d="M21 44V89" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeOpacity="0.72" />
      <path d="M63 48V70" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.45" />
    </svg>
  );
}

function ArchetypeLucideIcon({ slug }: { slug: ArchetypeSlug }) {
  const cls = 'w-[26px] h-[26px] text-[#B3122A] dark:text-[#FF6B75]';
  switch (slug) {
    case 'coffee-cup':
      return <Coffee className={cls} />;
    case 'dropper-bottle':
      return <FlaskConical className={cls} />;
    case 'sneaker':
      return <Footprints className={cls} />;
    case 'delivery-box':
      return <Package className={cls} />;
    case 'tee-hoodie':
      return <Shirt className={cls} />;
    case 'bakery-box':
      return <Croissant className={cls} />;
    case 'candle-jar':
      return <Flame className={cls} />;
    case 'tech-device':
      return <Smartphone className={cls} />;
    default:
      return <Coffee className={cls} />;
  }
}

export function ArcadeLobby({
  benchmark,
  challengers,
  founderMode,
  onSelectBrand,
  onSelectChallenger,
  onOpenStudio,
  theme = 'light',
  onToggleTheme,
  muted = false,
  onToggleMute,
  onOpenStats,
  onWaitlistClick,
}: {
  benchmark: { ceoRate: number; caughtRate: number; totalCompleted: number; isSample: boolean };
  challengers: ChallengerItem[];
  founderMode: boolean;
  onSelectBrand: (brand: BrandCardSummary) => void;
  onSelectChallenger: (challenger: ChallengerItem) => void;
  onOpenStudio: () => void;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  muted?: boolean;
  onToggleMute?: () => void;
  onOpenStats?: () => void;
  onWaitlistClick?: () => void;
}) {
  const [heroIdx, setHeroIdx] = useState(0);
  const [archetypeIdx, setArchetypeIdx] = useState(0);
  const [retention, setRetention] = useState<RetentionSnapshot | null>(null);

  useEffect(() => {
    setRetention(readRetentionSnapshot());
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      setHeroIdx((prev) => (prev + 1) % ICONIC_BRAND_CARDS.length);
    }, 2600);
    return () => window.clearInterval(id);
  }, []);

  const activeHero = ICONIC_BRAND_CARDS[heroIdx] ?? ICONIC_BRAND_CARDS[0];
  const activeArchetype = SLOT7_ARCHETYPES[archetypeIdx] ?? SLOT7_ARCHETYPES[0];

  const liveChallengers = challengers.filter((c) => !c.isSeededSample);

  const slot7Card = (
    <article className="relative z-10 rounded-[24px] bg-white dark:bg-[#16181B] border-2 border-dashed border-[#B3122A] dark:border-[#FF6B75] p-3 shadow-flash flex flex-col gap-2">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={() => {
            audioSynth.playClick('soft');
            setArchetypeIdx((prev) => (prev + 1) % SLOT7_ARCHETYPES.length);
          }}
          aria-label="Tap to swap jar flavor"
          className="shrink-0 w-14 h-14 rounded-[14px] bg-[#FFF4E2] dark:bg-[#202328] border-2 border-[#0D0F12] dark:border-[#262A2F] flex items-center justify-center hover:scale-105 active:scale-95 transition-transform duration-200 cursor-pointer"
        >
          <ArchetypeLucideIcon slug={activeArchetype.slug} />
        </button>
        <div className="flex flex-col gap-0.5 min-w-0">
          <h3 className="font-jammie-body text-[22px] font-bold leading-tight tracking-[-0.2px] text-[#0D0F12] dark:text-[#F2F3F5] text-balance">
            {founderMode ? 'put your brand next to CRED & NOTHING ' : 'make your own brand '}
            <span className="marker-highlight">in 25s</span>
          </h3>
          <span className="font-mono-hud text-[11px] font-medium tracking-[0.3px] text-[#696F79] dark:text-[#8D939C] truncate">
            {activeArchetype.label} · zero signup
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => {
          audioSynth.playClick('hard');
          onOpenStudio();
        }}
        className="w-full inline-flex items-center justify-center gap-2 px-6 py-2 min-h-[48px] rounded-full bg-[#D7192F] hover:bg-[#9E0F1F] border-2 border-[#0D0F12] dark:border-[#F2F3F5] hard-jam-shadow active:translate-y-0.5 text-white transition-transform duration-100 cursor-pointer"
      >
        <span className="font-jammie-body text-[15px] font-bold leading-[20px]">
          make your own brand →
        </span>
      </button>
    </article>
  );

  const jarRows = [ICONIC_BRAND_CARDS.slice(0, 3), ICONIC_BRAND_CARDS.slice(3, 6)];

  return (
    <div className="flex-1 flex flex-col bg-[#FFF4E2] dark:bg-[#0C0D0F] text-[#0D0F12] dark:text-[#F2F3F5] font-jammie-body relative overflow-x-hidden">
      {/* 1. JAMMIE RED HERO STAGE */}
      <section className="relative bg-[#D7192F] text-white pt-3 pb-7 px-4 overflow-hidden">
        <div
          className="absolute -left-6 top-8 w-24 h-36 rounded-[24px] bg-[#9E0F1F]/45 border border-white/10 jammie-panel-left pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute -right-6 top-10 w-24 h-36 rounded-[24px] bg-[#9E0F1F]/45 border border-white/10 jammie-panel-right pointer-events-none"
          aria-hidden="true"
        />

        {/* Minimal Floating Pill Controls */}
        <header className="relative z-10 flex items-center justify-between gap-2 mb-2">
          <a
            href={getJammieWaitlistUrl(0, 'lobby_top')}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              audioSynth.playWaitlistClick();
              onWaitlistClick?.();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0D7A56] text-white border-2 border-[#0D0F12] shadow-sm hover:brightness-110 transition"
          >
            <span className="w-2 h-2 rounded-full bg-[#FFE07A] shrink-0" aria-hidden="true" />
            <span className="font-mono-hud text-[10.5px] font-extrabold tracking-[0.3px] whitespace-nowrap">
              JAMMIE WAITLIST ↗
            </span>
          </a>

          <div className="flex items-center gap-1.5">
            {onOpenStats && (
              <button
                type="button"
                onClick={() => {
                  audioSynth.playMenu(true);
                  onOpenStats();
                }}
                aria-label="Open live stats"
                className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#FFF4E2] text-[#B3122A] border-2 border-[#0D0F12] active:scale-95 transition-transform duration-100 cursor-pointer"
              >
                <BarChart3 className="w-[17px] h-[17px]" />
              </button>
            )}
            {onToggleTheme && (
              <button
                type="button"
                onClick={() => {
                  audioSynth.playToggle(theme === 'light');
                  onToggleTheme();
                }}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#FFF4E2] text-[#0D0F12] border-2 border-[#0D0F12] active:scale-95 transition-transform duration-100 cursor-pointer"
              >
                {theme === 'dark' ? (
                  <Sun className="w-[18px] h-[18px] text-[#9A5200]" />
                ) : (
                  <Moon className="w-[18px] h-[18px]" />
                )}
              </button>
            )}
            {onToggleMute && (
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'Turn sound ON' : 'Turn sound OFF'}
                className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#FFF4E2] text-[#0D0F12] border-2 border-[#0D0F12] active:scale-95 transition-transform duration-100 cursor-pointer"
              >
                {muted ? (
                  <VolumeX className="w-[18px] h-[18px] text-[#696F79]" />
                ) : (
                  <Volume2 className="w-[18px] h-[18px]" />
                )}
              </button>
            )}
          </div>
        </header>

        {/* Big Bold Headline with Shadowism */}
        <div className="relative z-10 anim-title flex flex-col items-center text-center gap-0.5 mb-2.5">
          <div className="inline-flex items-center gap-2">
            <span className="font-jammie-display text-[36px] leading-[34px] font-black tracking-[-0.25px] text-white title-ink-shadow">
              brand arcade
            </span>
            <span className="font-mono-hud text-[12px] font-bold px-2 py-0.5 rounded-full bg-[#0D0F12] text-[#FFF4E2] border border-[#FFF4E2]/30">
              × jammie
            </span>
          </div>
          <h1 className="font-jammie-display text-[32px] leading-[30px] tracking-[-0.25px] font-black text-white title-ink-shadow text-balance">
            can your brand outrun ai slop?
          </h1>
          <p className="font-jammie-body text-[15px] leading-[22px] text-white/95 text-pretty">
            Pick a jar. Dodge generic AI for 25s.
          </p>
        </div>

        {/* Live Chase Track */}
        <div className="relative z-10 rounded-[24px] bg-[#0B0B0F] border-2 border-[#0D0F12] px-3 py-2 overflow-hidden min-h-[108px] flex flex-col justify-between hard-ink-shadow">
          <svg
            className="hidden dark:block absolute inset-0 w-full h-full pointer-events-none opacity-80"
            viewBox="0 0 340 108"
            aria-hidden="true"
          >
            <circle cx="48" cy="18" r="1.2" fill="#FFF6EC" className="star-twinkle-1" />
            <circle cx="152" cy="14" r="1" fill="#F9C935" className="star-twinkle-2" />
            <circle cx="228" cy="22" r="1.3" fill="#FFF6EC" className="star-twinkle-3" />
            <circle cx="310" cy="16" r="1" fill="#FF6B75" className="star-twinkle-1" />
          </svg>

          <div className="absolute top-4 right-8 w-10 h-0.5 bg-[#FFF4E2]/30 rounded-full anim-streak-1 pointer-events-none" />
          <div className="absolute top-12 right-4 w-8 h-0.5 bg-[#D7192F]/60 rounded-full anim-streak-2 pointer-events-none" />

          <div className="relative flex items-center justify-between h-16">
            <div className="absolute inset-x-0 bottom-1.5 h-1 anim-road opacity-80" />

            {/* Left: Menacing AI Slop Cloud */}
            <div className="relative z-10 flex flex-col items-start">
              <div className="flex gap-1 mb-0.5 anim-buzz">
                <span className="px-1 py-0.5 rounded bg-[#202328] border border-[#D7192F]/40 text-[8px] font-mono-hud text-[#FF6B75]">
                  SYNERGY
                </span>
                <span className="px-1 py-0.5 rounded bg-[#202328] border border-white/10 text-[8px] font-mono-hud text-[#8D939C]">
                  ELEVATE
                </span>
                <span className="px-1 py-0.5 rounded bg-[#202328] border border-purple-400/30 text-[8px] font-mono-hud text-purple-300">
                  10X
                </span>
              </div>
              <div className="anim-slop relative">
                <svg width="82" height="44" viewBox="0 0 92 48" fill="none" aria-label="AI Slop cloud">
                  <circle cx="8" cy="30" r="5" fill="#23272E" stroke="#3E434D" strokeWidth="1.2" />
                  <circle cx="15" cy="35" r="3.5" fill="#1F2229" stroke="#3E434D" strokeWidth="1" />
                  <path
                    d="M24 38C16.268 38 10 31.732 10 24C10 16.82 15.406 10.902 22.374 10.09C25.22 5.246 30.484 2 36.5 2C44.678 2 51.456 8.002 52.63 15.84C54.132 15.3 55.752 15 57.44 15C64.928 15 71 21.072 71 28.56C71 33.77 68.054 38 61.44 38H24Z"
                    fill="#2A2E35"
                    stroke="#5B616E"
                    strokeWidth="1.6"
                  />
                  <path d="M27 17L36 20" stroke="#FF6B75" strokeWidth="2" strokeLinecap="round" />
                  <path d="M51 17L42 20" stroke="#FF6B75" strokeWidth="2" strokeLinecap="round" />
                  <rect x="28" y="20" width="8" height="5" rx="1.2" fill="#FF4D5A" />
                  <rect x="42" y="20" width="8" height="5" rx="1.2" fill="#FF4D5A" />
                  <circle cx="33" cy="22.5" r="1.3" fill="#FFF6EC" />
                  <circle cx="47" cy="22.5" r="1.3" fill="#FFF6EC" />
                  <path
                    d="M29 30L33 27.5L37 30.5L41 27.5L45 30.5L49 28"
                    stroke="#D1D5DB"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M74 16L70 22H75L71 29"
                    stroke="#F9C935"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <rect x="78" y="24" width="3" height="3" fill="#FF6B75" />
                  <rect x="65" y="7" width="3" height="3" fill="#A78BFA" />
                </svg>
              </div>
            </div>

            {/* Center Track Elements */}
            <div className="relative z-10 flex items-center gap-2 self-end mb-2.5">
              <div className="flex flex-col items-center">
                <span className="px-1 rounded bg-[#D7192F]/25 border border-[#D7192F] text-[8px] font-mono-hud text-[#FF6B75] leading-tight">
                  !
                </span>
                <div className="w-0.5 h-2.5 bg-[#D7192F]/70" />
              </div>
              <span className="font-mono-hud text-[11px] text-[#FFE07A] tracking-tighter anim-buzz">
                »»
              </span>
              <div className="w-3.5 h-3.5 rounded-full bg-[#FFE07A] border border-[#0D0F12] flex items-center justify-center shadow-sm">
                <span className="text-[8px] font-mono-hud font-bold text-[#0D0F12]">$</span>
              </div>
            </div>

            {/* Right: Sprinting Hero Mascot */}
            <div className="relative z-10 flex flex-col items-center">
              <div className="flex items-end gap-1">
                <div className="flex items-center gap-0.5 mb-1 opacity-75 anim-buzz">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FFF4E2]/60" />
                  <span className="w-2 h-2 rounded-full bg-[#FFF4E2]/40" />
                </div>
                <div className="anim-sprint w-14 h-14 rounded-full bg-[#FFF4E2] border-2 border-[#F2F3F5] overflow-hidden flex items-center justify-center shadow-md p-1">
                  <BrandSprite
                    slug={activeHero.mascotSlug}
                    emotion="sprint"
                    accentColor={activeHero.accentColor}
                    alt={`${activeHero.name} running mascot`}
                    className="w-full h-full"
                  />
                </div>
              </div>
              <div className="w-9 h-1 rounded-full bg-black/60 blur-[2px] -mt-0.5 ml-3" />
            </div>
          </div>

          <div className="flex items-center justify-between z-10">
            <span className="font-mono-hud text-[10px] text-[#5BD98A]">
              ● LIVE TRACK · {benchmark.ceoRate}% CEO
            </span>
            <span className="font-mono-hud text-[10px] text-[#FFF4E2]/90 tabular-nums">
              {activeHero.name} · {activeHero.shortGameTag}
            </span>
          </div>
        </div>

        {/* Curved cream/dark transition wave */}
        <div className="absolute -bottom-1 left-0 right-0 h-5 bg-[#FFF4E2] dark:bg-[#0C0D0F] rounded-t-[24px] border-t-2 border-[#0D0F12] dark:border-[#262A2F]" />
      </section>

      {/* 2. BRAND-FILLED GLASS JARS ON COMPACT PLATFORMS */}
      <main className="relative flex-1 flex flex-col justify-between gap-3 px-4 pt-1 pb-4 bg-[#FFF4E2] dark:bg-[#0C0D0F] overflow-hidden">
        {/* Dark-Mode Twinkling Stars Sky Layer */}
        <div className="hidden dark:block pointer-events-none absolute inset-0 z-0" aria-hidden="true">
          <svg className="w-full h-full" viewBox="0 0 390 520" preserveAspectRatio="none">
            <path d="M28 42L30 48L36 50L30 52L28 58L26 52L20 50L26 48Z" fill="#FFE07A" className="star-twinkle-1" />
            <path d="M352 68L354 73L359 75L354 77L352 82L350 77L345 75L350 73Z" fill="#FFF6EC" className="star-twinkle-2" />
            <path d="M196 28L197.5 32L201.5 33.5L197.5 35L196 39L194.5 35L190.5 33.5L194.5 32Z" fill="#FFF6EC" className="star-twinkle-3" />
            <path d="M34 252L36 257L41 259L36 261L34 266L32 261L27 259L32 257Z" fill="#FF6B75" className="star-twinkle-2" />
            <path d="M360 310L362 315L367 317L362 319L360 324L358 319L353 317L358 315Z" fill="#FFE07A" className="star-twinkle-1" />
            <circle cx="118" cy="24" r="1.4" fill="#FFF6EC" className="star-twinkle-2" />
            <circle cx="278" cy="40" r="1.6" fill="#FFE07A" className="star-twinkle-1" />
            <circle cx="18" cy="148" r="1.3" fill="#FFF6EC" className="star-twinkle-3" />
            <circle cx="372" cy="186" r="1.5" fill="#FFF6EC" className="star-twinkle-1" />
            <circle cx="144" cy="192" r="1.2" fill="#FFE07A" className="star-twinkle-2" />
            <circle cx="256" cy="212" r="1.3" fill="#FFF6EC" className="star-twinkle-3" />
            <circle cx="22" cy="366" r="1.5" fill="#FFF6EC" className="star-twinkle-1" />
            <circle cx="368" cy="422" r="1.4" fill="#FFE07A" className="star-twinkle-2" />
            <circle cx="92" cy="494" r="1.3" fill="#FFF6EC" className="star-twinkle-3" />
            <circle cx="304" cy="498" r="1.5" fill="#FF6B75" className="star-twinkle-1" />
          </svg>
        </div>

        {/* Founder Mode Top Pin */}
        {founderMode && slot7Card}

        {/* Live Indie Challengers (shown cleanly when custom brands exist) */}
        {liveChallengers.length > 0 && (
          <div className="relative z-10 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {liveChallengers.slice(0, 6).map((item) => (
              <button
                key={item.slug}
                type="button"
                onClick={() => {
                  audioSynth.playSelectCard(false);
                  onSelectChallenger(item);
                }}
                className="shrink-0 bg-white dark:bg-[#16181B] border border-[#0D0F12] dark:border-[#262A2F] rounded-full px-2.5 py-1 flex items-center gap-1.5 shadow-sm active:scale-95 transition-transform"
              >
                <BrandSprite
                  slug={(item.mascotBody as ArchetypeSlug) || 'coffee-cup'}
                  accentColor={item.accentColor}
                  alt={item.brandName}
                  className="w-4 h-4"
                />
                <span className="font-mono-hud text-[10px] font-bold whitespace-nowrap">
                  {item.brandName}
                </span>
              </button>
            ))}
          </div>
        )}

        <section className="relative z-10 flex flex-col gap-1">
          <div className="relative z-20 flex items-center justify-between gap-2">
            <h2 className="font-jammie-body text-[22px] leading-[28px] font-bold tracking-[-0.2px] text-[#0D0F12] dark:text-[#F2F3F5]">
              tap a jar to play
            </h2>
            <span className="px-2 py-0.5 rounded-full bg-white dark:bg-[#16181B] border border-[#0D0F12] dark:border-[#262A2F] font-mono-hud text-[11px] font-medium tracking-[0.3px] text-[#B3122A] dark:text-[#FF6B75]">
              {retention && retention.totalRuns > 0
                ? `${retention.masteredSlugs.length}/6 CEO · 🔥 ${retention.streakDays}D`
                : '1-tap · 25s'}
            </span>
          </div>

          {/* 2-Shelf Open Jar Stage */}
          <div className="flex flex-col gap-2 pt-3">
            {jarRows.map((row, rowIdx) => (
              <div key={rowIdx} className="relative pt-1">
                <div className="pointer-events-none absolute inset-x-0 bottom-[26px] border-b-2 border-dotted border-[#0D0F12]/55 dark:border-[#262A2F]" />
                <div className="relative z-10 grid grid-cols-3 gap-x-2 items-end">
                  {row.map((brand, i) => {
                    const idx = rowIdx * 3 + i;
                    const visual = JAR_VISUALS[brand.slug] ?? JAR_VISUALS.nothing;
                    const isDailyPick =
                      Boolean(retention) &&
                      retention!.todaySlug === brand.slug &&
                      !retention!.todayCompleted;
                    const best4 = retention?.scoresBySlug[brand.slug] ?? 0;
                    return (
                      <button
                        key={brand.slug}
                        type="button"
                        onClick={() => {
                          setHeroIdx(idx);
                          audioSynth.playSelectCard(true);
                          onSelectBrand(brand);
                        }}
                        className="relative jar-stage-btn flex flex-col items-center justify-end cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D7192F]"
                      >
                        {isDailyPick ? (
                          <span className="absolute -top-1 right-1 z-20 px-1.5 py-0.5 rounded-full bg-[#FFE07A] text-[#0D0F12] border border-[#0D0F12] font-mono-hud text-[9px] font-extrabold shadow-xs">
                            TODAY
                          </span>
                        ) : best4 >= 4 ? (
                          <span className="absolute -top-1 right-1 z-20 px-1.5 py-0.5 rounded-full bg-[#D4AF37] text-[#0D0F12] border border-[#0D0F12] font-mono-hud text-[9px] font-extrabold shadow-xs">
                            CEO ★
                          </span>
                        ) : best4 >= 3 ? (
                          <span className="absolute -top-1 right-1 z-20 px-1.5 py-0.5 rounded-full bg-[#A7F3D0] text-[#064E3B] border border-[#0D0F12] font-mono-hud text-[9px] font-extrabold shadow-xs">
                            {best4}/4
                          </span>
                        ) : null}
                        <div
                          className="jar-groove w-full flex items-center justify-center"
                          style={{ animationDelay: `${idx * 240}ms` }}
                        >
                          <TransparentBrandJarSvg slug={brand.slug} visual={visual} idx={idx} />
                        </div>

                        <div
                          className="jar-shadow w-12 h-1 rounded-full bg-[#0D0F12]/35 dark:bg-black/60 -mt-1"
                          style={{ animationDelay: `${idx * 240}ms` }}
                        />

                        <div
                          className={`w-11/12 mx-auto py-1 px-1 rounded-b-[12px] border-2 border-t-0 border-[#0D0F12] dark:border-[#262A2F] text-center shadow-sm ${visual.plinthClass}`}
                        >
                          <div className="text-[12.5px] font-bold leading-tight truncate">{visual.label}</div>
                          <div className="font-mono-hud text-[7.5px] font-extrabold tracking-wide opacity-80 leading-tight truncate uppercase">
                            {brand.shortGameTag}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 3. MAKE YOUR OWN BRAND */}
        {!founderMode && <section>{slot7Card}</section>}

        {/* Jammie Waitlist Footer CTA */}
        <footer className="relative z-10 pt-1 text-center">
          <a
            href={getJammieWaitlistUrl(0, 'lobby_footer')}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              audioSynth.playWaitlistClick();
              onWaitlistClick?.();
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0D7A56] text-white border-2 border-[#0D0F12] font-mono-hud text-[11px] font-extrabold tracking-wide shadow-[0_3px_0_#0D0F12] active:translate-y-0.5 transition"
          >
            <span>MADE WITH JAMMIE · JOIN WAITLIST ↗</span>
          </a>
        </footer>
      </main>
    </div>
  );
}
