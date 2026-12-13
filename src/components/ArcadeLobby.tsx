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
import {
  ICONIC_BRAND_CARDS,
  SLOT7_ARCHETYPES,
  type BrandCardSummary,
} from '@/data/iconicBrandCards';
import type { ArchetypeSlug } from '@/lib/caricatureSvg';
import { audioSynth } from '@/lib/audioSynth';
import { bgmManager } from '@/lib/bgmManager';
import { voiceManager } from '@/lib/voiceManager';
import { readRetentionSnapshot, type RetentionSnapshot } from '@/lib/localBestStorage';
import { getJammieWaitlistUrl } from '@/lib/urlCodec';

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
  founderMode?: boolean;
  onSelectBrand: (brand: BrandCardSummary) => void;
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
  founderMode = false,
  onSelectBrand,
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
  const [surpriseSlug, setSurpriseSlug] = useState<string | null>(null);
  const [archetypeIdx, setArchetypeIdx] = useState(0);
  const [mixerOpen, setMixerOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [retention, setRetention] = useState<RetentionSnapshot>({
    streakDays: 0,
    todaySlug: 'zomato',
    todayCompleted: false,
    masteredSlugs: [],
    scoresBySlug: {},
    totalRuns: 0,
  });

  const audioAwakenedRef = useRef(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const surpriseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (surpriseTimerRef.current) clearTimeout(surpriseTimerRef.current);
    };
  }, []);

  const handleLaunchBrand = (brand: BrandCardSummary) => {
    awakenLobbyAudio();
    audioSynth.playSelectCard(true);
    audioSynth.playRunStart();
    onSelectBrand(brand);
  };

  const handleSurpriseMe = () => {
    awakenLobbyAudio();
    audioSynth.playDiceRoll();
    const pick =
      ICONIC_BRAND_CARDS[Math.floor(Math.random() * ICONIC_BRAND_CARDS.length)] ?? ICONIC_BRAND_CARDS[0];
    setSurpriseSlug(pick.slug);
    voiceManager.play('good-luck', { priority: 2, cooldownMs: 650 });
    showToast(`Rolling ${pick.name} · ${pick.gameTitle}...`);
    if (surpriseTimerRef.current) clearTimeout(surpriseTimerRef.current);
    surpriseTimerRef.current = setTimeout(() => {
      surpriseTimerRef.current = null;
      audioSynth.playRunStart();
      onSelectBrand(pick);
    }, 360);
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
            Tap any jar to play 45–60s brand chaos and unlock collectible stickers + Jammie cards.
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
              Tap any jar to play
            </span>
          </div>

          <div id="brand-grid" className="grid grid-cols-3 gap-2.5">
            {ICONIC_BRAND_CARDS.map((brand, idx) => {
              const visual = JAR_VISUALS[brand.slug] ?? JAR_VISUALS.nothing;
              const isRolling = brand.slug === surpriseSlug;
              const isMastered = retention.masteredSlugs.includes(brand.slug);
              const isDaily = retention.todaySlug === brand.slug;
              const best4 = retention.scoresBySlug[brand.slug];

              return (
                <button
                  key={brand.slug}
                  type="button"
                  data-brand-id={brand.slug}
                  aria-label={`Play ${brand.name}: ${brand.gameTitle}`}
                  onClick={() => handleLaunchBrand(brand)}
                  className={`jar-tile focus-ring pressable relative flex flex-col items-center rounded-[18px] px-1.5 pt-2 pb-2.5 cursor-pointer transition-all ${
                    isRolling
                      ? 'bg-white dark:bg-[#2A2320] ink-border hard-shadow-ink ring-2 ring-[#FFD64A]'
                      : 'bg-white/95 dark:bg-[#241E1B] border-[2px] border-[#14110F]/25 dark:border-[#FFF3DC]/20 hover:border-[#14110F] hard-shadow-ink'
                  }`}
                >
                  {/* Floating Status Pill */}
                  <span
                    className={`mb-0.5 px-2 py-0.5 rounded-full text-[9px] font-mono-hud font-extrabold uppercase tracking-wider leading-none border border-[#14110F] ${
                      isRolling
                        ? 'bg-[#FFD64A] text-[#14110F]'
                        : isMastered
                          ? 'bg-[#3DDC84] text-[#14110F]'
                          : isDaily
                            ? 'bg-[#FFD64A] text-[#14110F]'
                            : typeof best4 === 'number'
                              ? 'bg-[#14110F] text-[#FFF3DC]'
                              : 'opacity-0 pointer-events-none'
                    }`}
                  >
                    {isRolling
                      ? 'LAUNCHING'
                      : isMastered
                        ? 'CEO ★'
                        : isDaily
                          ? 'TODAY'
                          : typeof best4 === 'number'
                            ? `${best4}/4`
                            : '·'}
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

        {/* 5. FOOTER WITH JAMMIE WAITLIST CONVERSION LINK */}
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
