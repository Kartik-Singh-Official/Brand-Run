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
  Package,
  Settings,
  Shirt,
  Smartphone,
  Sparkles,
  Sun,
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
import { BrandSprite } from './ui/ConsolePrimitives';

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
  const [settingsOpen, setSettingsOpen] = useState(false);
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
      className="min-h-[100dvh] md:min-h-0 md:h-[min(92dvh,844px)] w-full flex flex-col justify-between bg-[#FFF3DC] text-[#14110F] dark:bg-[#1E1714] dark:text-[#FFF3DC] transition-colors relative"
    >
      {/* 1. COMPACT CRIMSON ARCADE HERO BANNER */}
      <header className="relative shrink-0 bg-[#C8333A] dark:bg-[#9B1C23] text-[#FFF3DC] overflow-visible">
        {/* Top Navigation: Full uncropped Brand Arcade title + single Settings trigger */}
        <div className="relative z-20 flex items-center justify-between gap-2 px-3.5 pt-2.5 pb-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="font-jammie-display font-black tracking-tight text-[19px] sm:text-[20px] leading-none text-[#FFF3DC] whitespace-nowrap">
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
              className="focus-ring pressable shrink-0 inline-flex items-center gap-0.5 rounded-full bg-[#14110F] text-[#FFD64A] border-[1.5px] border-[#FFD64A]/65 px-2 py-0.5 text-[9.5px] font-mono-hud font-bold uppercase tracking-wider whitespace-nowrap"
              title="Join Jammie Waitlist"
            >
              <span>× JAMMIE</span>
              <ArrowUpRight className="w-2.5 h-2.5 shrink-0" />
            </a>
          </div>

          <button
            type="button"
            onClick={() => {
              awakenLobbyAudio();
              const next = !settingsOpen;
              audioSynth.playMenu(next);
              setSettingsOpen(next);
            }}
            aria-expanded={settingsOpen}
            aria-label="Open Arcade Settings"
            className="focus-ring pressable shrink-0 w-9 h-9 rounded-full bg-[#14110F]/35 hover:bg-[#14110F]/55 text-[#FFF3DC] border border-[#FFF3DC]/35 flex items-center justify-center relative cursor-pointer"
          >
            <Settings className="w-4 h-4" />
            <span
              className={`absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border border-[#14110F] ${
                !muted ? 'bg-[#3DDC84]' : 'bg-[#FFD64A]'
              }`}
            />
          </button>
        </div>

        {/* Unified Settings Drawer (Theme, Live Telemetry Stats, SFX, Music & Announcer Voice) */}
        {settingsOpen && (
          <>
            <div
              className="fixed inset-0 z-30"
              aria-hidden="true"
              onClick={() => {
                audioSynth.playMenu(false);
                setSettingsOpen(false);
              }}
            />
            <div
              role="dialog"
              aria-label="Arcade Settings"
              className="absolute right-3 top-[48px] z-40 w-[274px] max-w-[calc(100vw-24px)] rounded-[18px] bg-[#FFF3DC] dark:bg-[#241E1B] text-[#14110F] dark:text-[#FFF3DC] ink-border hard-shadow-ink p-3.5 space-y-2.5"
            >
              <div className="flex items-center justify-between border-b border-[#14110F]/15 dark:border-[#FFF3DC]/15 pb-2">
                <span className="text-[11px] font-mono-hud font-bold uppercase tracking-wider">
                  Settings · Audio · Theme
                </span>
                <button
                  type="button"
                  onClick={() => {
                    audioSynth.playMenu(false);
                    setSettingsOpen(false);
                  }}
                  aria-label="Close settings"
                  className="p-1 rounded-full hover:bg-[#14110F]/10 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Quick Actions: Theme Switch & Live Telemetry */}
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    awakenLobbyAudio();
                    audioSynth.playClick('soft');
                    onToggleTheme();
                  }}
                  className="px-2.5 py-1.5 rounded-xl border border-[#14110F] dark:border-[#FFF3DC]/30 bg-white/80 dark:bg-[#14110F] text-[10.5px] font-mono-hud font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {theme === 'dark' ? <Sun className="w-3.5 h-3.5 text-[#FFD64A]" /> : <Moon className="w-3.5 h-3.5" />}
                  <span>{theme === 'dark' ? 'LIGHT UI' : 'DARK UI'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    awakenLobbyAudio();
                    audioSynth.playMenu(true);
                    setSettingsOpen(false);
                    onOpenStats();
                  }}
                  className="px-2.5 py-1.5 rounded-xl border border-[#14110F] dark:border-[#FFF3DC]/30 bg-[#14110F] text-[#FFD64A] text-[10.5px] font-mono-hud font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>LIVE STATS</span>
                </button>
              </div>

              <div className="space-y-1.5 pt-1 border-t border-[#14110F]/10 dark:border-[#FFF3DC]/10">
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

        {/* Compact Hero Copy + Surprise Me */}
        <div className="relative px-3.5 pt-1.5 pb-3">
          <Sparkles
            className="star-twinkle-1 w-3.5 h-3.5 text-[#FFD64A] absolute right-6 top-1 pointer-events-none"
            aria-hidden="true"
          />

          <h1 className="font-jammie-display font-black text-[27px] sm:text-[31px] leading-[1.03] tracking-tight text-[#FFF3DC]">
            Don’t watch brands.{' '}
            <span className="highlight-block inline-block mt-0.5">Play them.</span>
          </h1>

          <p className="mt-1.5 text-[12px] font-jammie-body font-bold leading-snug text-[#FFF3DC]/90">
            Tap any brand mascot for a 45s challenge &amp; unlock stickers + Jammie cards.
          </p>

          <div className="mt-2.5 flex items-center gap-2">
            <button
              type="button"
              onClick={handleSurpriseMe}
              className="focus-ring pressable h-[36px] px-3.5 rounded-full bg-[#14110F] text-[#FFD64A] border-[2px] border-[#14110F] hard-shadow-dark inline-flex items-center gap-1.5 font-extrabold text-[12px] uppercase tracking-wider cursor-pointer"
            >
              <Dices className="w-3.5 h-3.5" />
              <span>Surprise me</span>
            </button>

            <div className="h-[36px] px-3 rounded-full bg-[#14110F]/25 border border-[#FFF3DC]/30 inline-flex items-center gap-1.5 text-[10.5px] font-mono-hud font-bold text-[#FFF3DC] whitespace-nowrap">
              <Zap className="w-3 h-3 text-[#FFD64A] shrink-0" />
              {retention.masteredSlugs.length > 0 ? (
                <span>{retention.masteredSlugs.length}/6 CEO RUNS</span>
              ) : retention.streakDays > 0 ? (
                <span>{retention.streakDays}D STREAK</span>
              ) : (
                <span>{benchmark.ceoRate}% CEO PASS</span>
              )}
            </div>
          </div>
        </div>

        {/* Crisp Wavy Bottom Transition */}
        <svg
          viewBox="0 0 400 12"
          preserveAspectRatio="none"
          className="block w-full h-[9px] text-[#14110F]"
          aria-hidden="true"
        >
          <path
            d="M0,4 C33,11 66,0 100,6 C133,11 166,0 200,6 C233,11 266,0 300,6 C333,11 366,0 400,6 L400,12 L0,12 Z"
            fill="currentColor"
          />
        </svg>
      </header>

      {/* 2. SLIM SCROLLING ARCADE TICKER */}
      <div className="shrink-0 bg-[#14110F] text-[#FFF3DC] border-b-[2px] border-[#14110F] py-1 overflow-hidden">
        <div className="ticker-track items-center gap-5 text-[10px] font-mono-hud font-bold uppercase tracking-wider whitespace-nowrap">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center gap-5 pr-5">
              {tickerItems.map((label, idx) => (
                <span key={`${dup}-${idx}`} className="inline-flex items-center gap-1.5">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${idx === 0 ? 'bg-[#3DDC84] animate-pulse' : 'bg-[#FFD64A]'}`}
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* SINGLE-SCREEN 9:16 CREAM WORKSPACE */}
      <main className="flex-1 flex flex-col justify-between px-3.5 py-2.5 gap-2">
        {/* 3. COMPACT "FOR FOUNDERS" BUILDER STRIP */}
        <section
          id="founders-card"
          aria-label="For Founders Builder"
          className="rounded-[16px] bg-white dark:bg-[#26201D] ink-border hard-shadow-ink px-3 py-2.5 flex items-center justify-between gap-2.5"
        >
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-1.5">
              <span
                className={`px-2 py-0.5 rounded-full text-[9px] font-mono-hud font-bold uppercase tracking-wider border border-[#14110F] ${
                  founderMode ? 'bg-[#FFD64A] text-[#14110F]' : 'bg-[#FFF3DC] dark:bg-[#14110F] text-[#C8333A] dark:text-[#FFD64A]'
                }`}
              >
                FOR FOUNDERS · 60S STUDIO
              </span>
              <ArchetypeLucideIcon slug={activeArchetype.slug} />
            </div>
            <h2 className="font-jammie-display font-black text-[18px] leading-tight">
              Build your brand’s game
            </h2>
            <p className="text-[11px] font-jammie-body font-semibold text-[#4A4338] dark:text-[#D6D0C4] leading-snug">
              Gemini maps missing gaps &amp; pitches your playable Jammie ad.
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenBuilder}
            className="focus-ring pressable shrink-0 h-[40px] rounded-full bg-[#14110F] text-[#FFF3DC] dark:bg-[#FFD64A] dark:text-[#14110F] border-[2px] border-[#14110F] hard-shadow-dark px-3.5 inline-flex items-center gap-1.5 font-extrabold text-[11.5px] uppercase tracking-wider cursor-pointer whitespace-nowrap"
          >
            <Wand2 className="w-3.5 h-3.5 text-[#FFD64A] dark:text-[#14110F]" />
            <span>Build</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </section>

        {/* 4. BRAND GAMES 3x2 MASCOT SPRITE GRID */}
        <section aria-labelledby="grid-title" className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 id="grid-title" className="font-jammie-display font-black text-[19px] leading-none tracking-tight">
                Brand games
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#14110F] text-[#3DDC84] px-2 py-0.5 text-[9.5px] font-mono-hud font-bold uppercase">
                <span className="w-1.5 h-1.5 rounded-full bg-[#3DDC84] animate-pulse" aria-hidden="true" />
                LIVE
              </span>
            </div>
            <span className="text-[10.5px] font-bold text-[#4A4338] dark:text-[#D6D0C4]">
              Tap any mascot to play
            </span>
          </div>

          <div id="brand-grid" className="grid grid-cols-3 gap-2">
            {ICONIC_BRAND_CARDS.map((brand, idx) => {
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
                  className={`jar-tile focus-ring pressable relative flex flex-col items-center rounded-[16px] px-1.5 pt-1.5 pb-2 cursor-pointer transition-all ${
                    isRolling
                      ? 'bg-white dark:bg-[#2A2320] ink-border hard-shadow-ink ring-2 ring-[#FFD64A]'
                      : 'bg-white/95 dark:bg-[#241E1B] border-[2px] border-[#14110F]/25 dark:border-[#FFF3DC]/20 hover:border-[#14110F] hard-shadow-ink'
                  }`}
                >
                  {/* Floating Status Pill */}
                  <span
                    className={`mb-0.5 px-2 py-0.5 rounded-full text-[8.5px] font-mono-hud font-extrabold uppercase tracking-wider leading-none border border-[#14110F] whitespace-nowrap ${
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

                  {/* Bouncy Brand Sprite Stage */}
                  <div className="relative w-full h-[68px] sm:h-[74px] flex items-center justify-center">
                    <div
                      aria-hidden="true"
                      className="absolute w-[56px] h-[56px] rounded-full opacity-20 blur-[1px]"
                      style={{ backgroundColor: brand.accentColor }}
                    />
                    <div
                      className="jar-wobble relative z-10 flex items-center justify-center"
                      style={{ animationDelay: `${idx * 180}ms` }}
                    >
                      <BrandSprite
                        slug={brand.mascotSlug}
                        emotion={isRolling || isMastered ? 'hyped' : 'sprint'}
                        accentColor={brand.accentColor}
                        alt={`${brand.name} mascot`}
                        className="w-[62px] h-[62px] sm:w-[68px] sm:h-[68px] drop-shadow-[0_4px_0_rgba(20,17,15,0.2)]"
                      />
                    </div>
                  </div>

                  {/* Dark Capsule Name Pill */}
                  <div className="w-full h-[25px] mt-1 rounded-full bg-[#14110F] text-[#FFF3DC] border-[1.5px] border-[#14110F] dark:border-[#FFF3DC]/25 hard-shadow-dark flex items-center justify-center px-1">
                    <span
                      className={`font-extrabold tracking-tight leading-none whitespace-nowrap ${
                        brand.name.length >= 9 ? 'text-[8.5px]' : 'text-[9.5px]'
                      }`}
                    >
                      {brand.name}
                    </span>
                  </div>

                  {/* Canonical Game Title Underneath */}
                  <span className="mt-1 text-[9.5px] font-mono-hud font-bold leading-[1.15] text-[#4A4338] dark:text-[#D6D0C4] text-center break-words">
                    {brand.shortGameTag}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 5. COMPACT FOOTER WITH JAMMIE WAITLIST CONVERSION LINK */}
        <footer className="pb-1">
          <div className="rounded-[15px] bg-white/90 dark:bg-[#26201D] border-[2px] border-[#14110F] dark:border-[#3D332C] px-3 py-2 flex items-center justify-between gap-2.5 text-left">
            <div className="min-w-0">
              <p className="text-[9.5px] font-mono-hud font-bold uppercase tracking-wider text-[#C8333A] dark:text-[#FFD64A] leading-none">
                MADE WITH JAMMIE
              </p>
              <p className="text-[11.5px] font-bold leading-snug mt-0.5">
                Turn brand guidelines into playable games.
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
              className="focus-ring pressable shrink-0 rounded-full bg-[#C8333A] text-white border-[2px] border-[#14110F] px-3 py-1.5 text-[10.5px] font-extrabold uppercase tracking-wider inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>WAITLIST</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </footer>
      </main>

      {/* FLOATING STATUS TOAST */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-3 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-32px)] max-w-[380px] rounded-[16px] bg-[#14110F] text-[#FFF3DC] border-[2.5px] border-[#FFD64A] hard-shadow-ink px-4 py-2 flex items-center justify-between gap-2"
        >
          <span className="text-[11.5px] font-mono-hud font-bold uppercase tracking-wide">{toastMsg}</span>
          <span className="text-[10.5px] font-mono-hud font-extrabold text-[#3DDC84] shrink-0">LIVE</span>
        </div>
      )}
    </div>
  );
}
