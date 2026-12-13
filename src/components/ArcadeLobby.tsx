'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Coffee,
  Croissant,
  Dices,
  Flame,
  FlaskConical,
  Footprints,
  Moon,
  Music2,
  Package,
  Play,
  Shirt,
  Smartphone,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import type { ChallengerItem } from '@/app/api/stats/route';
import {
  ICONIC_BRAND_CARDS,
  SLOT7_ARCHETYPES,
  type BrandCardSummary,
} from '@/data/iconicBrandCards';
import type { ArchetypeSlug } from '@/lib/caricatureSvg';
import { audioSynth } from '@/lib/audioSynth';
import { bgmManager } from '@/lib/bgmManager';
import { voiceManager, type VoiceKey } from '@/lib/voiceManager';
import { readRetentionSnapshot, type RetentionSnapshot } from '@/lib/localBestStorage';
import { getJammieWaitlistUrl } from '@/lib/urlCodec';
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
}

interface FeaturedGameMeta {
  headline: string;
  subline: string;
  topScoreHook: string;
  rewardHook: string;
  teaserPrompt: string;
  basePlayingCount: number;
  voicePrompt: VoiceKey;
}

const JAR_VISUALS: Record<string, JarVisualConfig> = {
  nothing: {
    label: 'NOTHING',
    lidFill: '#E5E7EB',
    jarFill: 'rgba(209, 213, 219, 0.80)',
    jarTopFill: 'rgba(243, 244, 246, 0.88)',
    eyeType: 'wink',
    propType: 'phone',
  },
  cred: {
    label: 'CRED',
    lidFill: '#FEF08A',
    jarFill: 'rgba(24, 26, 32, 0.90)',
    jarTopFill: 'rgba(39, 42, 52, 0.94)',
    eyeType: 'hearts',
    propType: 'creditcard',
  },
  rapido: {
    label: 'rapido',
    lidFill: '#FEE2E2',
    jarFill: 'rgba(249, 201, 53, 0.88)',
    jarTopFill: 'rgba(253, 224, 71, 0.94)',
    eyeType: 'cool',
    propType: 'stopwatch',
  },
  zomato: {
    label: 'zomato',
    lidFill: '#FFEDD5',
    jarFill: 'rgba(226, 55, 68, 0.88)',
    jarTopFill: 'rgba(244, 63, 94, 0.90)',
    eyeType: 'happy',
    propType: 'awning',
  },
  minimalist: {
    label: 'Minimalist',
    lidFill: '#DBEAFE',
    jarFill: 'rgba(219, 234, 254, 0.86)',
    jarTopFill: 'rgba(239, 246, 255, 0.94)',
    eyeType: 'wide',
    propType: 'dropper',
  },
  netflix: {
    label: 'NETFLIX',
    lidFill: '#FCE7F3',
    jarFill: 'rgba(24, 24, 27, 0.92)',
    jarTopFill: 'rgba(39, 39, 42, 0.94)',
    eyeType: 'hyped',
    propType: 'clapper',
  },
};

const FEATURED_GAME_META: Record<string, FeaturedGameMeta> = {
  nothing: {
    headline: 'Outsmart rivals in the Glyph maze',
    subline: 'NOTHING · MAZE CHASE · 45S',
    topScoreHook: 'Top score today: 2,140. Beat it.',
    rewardHook: 'Unlock Glyph collector sticker + 9:16 founder card',
    teaserPrompt: 'Apple & Samsung cut off your route. Grab all 4 transparent signals.',
    basePlayingCount: 11200,
    voicePrompt: 'get-ready',
  },
  cred: {
    headline: 'Bring a chaotic statement to ₹0',
    subline: 'CRED · FINANCIAL SIM · 55S',
    topScoreHook: 'Top score today: ₹0 ZEROED. Beat it.',
    rewardHook: 'Spot hidden auto-debits & unlock Vault Keeper card',
    teaserPrompt: '₹42,000 balance, ₹18,500 due, suspicious subs lurking. Sort fast.',
    basePlayingCount: 13800,
    voicePrompt: 'alright',
  },
  rapido: {
    headline: 'Dodge 6PM Outer Ring traffic jams',
    subline: 'RAPIDO · 45S RUNNER',
    topScoreHook: 'Top score today: 1,960. Beat it.',
    rewardHook: 'Beat Silk Board gridlock & claim 4/4 CEO sticker',
    teaserPrompt: '3 lanes, surging scooters & AI Slop fog. Keep captain speed steady.',
    basePlayingCount: 9400,
    voicePrompt: 'good-luck',
  },
  zomato: {
    headline: 'Deliver hot biryani before 2AM',
    subline: 'ZOMATO · 1-TAP HANDI RUN',
    topScoreHook: 'Top score today: 2,340. Beat it.',
    rewardHook: 'Keep the handi 100% intact for a legendary 9:16 verdict',
    teaserPrompt: 'Monsoon gusts + midnight speed bumps ahead. Swipe cleanly to balance.',
    basePlayingCount: 14900,
    voicePrompt: 'great',
  },
  minimalist: {
    headline: 'Discover the science of you',
    subline: 'MINIMALIST · INDEX · 45S',
    topScoreHook: '4,820 formulation profiles mapped today',
    rewardHook: 'Reveal your skincare personality & collector lab sticker',
    teaserPrompt: '8 fast preference choices map your formulation temperament.',
    basePlayingCount: 8600,
    voicePrompt: 'get-ready',
  },
  netflix: {
    headline: 'Grab culture pulses before rivals close in',
    subline: 'NETFLIX · STREAMVERSE MAZE',
    topScoreHook: 'Top score today: 2,290. Beat it.',
    rewardHook: 'Outrun rival streamers across 4 premiere chambers',
    teaserPrompt: 'Collect all 4 India Remix tokens before Prime & Hotstar box you in.',
    basePlayingCount: 12700,
    voicePrompt: 'you-got-it',
  },
};

function JarEyes({ type }: { type: JarEyeType }) {
  if (type === 'hearts') {
    return (
      <g className="jar-eyes">
        <path
          d="M34 21C34 21 30 18.2 30 15.8C30 14.3 31.2 13.4 32.4 13.4C33.3 13.4 34 14 34 14C34 14 34.7 13.4 35.6 13.4C36.8 13.4 38 14.3 38 15.8C38 18.2 34 21 34 21Z"
          fill="#E63946"
          stroke="#14110F"
          strokeWidth="1.3"
        />
        <path
          d="M50 21C50 21 46 18.2 46 15.8C46 14.3 47.2 13.4 48.4 13.4C49.3 13.4 50 14 50 14C50 14 50.7 13.4 51.6 13.4C52.8 13.4 54 14.3 54 15.8C54 18.2 50 21 50 21Z"
          fill="#E63946"
          stroke="#14110F"
          strokeWidth="1.3"
        />
      </g>
    );
  }
  if (type === 'wink') {
    return (
      <g className="jar-eyes">
        <path d="M30 17.5C32 15 35 15 37 17.5" stroke="#14110F" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="49" cy="17.5" r="4.3" fill="#FFFFFF" stroke="#14110F" strokeWidth="2" />
        <circle cx="49.5" cy="17.5" r="1.9" fill="#14110F" />
      </g>
    );
  }
  if (type === 'hyped') {
    return (
      <g className="jar-eyes">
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
      </g>
    );
  }
  if (type === 'happy') {
    return (
      <g className="jar-eyes">
        <path d="M30 18.5C31.5 15.5 35.5 15.5 37 18.5" stroke="#14110F" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M47 18.5C48.5 15.5 52.5 15.5 54 18.5" stroke="#14110F" strokeWidth="2.2" strokeLinecap="round" />
      </g>
    );
  }
  if (type === 'wide') {
    return (
      <g className="jar-eyes">
        <circle cx="34" cy="17.5" r="5" fill="#FFFFFF" stroke="#14110F" strokeWidth="2" />
        <circle cx="34" cy="17.5" r="2.2" fill="#14110F" />
        <circle cx="50" cy="17.5" r="5" fill="#FFFFFF" stroke="#14110F" strokeWidth="2" />
        <circle cx="50" cy="17.5" r="2.2" fill="#14110F" />
      </g>
    );
  }
  return (
    <g className="jar-eyes">
      <rect x="28" y="13.5" width="12" height="7.5" rx="2" fill="#14110F" />
      <rect x="44" y="13.5" width="12" height="7.5" rx="2" fill="#14110F" />
      <line x1="40" y1="16.5" x2="44" y2="16.5" stroke="#14110F" strokeWidth="2" />
      <line x1="30" y1="15.5" x2="33" y2="15.5" stroke="#FFFFFF" strokeWidth="1.3" strokeLinecap="round" />
      <line x1="46" y1="15.5" x2="49" y2="15.5" stroke="#FFFFFF" strokeWidth="1.3" strokeLinecap="round" />
    </g>
  );
}

function JarProp({ type }: { type: JarPropType }) {
  if (type === 'phone') {
    return (
      <g transform="translate(57, 3) rotate(14)">
        <rect x="0" y="0" width="14" height="22" rx="3" fill="#E5E7EB" stroke="#14110F" strokeWidth="2" />
        <rect x="2.5" y="3" width="9" height="14" rx="1.2" fill="#FFFFFF" />
        <circle cx="7" cy="9" r="3" fill="none" stroke="#E63946" strokeWidth="1.2" strokeDasharray="2 1.5" />
        <circle cx="7" cy="19" r="1" fill="#14110F" />
      </g>
    );
  }
  if (type === 'creditcard') {
    return (
      <g transform="translate(52, 2) rotate(14)">
        <rect x="0" y="0" width="22" height="15" rx="3" fill="#16181B" stroke="#14110F" strokeWidth="2" />
        <rect x="3" y="4.5" width="5.5" height="4" rx="1" fill="#FFD64A" />
        <line x1="3" y1="11.5" x2="15" y2="11.5" stroke="#FFD64A" strokeWidth="1.6" strokeLinecap="round" />
      </g>
    );
  }
  if (type === 'stopwatch') {
    return (
      <>
        <rect x="37" y="-2" width="10" height="5" rx="1.5" fill="#EF4444" stroke="#14110F" strokeWidth="2" />
        <line x1="42" y1="3" x2="42" y2="7" stroke="#14110F" strokeWidth="2.2" />
        <g transform="translate(58, 5) rotate(20)">
          <circle cx="7.5" cy="7.5" r="7.5" fill="#FFD64A" stroke="#14110F" strokeWidth="2" />
          <circle cx="7.5" cy="7.5" r="4.8" fill="#FFFFFF" />
          <path d="M7.5 7.5V4.8M7.5 7.5L10 8.5" stroke="#14110F" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      </>
    );
  }
  if (type === 'awning') {
    return (
      <>
        <path d="M17 9L22 2H62L67 9Z" fill="#FB923C" stroke="#14110F" strokeWidth="2" strokeLinejoin="round" />
        <path d="M27 2L25 9M37 2L36 9M47 2L48 9M57 2L59 9" stroke="#FFFFFF" strokeWidth="2.5" />
        <path
          d="M17 9C17 12 22 12 24 9C26 12 31 12 33 9C35 12 40 12 42 9C44 12 49 12 51 9C53 12 58 12 60 9C62 12 67 12 67 9"
          fill="#FB923C"
          stroke="#14110F"
          strokeWidth="1.8"
        />
      </>
    );
  }
  if (type === 'dropper') {
    return (
      <g transform="translate(57, 2) rotate(16)">
        <rect x="4" y="0" width="6" height="6" rx="2" fill="#14110F" />
        <rect x="2" y="5" width="10" height="3" rx="1" fill="#2563EB" stroke="#14110F" strokeWidth="1.6" />
        <rect x="1.5" y="8" width="11" height="13" rx="2.5" fill="#DBEAFE" stroke="#14110F" strokeWidth="2" />
        <line x1="4" y1="12" x2="10" y2="12" stroke="#14110F" strokeWidth="1.4" strokeLinecap="round" />
      </g>
    );
  }
  return (
    <g transform="translate(50, -3) rotate(12)">
      <rect x="0" y="6" width="22" height="14" rx="2" fill="#EC4899" stroke="#14110F" strokeWidth="2" />
      <path d="M0 6L22 1V5L0 10Z" fill="#18181B" stroke="#14110F" strokeWidth="1.8" />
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
          fillOpacity="0.78"
          stroke="#E63946"
          strokeWidth="2.2"
          strokeDasharray="4 3"
        />
        <g fill="#14110F">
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
        <rect x="28" y="56" width="28" height="24" rx="5" fill="#14110F" stroke="#FFD64A" strokeWidth="1.8" />
        <rect x="32.5" y="62" width="8.5" height="6.5" rx="1.5" fill="#FFD64A" />
        <path
          d="M46 61L49.5 68L46 75"
          stroke="#FFD64A"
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
        <circle cx="42" cy="68" r="14" fill="#FFFFFF" stroke="#14110F" strokeWidth="2.2" />
        <path d="M44 58L36.5 69H42.5L39.5 78L48.5 66H42.5L44 58Z" fill="#14110F" />
      </>
    );
  }
  if (slug === 'zomato') {
    return (
      <>
        <rect x="28" y="55" width="28" height="26" rx="6" fill="#FFFFFF" stroke="#14110F" strokeWidth="2" />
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
        <rect x="29" y="55" width="26" height="26" rx="4" fill="#FFFFFF" stroke="#14110F" strokeWidth="2.2" />
        <path
          d="M35 74V62L42 69L49 62V74"
          stroke="#14110F"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    );
  }
  return (
    <>
      <rect x="29" y="55" width="26" height="26" rx="4" fill="#14110F" stroke="#E50914" strokeWidth="1.8" />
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
    <svg viewBox="0 0 84 108" className="jar-wobble w-full h-[90px] sm:h-[104px] overflow-visible" style={{ animationDelay: `${delay}ms` }} aria-hidden="true">
      <g className="jar-lid-anim" style={{ animationDelay: `${delay}ms` }}>
        <JarProp type={visual.propType} />
        <rect x="20" y="7" width="44" height="17" rx="5" fill={visual.lidFill} stroke="#14110F" strokeWidth="2.4" />
        <line x1="22" y1="11.5" x2="62" y2="11.5" stroke="#14110F" strokeWidth="1.2" strokeOpacity="0.22" />
        <JarEyes type={visual.eyeType} />
      </g>

      <rect
        x="22"
        y="30"
        width="40"
        height="7"
        rx="3.5"
        fill="rgba(255,255,255,0.88)"
        stroke="#14110F"
        strokeWidth="2.3"
      />

      <rect
        x="15"
        y="36"
        width="54"
        height="66"
        rx="14"
        fill={visual.jarTopFill}
        stroke="#14110F"
        strokeWidth="2.6"
      />

      <path
        className="jar-liquid"
        style={{ animationDelay: `${delay}ms` }}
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
  const cls = 'w-[22px] h-[22px] text-[#C8333A] dark:text-[#FFD64A]';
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

export interface ArcadeLobbyProps {
  benchmark: {
    ceoRate: number;
    caughtRate: number;
    totalCompleted: number;
    isSample: boolean;
  };
  challengers: ChallengerItem[];
  founderMode?: boolean;
  onSelectBrand: (brand: BrandCardSummary) => void;
  onSelectChallenger: (item: ChallengerItem) => void;
  onOpenStudio: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  muted: boolean;
  onToggleMute: () => void;
  masterVolume: number;
  onChangeMasterVolume: (vol: number) => void;
  musicEnabled: boolean;
  onToggleMusic: () => void;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
  voiceVolume: number;
  onChangeVoiceVolume: (vol: number) => void;
  onOpenStats: () => void;
  onWaitlistClick: () => void;
}

export function ArcadeLobby({
  benchmark,
  challengers,
  founderMode = false,
  onSelectBrand,
  onSelectChallenger,
  onOpenStudio,
  theme,
  onToggleTheme,
  muted,
  onToggleMute,
  masterVolume,
  onChangeMasterVolume,
  musicEnabled,
  onToggleMusic,
  voiceEnabled,
  onToggleVoice,
  voiceVolume,
  onChangeVoiceVolume,
  onOpenStats,
  onWaitlistClick,
}: ArcadeLobbyProps) {
  const [selectedSlug, setSelectedSlug] = useState<string>('zomato');
  const [autoProgress, setAutoProgress] = useState(0);
  const [archetypeIdx, setArchetypeIdx] = useState(0);
  const [mixerOpen, setMixerOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewSecs, setPreviewSecs] = useState(10);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [retention, setRetention] = useState<RetentionSnapshot>({
    streakDays: 0,
    todaySlug: 'zomato',
    todayCompleted: false,
    masteredSlugs: [],
    scoresBySlug: {},
    totalRuns: 0,
  });
  const [playingCounts, setPlayingCounts] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    for (const card of ICONIC_BRAND_CARDS) {
      map[card.slug] = FEATURED_GAME_META[card.slug]?.basePlayingCount ?? 10000;
    }
    return map;
  });

  const audioAwakenedRef = useRef(false);
  const touchStartXRef = useRef<number | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const featuredSectionRef = useRef<HTMLElement | null>(null);

  const selectedBrand =
    ICONIC_BRAND_CARDS.find((b) => b.slug === selectedSlug) ?? ICONIC_BRAND_CARDS[3] ?? ICONIC_BRAND_CARDS[0];
  const featuredMeta = FEATURED_GAME_META[selectedBrand.slug] ?? FEATURED_GAME_META.zomato;
  const activeArchetype = SLOT7_ARCHETYPES[archetypeIdx % SLOT7_ARCHETYPES.length];

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMsg(null);
      toastTimerRef.current = null;
    }, 2600);
  }, []);

  // Synchronize lobby WebAudio SFX, Coqui Voice & ZzFXM BGM cleanly on genuine user gesture
  const awakenLobbyAudio = useCallback(
    (forceMusic = false) => {
      audioSynth.unlock();
      voiceManager.unlock();
      if (!audioAwakenedRef.current) {
        audioAwakenedRef.current = true;
      }
      if ((forceMusic || musicEnabled) && !muted && masterVolume > 0) {
        bgmManager.syncMasterAudio(muted, masterVolume);
        bgmManager.setMode('cruise');
        void bgmManager.start();
      }
    },
    [masterVolume, musicEnabled, muted]
  );

  useEffect(() => {
    setRetention(readRetentionSnapshot());
  }, []);

  useEffect(() => {
    const archTimer = window.setInterval(() => {
      setArchetypeIdx((n) => (n + 1) % SLOT7_ARCHETYPES.length);
    }, 2400);
    return () => window.clearInterval(archTimer);
  }, []);

  // Live-ticking concurrent player counter on Featured Card
  useEffect(() => {
    const t = window.setInterval(() => {
      setPlayingCounts((prev) => {
        const cur = prev[selectedSlug] ?? 11000;
        const delta = Math.floor(Math.random() * 21) - 8;
        return {
          ...prev,
          [selectedSlug]: Math.max(1200, cur + delta),
        };
      });
    }, 2800);
    return () => window.clearInterval(t);
  }, [selectedSlug]);

  // Auto-advance featured card carousel unless user has mixer/preview open
  useEffect(() => {
    if (previewOpen || mixerOpen) return;
    const t = window.setInterval(() => {
      setAutoProgress((prev) => {
        if (prev + 2 >= 100) {
          const curIdx = ICONIC_BRAND_CARDS.findIndex((b) => b.slug === selectedSlug);
          const nextBrand = ICONIC_BRAND_CARDS[(curIdx + 1) % ICONIC_BRAND_CARDS.length];
          if (nextBrand) setSelectedSlug(nextBrand.slug);
          return 0;
        }
        return prev + 2;
      });
    }, 110);
    return () => window.clearInterval(t);
  }, [mixerOpen, previewOpen, selectedSlug]);

  // 10s interactive preview countdown timer
  useEffect(() => {
    if (!previewOpen) return;
    const t = window.setInterval(() => {
      setPreviewSecs((s) => {
        if (s <= 1) {
          setPreviewOpen(false);
          return 10;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [previewOpen]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handleSelectJar = (brand: BrandCardSummary, allowSecondTapLaunch = true) => {
    awakenLobbyAudio();

    if (allowSecondTapLaunch && selectedSlug === brand.slug) {
      audioSynth.playRunStart();
      onSelectBrand(brand);
      return;
    }

    setSelectedSlug(brand.slug);
    setAutoProgress(0);
    setPreviewOpen(false);
    audioSynth.playSelectCard(true);
    const meta = FEATURED_GAME_META[brand.slug];
    if (meta) {
      voiceManager.play(meta.voicePrompt, { priority: 1, cooldownMs: 1100, delayMs: 60 });
    }
  };

  const handleLaunchFeatured = () => {
    awakenLobbyAudio();
    audioSynth.playRunStart();
    onSelectBrand(selectedBrand);
  };

  const handleSurpriseMe = () => {
    awakenLobbyAudio();
    audioSynth.playDiceRoll();
    const candidates = ICONIC_BRAND_CARDS.filter((b) => b.slug !== selectedSlug);
    const pick = candidates[Math.floor(Math.random() * candidates.length)] ?? ICONIC_BRAND_CARDS[0];
    setSelectedSlug(pick.slug);
    setAutoProgress(0);
    setPreviewOpen(false);
    window.setTimeout(() => {
      audioSynth.playSelectCard(true);
      voiceManager.play('good-luck', { priority: 2, cooldownMs: 650 });
    }, 110);
    showToast(`Surprise! ${pick.name} · ${pick.gameTitle}`);
    featuredSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const handleTogglePreview = () => {
    awakenLobbyAudio(true);
    if (!previewOpen) {
      setPreviewSecs(10);
      setPreviewOpen(true);
      audioSynth.playBriefEnter();
      voiceManager.play('get-ready', { priority: 2, cooldownMs: 700, delayMs: 70 });
      showToast(`10s preview: ${selectedBrand.gameTitle}`);
    } else {
      setPreviewOpen(false);
      audioSynth.playClick('soft');
    }
  };

  const handleOpenBuilder = () => {
    awakenLobbyAudio();
    audioSynth.playStudioScanStart();
    voiceManager.play('you-got-it', { priority: 2, cooldownMs: 500 });
    onOpenStudio();
  };

  const tickerItems = [
    'LIVE ARCADE',
    ...ICONIC_BRAND_CARDS.map((b) => `${b.name} · ${b.gameTitle}`),
    benchmark.isSample
      ? '45–60S BRAND CHALLENGES · COLLECTOR STICKERS'
      : `${benchmark.totalCompleted.toLocaleString()} RUNS LOGGED · ${benchmark.ceoRate}% CEO PASS`,
  ];

  const personalBest4 = retention.scoresBySlug[selectedBrand.slug];
  const liveKCount = ((playingCounts[selectedBrand.slug] ?? 12000) / 1000).toFixed(1);

  return (
    <div
      onPointerDownCapture={() => {
        if (!audioAwakenedRef.current) {
          awakenLobbyAudio();
        }
      }}
      className="min-h-dvh w-full bg-[#FFF3DC] text-[#14110F] dark:bg-[#1E1714] dark:text-[#FFF3DC] transition-colors relative"
    >
      {/* 1. CRIMSON ARCADE HERO BANNER */}
      <header className="relative bg-[#C8333A] dark:bg-[#9B1C23] text-[#FFF3DC] overflow-visible">
        {/* Top Utility Navigation */}
        <div className="relative z-20 flex items-center justify-between gap-2 px-4 pt-3.5 pb-1.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="font-jammie-display font-black tracking-tight text-[19px] leading-none text-[#FFF3DC] truncate">
              BRAND ARCADE
            </span>
            <a
              href={getJammieWaitlistUrl(0, 'lobby_top')}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                awakenLobbyAudio();
                audioSynth.playWaitlistClick();
                onWaitlistClick();
              }}
              className="focus-ring pressable shrink-0 inline-flex items-center gap-0.5 rounded-full bg-[#14110F] text-[#FFD64A] border-[1.5px] border-[#FFD64A]/65 px-2 py-0.5 text-[10px] font-mono-hud font-bold uppercase tracking-wider"
              title="Join Jammie Waitlist"
            >
              <span>× JAMMIE</span>
              <ArrowUpRight className="w-2.5 h-2.5" />
            </a>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                audioSynth.unlock();
                onToggleMute();
              }}
              aria-pressed={muted}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className="focus-ring pressable w-8 h-8 rounded-full bg-[#14110F]/35 hover:bg-[#14110F]/55 text-[#FFF3DC] border border-[#FFF3DC]/30 flex items-center justify-center relative cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4 text-[#FFD64A]" /> : <Volume2 className="w-4 h-4" />}
              {!muted && (
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#3DDC84] border border-[#14110F]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                awakenLobbyAudio();
                const next = !mixerOpen;
                audioSynth.playMenu(next);
                setMixerOpen(next);
              }}
              aria-expanded={mixerOpen}
              aria-label="Open Music & Voice Mixer"
              className="focus-ring pressable w-8 h-8 rounded-full bg-[#14110F]/35 hover:bg-[#14110F]/55 text-[#FFF3DC] border border-[#FFF3DC]/30 flex items-center justify-center relative cursor-pointer"
            >
              <Music2 className="w-4 h-4" />
              {(musicEnabled || voiceEnabled) && !muted && (
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#FFD64A] border border-[#14110F]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                awakenLobbyAudio();
                audioSynth.playMenu(true);
                onOpenStats();
              }}
              aria-label="Open Live Arcade Metrics"
              className="focus-ring pressable w-8 h-8 rounded-full bg-[#14110F]/35 hover:bg-[#14110F]/55 text-[#FFF3DC] border border-[#FFF3DC]/30 flex items-center justify-center cursor-pointer"
            >
              <BarChart3 className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                awakenLobbyAudio();
                audioSynth.playClick('soft');
                onToggleTheme();
              }}
              aria-pressed={theme === 'dark'}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="focus-ring pressable w-8 h-8 rounded-full bg-[#14110F]/35 hover:bg-[#14110F]/55 text-[#FFF3DC] border border-[#FFF3DC]/30 flex items-center justify-center cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-[#FFD64A]" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Audio Mixer Popover (SFX + BGM + Coqui Voice Controls) */}
        {mixerOpen && (
          <>
            <div
              className="fixed inset-0 z-30"
              aria-hidden="true"
              onClick={() => {
                audioSynth.playMenu(false);
                setMixerOpen(false);
              }}
            />
            <div
              role="dialog"
              aria-label="Arcade Audio Controls"
              className="absolute right-3 top-[52px] z-40 w-[264px] rounded-[18px] bg-[#FFF3DC] dark:bg-[#241E1B] text-[#14110F] dark:text-[#FFF3DC] ink-border hard-shadow-ink p-3.5 space-y-3"
            >
              <div className="flex items-center justify-between border-b border-[#14110F]/15 dark:border-[#FFF3DC]/15 pb-2">
                <span className="text-[11px] font-mono-hud font-bold uppercase tracking-wider">
                  Audio · Music · Voice
                </span>
                <button
                  type="button"
                  onClick={() => {
                    audioSynth.playMenu(false);
                    setMixerOpen(false);
                  }}
                  aria-label="Close audio panel"
                  className="p-1 rounded-full hover:bg-[#14110F]/10 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span>Sound Effects (PlinkFX)</span>
                  <button
                    type="button"
                    onClick={() => {
                      audioSynth.unlock();
                      onToggleMute();
                    }}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono-hud font-bold border border-[#14110F] cursor-pointer ${
                      !muted ? 'bg-[#3DDC84] text-[#14110F]' : 'bg-[#14110F]/15 dark:bg-[#FFF3DC]/15'
                    }`}
                  >
                    {muted ? 'MUTED' : 'ON'}
                  </button>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(masterVolume * 100)}
                  onChange={(e) => {
                    const nextVol = Number(e.target.value) / 100;
                    onChangeMasterVolume(nextVol);
                    audioSynth.playVolumeTick();
                  }}
                  aria-label="Master Volume"
                  className="w-full accent-[#C8333A] cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between text-[11px] font-bold pt-1 border-t border-[#14110F]/10 dark:border-[#FFF3DC]/10">
                <span>Arcade Synth Music</span>
                <button
                  type="button"
                  onClick={() => {
                    audioSynth.unlock();
                    const nextMusic = !musicEnabled;
                    onToggleMusic();
                    if (nextMusic && !muted) {
                      bgmManager.syncMasterAudio(muted, masterVolume);
                      bgmManager.setMode('cruise');
                      void bgmManager.start();
                    } else {
                      bgmManager.stop();
                    }
                  }}
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono-hud font-bold border border-[#14110F] cursor-pointer ${
                    musicEnabled && !muted ? 'bg-[#FFD64A] text-[#14110F]' : 'bg-[#14110F]/15 dark:bg-[#FFF3DC]/15'
                  }`}
                >
                  {musicEnabled ? 'PLAYING' : 'OFF'}
                </button>
              </div>

              <div className="space-y-1.5 pt-1 border-t border-[#14110F]/10 dark:border-[#FFF3DC]/10">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span>Announcer Voice (Coqui)</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        voiceManager.unlock();
                        voiceManager.play('lets-go', { priority: 4, cooldownMs: 250 });
                      }}
                      className="px-1.5 py-0.5 rounded-full text-[10px] font-mono-hud bg-[#14110F] text-[#FFD64A] cursor-pointer"
                    >
                      TEST
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        voiceManager.unlock();
                        onToggleVoice();
                      }}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-mono-hud font-bold border border-[#14110F] cursor-pointer ${
                        voiceEnabled ? 'bg-[#3DDC84] text-[#14110F]' : 'bg-[#14110F]/15 dark:bg-[#FFF3DC]/15'
                      }`}
                    >
                      {voiceEnabled ? 'ON' : 'OFF'}
                    </button>
                  </div>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(voiceVolume * 100)}
                  onChange={(e) => {
                    voiceManager.unlock();
                    onChangeVoiceVolume(Number(e.target.value) / 100);
                  }}
                  aria-label="Announcer Voice Volume"
                  className="w-full accent-[#14110F] dark:accent-[#FFD64A] cursor-pointer"
                />
              </div>
            </div>
          </>
        )}

        {/* Hero Copy + Surprise Me */}
        <div className="relative px-4 pt-3 pb-6">
          <Sparkles
            className="star-twinkle-1 w-4 h-4 text-[#FFD64A] absolute right-6 top-2 pointer-events-none"
            aria-hidden="true"
          />
          <Sparkles
            className="star-twinkle-2 w-3 h-3 text-[#FFF3DC]/80 absolute right-14 top-10 pointer-events-none"
            aria-hidden="true"
          />

          <h1 className="font-jammie-display font-black text-[34px] sm:text-[38px] leading-[1.02] tracking-tight text-[#FFF3DC]">
            Don’t watch brands.
            <br />
            <span className="highlight-block mt-1.5">Play them.</span>
          </h1>

          <p className="mt-2.5 text-[13px] font-jammie-body font-bold leading-snug text-[#FFF3DC]/90 max-w-[33ch]">
            Tap a jar to preview, hit Play for 45–60s arcade chaos, and unlock collectible stickers + Jammie cards.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleSurpriseMe}
              className="focus-ring pressable h-[42px] px-4 rounded-full bg-[#14110F] text-[#FFD64A] border-[2px] border-[#14110F] hard-shadow-dark inline-flex items-center gap-2 font-extrabold text-[13px] uppercase tracking-wider cursor-pointer"
            >
              <Dices className="w-4 h-4" />
              <span>Surprise me</span>
            </button>

            <div className="h-[42px] px-3 rounded-full bg-[#14110F]/25 border border-[#FFF3DC]/30 inline-flex items-center gap-1.5 text-[11px] font-mono-hud font-bold text-[#FFF3DC]">
              <Zap className="w-3.5 h-3.5 text-[#FFD64A]" />
              {retention.masteredSlugs.length > 0 ? (
                <span>{retention.masteredSlugs.length}/6 CEO JARS</span>
              ) : retention.streakDays > 0 ? (
                <span>{retention.streakDays}D STREAK</span>
              ) : (
                <span>{benchmark.ceoRate}% CEO PASS</span>
              )}
            </div>
          </div>
        </div>

        {/* Wavy Hero Bottom Transition */}
        <svg
          viewBox="0 0 400 18"
          preserveAspectRatio="none"
          className="block w-full h-[14px] text-[#14110F]"
          aria-hidden="true"
        >
          <path
            d="M0,6 C33,16 66,0 100,8 C133,16 166,0 200,8 C233,16 266,0 300,8 C333,16 366,0 400,8 L400,18 L0,18 Z"
            fill="currentColor"
          />
        </svg>
      </header>

      {/* 2. SCROLLING LIVE ARCADE TICKER */}
      <div className="bg-[#14110F] text-[#FFF3DC] border-b-[2.5px] border-[#14110F] py-2 overflow-hidden">
        <div className="ticker-track items-center gap-6 text-[11px] font-mono-hud font-bold uppercase tracking-wider whitespace-nowrap">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center gap-6 pr-6">
              {tickerItems.map((label, idx) => (
                <span key={`${dup}-${idx}`} className="inline-flex items-center gap-2">
                  <span
                    className={`w-2 h-2 rounded-full ${idx === 0 ? 'bg-[#3DDC84] animate-pulse' : 'bg-[#FFD64A]'}`}
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* MAIN CREAM CANVAS */}
      <main className="px-4 pt-4 pb-8 space-y-5">
        {/* 3. TOP "FOR FOUNDERS" BUILDER CARD */}
        <section
          id="founders-card"
          aria-label="For Founders Builder"
          className="rounded-[20px] bg-white dark:bg-[#26201D] ink-border hard-shadow-ink p-4 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono-hud font-bold uppercase tracking-wider border border-[#14110F] ${
                founderMode ? 'bg-[#FFD64A] text-[#14110F]' : 'bg-[#FFF3DC] dark:bg-[#14110F] text-[#C8333A] dark:text-[#FFD64A]'
              }`}
            >
              FOR FOUNDERS · 60S STUDIO
            </span>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-hud font-bold text-[#4A4338] dark:text-[#D6D0C4]">
              <ArchetypeLucideIcon slug={activeArchetype.slug} />
              <span className="hidden sm:inline">{activeArchetype.label}</span>
            </div>
          </div>

          <div className="space-y-1">
            <h2 className="font-jammie-display font-black text-[22px] leading-tight">
              Build your brand’s game
            </h2>
            <p className="text-[12.5px] font-jammie-body font-semibold text-[#4A4338] dark:text-[#D6D0C4] leading-snug">
              Drop your pitch — Gemini uncovers 3 brand positioning gaps & pitches your playable Jammie ad.
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenBuilder}
            className="focus-ring pressable w-full h-[46px] rounded-full bg-[#14110F] text-[#FFF3DC] dark:bg-[#FFD64A] dark:text-[#14110F] border-[2px] border-[#14110F] hard-shadow-dark px-5 flex items-center justify-between font-extrabold text-[13px] uppercase tracking-wider cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <Wand2 className="w-4 h-4 text-[#FFD64A] dark:text-[#14110F]" />
              <span>Start building</span>
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </section>

        {/* 4. BRAND GAMES 3-COLUMN INTERACTIVE JAR GRID */}
        <section aria-labelledby="grid-title" className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 id="grid-title" className="font-jammie-display font-black text-[22px] leading-none tracking-tight">
                Brand games
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#14110F] text-[#3DDC84] px-2 py-0.5 text-[10px] font-mono-hud font-bold uppercase">
                <span className="w-1.5 h-1.5 rounded-full bg-[#3DDC84] animate-pulse" aria-hidden="true" />
                LIVE
              </span>
            </div>
            <span className="text-[11px] font-bold text-[#4A4338] dark:text-[#D6D0C4]">
              Tap twice to launch
            </span>
          </div>

          <div id="brand-grid" className="grid grid-cols-3 gap-2.5">
            {ICONIC_BRAND_CARDS.map((brand, idx) => {
              const visual = JAR_VISUALS[brand.slug] ?? JAR_VISUALS.nothing;
              const isSelected = brand.slug === selectedSlug;
              const isMastered = retention.masteredSlugs.includes(brand.slug);
              const isDaily = retention.todaySlug === brand.slug;

              return (
                <button
                  key={brand.slug}
                  type="button"
                  data-brand-id={brand.slug}
                  aria-pressed={isSelected}
                  aria-label={`${brand.name}: ${brand.gameTitle}${isSelected ? ' (Selected — tap again to play)' : ''}`}
                  onClick={() => handleSelectJar(brand, true)}
                  className={`jar-tile focus-ring pressable relative flex flex-col items-center rounded-[18px] px-1.5 pt-2 pb-2.5 cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-white dark:bg-[#2A2320] ink-border hard-shadow-selected'
                      : 'bg-[#FFFDF7]/90 dark:bg-[#241E1B] border-[2px] border-[#14110F]/20 dark:border-[#FFF3DC]/15 hover:border-[#14110F]'
                  }`}
                >
                  {/* Floating Status Pill */}
                  <span
                    className={`mb-0.5 px-2 py-0.5 rounded-full text-[9px] font-mono-hud font-extrabold uppercase tracking-wider leading-none border border-[#14110F] ${
                      isSelected
                        ? 'bg-[#FFD64A] text-[#14110F]'
                        : isMastered
                          ? 'bg-[#3DDC84] text-[#14110F]'
                          : isDaily
                            ? 'bg-[#14110F] text-[#FFF3DC]'
                            : 'opacity-0 pointer-events-none'
                    }`}
                  >
                    {isSelected ? 'PLAYING' : isMastered ? 'CEO ★' : isDaily ? 'TODAY' : '·'}
                  </span>

                  <TransparentBrandJarSvg slug={brand.slug} visual={visual} idx={idx} />

                  {/* Dark Capsule Name Pill */}
                  <div className="w-full h-[28px] mt-1 rounded-full bg-[#14110F] text-[#FFF3DC] border-[1.5px] border-[#14110F] dark:border-[#FFF3DC]/25 hard-shadow-dark flex items-center justify-center px-1.5">
                    <span className="text-[10.5px] font-extrabold tracking-tight leading-none truncate">
                      {visual.label}
                    </span>
                  </div>

                  {/* Canonical Game Title Underneath */}
                  <span className="mt-1.5 text-[10.5px] font-mono-hud font-bold leading-[1.25] text-[#4A4338] dark:text-[#D6D0C4] text-center line-clamp-2">
                    {brand.shortGameTag}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 4B. LIVE CUSTOM CHALLENGERS FROM SUPABASE (ONLY WHEN PRESENT) */}
        {challengers.length > 0 && (
          <section aria-label="Custom Brand Challengers" className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono-hud font-bold uppercase tracking-wider text-[#4A4338] dark:text-[#D6D0C4]">
                Custom Challengers ({challengers.length})
              </span>
              <button
                type="button"
                onClick={handleOpenBuilder}
                className="text-[11px] font-mono-hud font-bold text-[#C8333A] dark:text-[#FFD64A] underline underline-offset-2 cursor-pointer"
              >
                + Add your brand
              </button>
            </div>
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {challengers.map((item) => (
                <button
                  key={item.slug}
                  type="button"
                  onClick={() => {
                    awakenLobbyAudio();
                    audioSynth.playSelectCard(false);
                    voiceManager.play('alright', { priority: 2, cooldownMs: 500 });
                    onSelectChallenger(item);
                  }}
                  className="focus-ring pressable shrink-0 rounded-full bg-white dark:bg-[#26201D] border-[2px] border-[#14110F] dark:border-[#3D332C] hard-shadow-ink px-3 py-1.5 inline-flex items-center gap-2 cursor-pointer"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0 border border-[#14110F]"
                    style={{ backgroundColor: item.accentColor || '#D7192F' }}
                  />
                  <span className="text-[12px] font-extrabold uppercase tracking-tight">{item.brandName}</span>
                  <span className="text-[10px] font-mono-hud text-[#4A4338] dark:text-[#D6D0C4]">PLAY →</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* 5. SWIPEABLE DARK FEATURED PLAY CARD */}
        <section
          ref={featuredSectionRef}
          id="featured-card"
          aria-label="Featured Brand Game"
          onTouchStart={(e) => {
            touchStartXRef.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            if (touchStartXRef.current === null) return;
            const dx = (e.changedTouches[0]?.clientX ?? touchStartXRef.current) - touchStartXRef.current;
            touchStartXRef.current = null;
            if (Math.abs(dx) > 40) {
              awakenLobbyAudio();
              const idx = ICONIC_BRAND_CARDS.findIndex((b) => b.slug === selectedSlug);
              const nextIdx =
                dx < 0
                  ? (idx + 1) % ICONIC_BRAND_CARDS.length
                  : (idx - 1 + ICONIC_BRAND_CARDS.length) % ICONIC_BRAND_CARDS.length;
              const nextBrand = ICONIC_BRAND_CARDS[nextIdx];
              if (nextBrand) {
                audioSynth.playTabSwitch();
                handleSelectJar(nextBrand, false);
              }
            }
          }}
          className="rounded-[22px] bg-[#14110F] text-[#FFF3DC] border-[2.5px] border-[#14110F] dark:border-[#3D332C] hard-shadow-ink p-4 space-y-3.5"
        >
          {/* Live Pill + Active Player Count */}
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#3DDC84] animate-pulse shrink-0" aria-hidden="true" />
              <span className="text-[11px] font-mono-hud font-bold uppercase tracking-wider text-[#3DDC84] leading-none">
                LIVE NOW
              </span>
            </div>
            <span className="text-[11px] font-mono-hud font-bold uppercase tracking-wider text-[#FFF3DC] tabular-nums">
              {liveKCount}K playing
            </span>
          </div>

          {/* Looping Gameplay Stage + Mission Copy */}
          <div className="flex items-center gap-3.5">
            <div
              className="relative w-[76px] h-[76px] rounded-[14px] bg-[#1E1A17] border-[2px] border-[#FFF3DC]/30 overflow-hidden shrink-0 flex items-center justify-center"
              aria-label="Looping animated gameplay preview"
            >
              <div className="loop-road absolute inset-x-0 bottom-[10px] h-[3px]" />
              <div className="loop-runner relative z-10 w-[44px] h-[44px] rounded-full bg-[#FFF3DC] border-[2px] border-[#FFD64A] flex items-center justify-center overflow-hidden">
                <BrandSprite
                  slug={selectedBrand.mascotSlug}
                  emotion="sprint"
                  accentColor={selectedBrand.accentColor}
                  alt={`${selectedBrand.name} mascot`}
                  className="w-9 h-9"
                />
              </div>
              <div className="loop-obstacle absolute bottom-[14px] right-[4px] w-[15px] h-[15px] rounded-[4px] bg-[#C8333A] border border-[#FFF3DC] flex items-center justify-center text-[10px] font-extrabold text-[#FFF3DC]">
                !
              </div>
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <h3 className="font-jammie-display font-black text-[19px] leading-[1.12] text-[#FFF3DC]">
                {featuredMeta.headline}
              </h3>
              <p className="text-[11px] font-mono-hud uppercase tracking-wider text-[#D6D0C4] truncate">
                {featuredMeta.subline}
              </p>
            </div>
          </div>

          {/* Big Yellow PLAY CTA */}
          <button
            type="button"
            onClick={handleLaunchFeatured}
            className="focus-ring pressable w-full h-[54px] rounded-full bg-[#FFD64A] text-[#14110F] border-[2.5px] border-[#14110F] hard-shadow-ink flex items-center justify-center gap-2 font-extrabold text-[17px] uppercase tracking-wider cursor-pointer"
          >
            <Play className="w-5 h-5 fill-current" aria-hidden="true" />
            <span>PLAY {selectedBrand.shortGameTag}</span>
          </button>

          {/* Interactive 10s Live Preview Stage */}
          {previewOpen && (
            <div className="rounded-[14px] bg-[#1E1A17] border border-[#FFD64A]/45 p-3 space-y-2.5">
              <div className="flex items-center justify-between text-[11px] font-mono-hud font-bold">
                <span className="text-[#FFD64A]">LIVE PREVIEW · {previewSecs}S</span>
                <button
                  type="button"
                  onClick={handleTogglePreview}
                  className="text-[#D6D0C4] hover:text-white cursor-pointer"
                >
                  CLOSE ×
                </button>
              </div>
              <p className="text-[12.5px] font-semibold text-[#FFF3DC] leading-snug">
                {featuredMeta.teaserPrompt}
              </p>
              <div className="relative h-[52px] rounded-[10px] bg-[#111114] border border-[#FFF3DC]/15 overflow-hidden flex items-center justify-between px-3">
                <div className="loop-road absolute inset-x-0 bottom-[6px] h-[3px]" />
                <div className="loop-runner relative z-10 flex items-center gap-2">
                  <BrandSprite
                    slug={selectedBrand.mascotSlug}
                    emotion={previewSecs % 2 === 0 ? 'sprint' : 'hyped'}
                    accentColor={selectedBrand.accentColor}
                    alt={`${selectedBrand.name} preview mascot`}
                    className="w-9 h-9"
                  />
                  <span className="text-[10px] font-mono-hud font-bold text-[#3DDC84] bg-[#14110F]/80 px-1.5 py-0.5 rounded">
                    ON-BRAND!
                  </span>
                </div>
                <span className="relative z-10 text-[10px] font-mono-hud font-bold bg-[#C8333A] text-white px-2 py-0.5 rounded-full animate-pulse">
                  AI SLOP ⚡
                </span>
              </div>
              <button
                type="button"
                onClick={handleLaunchFeatured}
                className="w-full py-2 rounded-full bg-[#3DDC84] text-[#14110F] font-extrabold text-[11.5px] uppercase tracking-wider cursor-pointer"
              >
                Skip preview & start real run →
              </button>
            </div>
          )}

          {/* Top Score Hook + Watch 10s Preview Trigger */}
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-[12px] text-[#FFF3DC]">
              <span className="font-bold">
                {typeof personalBest4 === 'number'
                  ? `Your best: ${personalBest4}/4 gates cleared.`
                  : featuredMeta.topScoreHook}
              </span>
              <button
                type="button"
                onClick={handleTogglePreview}
                className="focus-ring shrink-0 text-[12px] font-bold text-[#FFD64A] underline underline-offset-4 cursor-pointer"
              >
                {previewOpen ? 'Hide preview' : 'Watch 10s preview'}
              </button>
            </div>
            <p className="text-[11.5px] text-[#D6D0C4]">{featuredMeta.rewardHook}</p>
          </div>

          {/* Auto-Advance Progress Bar & Carousel Dots */}
          <div className="flex items-center justify-between gap-4 pt-1">
            <div className="flex-1 h-[4px] rounded-full bg-[#FFF3DC]/15 overflow-hidden">
              <div
                className="h-full bg-[#FFD64A] transition-all duration-100"
                style={{ width: `${previewOpen ? ((10 - previewSecs) / 10) * 100 : autoProgress}%` }}
              />
            </div>

            <div className="flex items-center gap-1.5" role="tablist" aria-label="Select featured brand game">
              {ICONIC_BRAND_CARDS.map((b) => {
                const active = b.slug === selectedSlug;
                return (
                  <button
                    key={b.slug}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={`Feature ${b.name}: ${b.gameTitle}`}
                    onClick={() => {
                      audioSynth.playTabSwitch();
                      handleSelectJar(b, false);
                    }}
                    className={`focus-ring h-[8px] rounded-full transition-all cursor-pointer ${
                      active ? 'w-[20px] bg-[#FFD64A]' : 'w-[8px] bg-[#FFF3DC]/35'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </section>

        {/* 6. FOOTER WITH JAMMIE WAITLIST CONVERSION LINK */}
        <footer className="pt-1 pb-4 text-center space-y-2.5">
          <div className="rounded-[18px] bg-white/85 dark:bg-[#26201D] border-[2px] border-[#14110F] dark:border-[#3D332C] p-3.5 flex items-center justify-between gap-3 text-left">
            <div className="min-w-0">
              <p className="text-[10px] font-mono-hud font-bold uppercase tracking-wider text-[#C8333A] dark:text-[#FFD64A]">
                MADE WITH JAMMIE
              </p>
              <p className="text-[12.5px] font-bold leading-snug truncate">
                Turn brand guidelines into playable experiences.
              </p>
            </div>
            <a
              href={getJammieWaitlistUrl(0, 'lobby_footer')}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                awakenLobbyAudio();
                audioSynth.playWaitlistClick();
                onWaitlistClick();
              }}
              className="focus-ring pressable shrink-0 rounded-full bg-[#C8333A] text-white border-[2px] border-[#14110F] px-3.5 py-2 text-[11px] font-extrabold uppercase tracking-wider inline-flex items-center gap-1"
            >
              <span>WAITLIST</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>

          <p className="text-[11px] font-mono-hud font-bold uppercase tracking-[0.08em] text-[#4A4338] dark:text-[#D6D0C4]">
            BRAND ARCADE × JAMMIE · 60S ON-BRAND RUNS
          </p>
        </footer>
      </main>

      {/* FLOATING STATUS TOAST */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-32px)] max-w-[380px] rounded-[16px] bg-[#14110F] text-[#FFF3DC] border-[2.5px] border-[#FFD64A] hard-shadow-ink px-4 py-2.5 flex items-center justify-between gap-2"
        >
          <span className="text-[12px] font-mono-hud font-bold uppercase tracking-wide truncate">{toastMsg}</span>
          <span className="text-[11px] font-mono-hud font-extrabold text-[#3DDC84] shrink-0">LIVE</span>
        </div>
      )}
    </div>
  );
}
