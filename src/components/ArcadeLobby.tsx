'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowUpRight,
  BarChart3,
  Flame,
  Moon,
  Play,
  Plus,
  Sparkles,
  Sun,
  Zap,
} from 'lucide-react';
import { ICONIC_BRANDS, type BrandDefinition } from '@/data/iconicBrands';
import type { ChallengerItem } from '@/app/api/stats/route';
import type { SpriteSlug } from '@/lib/caricatureSvg';
import { getCachedSpriteImage, syncSpriteManifest } from '@/lib/spriteResolver';
import { getJammieWaitlistUrl } from '@/lib/urlCodec';
import { audioSynth } from '@/lib/audioSynth';
import { BlurText } from './react-bits/BlurText';
import { Magnet } from './react-bits/Magnet';
import { ShinyText } from './react-bits/ShinyText';
import { TiltSpotlightCard } from './react-bits/TiltSpotlightCard';
import { AudioMixerControl, BrandSprite } from './ui/ConsolePrimitives';

const HeroArcade3D = dynamic(() => import('./HeroArcade3D'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center">
      <div className="w-24 h-24 rounded-3xl border-2 border-white/15 bg-white/5 animate-pulse flex items-center justify-center">
        <span className="font-mono-hud text-[9px] text-white/60 tracking-widest">LOADING 3D</span>
      </div>
    </div>
  ),
});

const ATTRACT_MASCOTS: Array<{ slug: SpriteSlug; accent: string; name: string }> = [
  { slug: 'nothing', accent: '#E5E7EB', name: 'NOTHING' },
  { slug: 'cred', accent: '#D4AF37', name: 'CRED' },
  { slug: 'rapido', accent: '#F9C935', name: 'RAPIDO' },
  { slug: 'zomato', accent: '#E23744', name: 'ZOMATO' },
  { slug: 'minimalist', accent: '#CBD5E1', name: 'MINIMALIST' },
  { slug: 'netflix', accent: '#E50914', name: 'NETFLIX' },
];

const GATE_PILLS = [
  { code: '01', label: 'BUYER' },
  { code: '02', label: 'BRIEF' },
  { code: '03', label: 'AI SLOP' },
  { code: '04', label: 'RIVAL' },
] as const;

function MiniTrackPreview({
  focusBrand,
}: {
  focusBrand?: { slug: SpriteSlug; accent: string; name: string };
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const focusRef = useRef(focusBrand);
  useEffect(() => {
    focusRef.current = focusBrand;
  }, [focusBrand]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    void syncSpriteManifest();

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    const start = performance.now();

    const render = (now: number) => {
      const t = Math.max(0, (now - start) / 1000);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || 340;
      const h = 86;

      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const fallbackIdx = Math.floor(t / 2.6) % ATTRACT_MASCOTS.length;
      const fallbackHero = ATTRACT_MASCOTS[fallbackIdx] ?? ATTRACT_MASCOTS[0];
      const activeHero = focusRef.current ?? fallbackHero;

      // Deep track backdrop
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, '#09090D');
      grad.addColorStop(0.55, '#11121A');
      grad.addColorStop(1, '#09090D');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Perspective lane stripes
      ctx.strokeStyle = `${activeHero.accent}44`;
      ctx.lineWidth = 2;
      ctx.setLineDash([12, 12]);
      ctx.lineDashOffset = reducedMotion ? 0 : t * 88;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.34);
      ctx.lineTo(w, h * 0.34);
      ctx.moveTo(0, h * 0.67);
      ctx.lineTo(w, h * 0.67);
      ctx.stroke();
      ctx.setLineDash([]);

      // Approaching gate silhouette scrolling right -> left
      const gateCycle = reducedMotion ? 0.65 : (t * 0.42) % 1;
      const gateX = w - gateCycle * (w + 40);
      ctx.fillStyle = `${activeHero.accent}24`;
      ctx.strokeStyle = activeHero.accent;
      ctx.lineWidth = 1.5;
      ctx.fillRect(gateX, 10, 14, h - 20);
      ctx.strokeRect(gateX, 10, 14, h - 20);

      // Trailing AI Slop cloud on left
      const cloudImg = getCachedSpriteImage('ai-slop', 'sprint', { stride: (t * 1.5) % 1 });
      const cloudY = h / 2 - 23 + (reducedMotion ? 0 : Math.sin(t * 4.2) * 3);
      if (cloudImg) {
        ctx.drawImage(cloudImg, 12, cloudY, 84, 46);
      }

      // Hero dodging across 3 lanes
      const laneOffset = reducedMotion ? 0 : Math.sin(t * 2.2) * 15;
      const heroImg = getCachedSpriteImage(activeHero.slug, 'sprint', {
        accentColor: activeHero.accent,
        stride: (t * 3.4) % 1,
      });
      if (heroImg) {
        ctx.drawImage(heroImg, w - 76, h / 2 - 26 + laneOffset, 52, 52);
      }

      // Speed label
      ctx.fillStyle = '#10B981';
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.fillText(`OUTRUN AI SLOP · ${activeHero.name} →`, 104, h / 2 + 4);

      ctx.restore();
      if (!reducedMotion) {
        raf = requestAnimationFrame(render);
      }
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-[86px] rounded-xl border-[1.5px] border-[#262936] block"
      aria-label="Live mini 2D arcade runner preview"
    />
  );
}

export interface ArcadeLobbyProps {
  benchmark: { ceoRate: number; caughtRate: number; totalCompleted: number; isSample: boolean };
  challengers: ChallengerItem[];
  founderMode: boolean;
  onSelectBrand: (brand: BrandDefinition) => void;
  onSelectChallenger: (challenger: ChallengerItem) => void;
  onOpenStudio: () => void;
  muted: boolean;
  onToggleMute: () => void;
  masterVolume: number;
  onChangeMasterVolume: (v: number) => void;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
  voiceVolume: number;
  onChangeVoiceVolume: (v: number) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenStats: () => void;
}

export function ArcadeLobby({
  benchmark,
  challengers,
  founderMode,
  onSelectBrand,
  onSelectChallenger,
  onOpenStudio,
  muted,
  onToggleMute,
  masterVolume,
  onChangeMasterVolume,
  voiceEnabled,
  onToggleVoice,
  voiceVolume,
  onChangeVoiceVolume,
  theme,
  onToggleTheme,
  onOpenStats,
}: ArcadeLobbyProps) {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const [selectedSlug, setSelectedSlug] = useState<string>(ICONIC_BRANDS[0].slug);
  const [activatingSlug, setActivatingSlug] = useState<string | null>(null);
  const activationTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (activationTimerRef.current) window.clearTimeout(activationTimerRef.current);
    };
  }, []);

  const previewBrand = useMemo(
    () => ICONIC_BRANDS.find((b) => b.slug === selectedSlug) ?? ICONIC_BRANDS[0],
    [selectedSlug],
  );

  const launchBrandWithAnimation = (brand: BrandDefinition) => {
    if (activatingSlug) return;
    setSelectedSlug(brand.slug);
    setActivatingSlug(brand.slug);
    audioSynth.playSelectCard(true);

    if (prefersReducedMotion) {
      onSelectBrand(brand);
      setActivatingSlug(null);
      return;
    }

    activationTimerRef.current = window.setTimeout(() => {
      setActivatingSlug(null);
      onSelectBrand(brand);
    }, 240);
  };

  const launchCustomStudio = () => {
    audioSynth.playClick('hard');
    onOpenStudio();
  };

  const waitlistUrl = getJammieWaitlistUrl(4, previewBrand.slug);

  const slot07Section = (
    <section aria-labelledby="slot-07-heading">
      <TiltSpotlightCard
        spotlightColor="rgba(255, 30, 66, 0.24)"
        maxTilt={6}
        onClick={launchCustomStudio}
        className="rounded-[22px] border-[2.5px] border-dashed border-[var(--jam)] bg-[var(--console-surface)] p-4 shadow-[0_6px_0_#111114] group"
      >
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            {/* Floating dimensional + prism */}
            <motion.div
              animate={
                prefersReducedMotion
                  ? undefined
                  : { y: [0, -4, 0], rotate: [0, 3, -3, 0] }
              }
              transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
              className="w-14 h-14 rounded-2xl bg-[#111114] border-2 border-[var(--jam)] shadow-[0_4px_0_var(--jam)] flex items-center justify-center shrink-0 relative"
            >
              <Plus className="w-7 h-7 text-[var(--jam)] stroke-[2.8]" />
              <span className="absolute -top-1.5 -right-1.5 px-1.5 py-0.5 rounded-full bg-[var(--mint)] text-[#09090D] font-mono-hud text-[8px] font-bold border border-[#111114]">
                #07
              </span>
            </motion.div>

            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 font-mono-hud text-[10px]">
                <span className="font-bold text-[var(--jam)] flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  SLOT #07 · EMPTY CARTRIDGE
                </span>
                <span className="px-1.5 py-0.5 rounded bg-[var(--console-bg)] border border-[var(--console-ink)]/15 text-[var(--console-muted)]">
                  AI BRAIN GEN
                </span>
              </div>
              <h2
                id="slot-07-heading"
                className="font-display font-black text-lg md:text-xl leading-tight tracking-tight"
              >
                <ShinyText>PUT YOUR BRAND ON THE TRACK</ShinyText>
              </h2>
              <p className="text-xs text-[var(--console-muted)] leading-snug">
                Your brand. Your rules. Your 25-second run. Shareable <code className="font-mono-hud text-[11px]">/play</code> link + 9:16 IG verdict card.
              </p>
            </div>
          </div>

          <div className="shrink-0">
            <Magnet padding={36} magnetStrength={0.18}>
              <span className="console-bevel inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[var(--jam)] text-white font-display font-extrabold text-sm tracking-tight w-full md:w-auto">
                <Plus className="w-4 h-4 stroke-[2.8]" />
                <span>MINT CARTRIDGE (25s)</span>
              </span>
            </Magnet>
          </div>
        </div>
      </TiltSpotlightCard>
    </section>
  );

  return (
    <div className="relative flex-1 flex flex-col">
      {/* =================================================================== */}
      {/* SECTION 1: CINEMATIC ARCADE HERO (NO TOP HEADER BANNER)             */}
      {/* =================================================================== */}
      <section className="relative overflow-hidden bg-[#09090E] text-[#F6F3EC] border-b-[2.5px] border-[var(--console-ink)]">
        {/* Phase A — Wake-Up Atmospheric Backdrop & Dynamic Brand Aura */}
        <motion.div
          aria-hidden="true"
          initial={prefersReducedMotion ? false : { opacity: 0.25 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(circle at 75% 28%, ${previewBrand.accentColor}30, transparent 54%), radial-gradient(circle at 18% 72%, rgba(255, 30, 66, 0.22), transparent 52%)`,
          }}
        />
        {/* Subtle Arcade Perspective Grid Floor */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
        {/* Jammie Crimson Signal Sweep (Phase A Wake-Up) */}
        {!prefersReducedMotion && (
          <motion.div
            aria-hidden="true"
            initial={{ scaleX: 0, opacity: 1 }}
            animate={{ scaleX: 1, opacity: 0.35 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none origin-left absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-[#FF1E42] via-[#F59E0B] to-[#10B981]"
          />
        )}

        {/* Floating Utility Controls (Zero Horizontal Header Banner) */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.12 }}
          className="relative z-30 flex items-center justify-between gap-2 px-3.5 md:px-6 pt-[max(0.85rem,env(safe-area-inset-top))]"
        >
          {/* Top-Left Floating Live Arcade Pill */}
          <div className="inline-flex items-center gap-2 rounded-full bg-[#14151D]/85 backdrop-blur-md border border-white/15 px-3 py-1.5 shadow-lg">
            <span className="w-2 h-2 rounded-full bg-[#FF1E42] animate-pulse shrink-0" />
            <span className="font-mono-hud text-[10px] font-bold tracking-wider text-white">
              ARCADE LIVE
            </span>
            <span className="text-[10px] font-mono-hud text-[#10B981] font-bold hidden sm:inline">
              · 25S RUN
            </span>
          </div>

          {/* Top-Right Floating Control Capsules */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                audioSynth.playToggle(theme === 'light');
                onToggleTheme();
              }}
              aria-label={theme === 'dark' ? 'Switch to Cream Console' : 'Switch to Midnight Console'}
              className="console-bevel w-8 h-8 rounded-full bg-[var(--console-surface)] text-[var(--console-ink)] flex items-center justify-center"
            >
              {theme === 'dark' ? (
                <Sun className="w-3.5 h-3.5 text-[var(--amber)]" />
              ) : (
                <Moon className="w-3.5 h-3.5" />
              )}
            </button>

            <AudioMixerControl
              compact
              muted={muted}
              onToggleMute={onToggleMute}
              masterVolume={masterVolume}
              onChangeMasterVolume={onChangeMasterVolume}
              voiceEnabled={voiceEnabled}
              onToggleVoice={onToggleVoice}
              voiceVolume={voiceVolume}
              onChangeVoiceVolume={onChangeVoiceVolume}
            />

            <button
              type="button"
              onClick={() => {
                audioSynth.playMenu(true);
                onOpenStats();
              }}
              className="console-bevel h-8 px-2.5 rounded-full bg-[var(--console-surface)] text-[var(--jam)] flex items-center gap-1 font-mono-hud text-[10px] font-bold tracking-tight"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>STATS</span>
            </button>
          </div>
        </motion.div>

        {/* Main Hero Grid: Typography + CTA + 3D Cabinet Stage */}
        <div className="relative z-10 px-4 md:px-6 pt-4 pb-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          {/* Left / Top Editorial Arcade Typography (Phase B) */}
          <div className="md:col-span-6 space-y-3 text-left">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.14 }}
              className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3 py-1 font-mono-hud text-[10px] tracking-wider"
            >
              <Flame className="w-3 h-3 text-[#FF1E42]" />
              <span className="text-[#FDE68A] font-bold">25 SECONDS · 4 DECISIONS</span>
            </motion.div>

            <div className="space-y-1.5">
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 260, damping: 24, delay: 0.18 }}
                className="flex flex-wrap items-baseline gap-2"
              >
                <span className="font-display font-black text-[34px] sm:text-[42px] md:text-[48px] leading-[0.94] tracking-tight text-white">
                  RUN MY BRAND
                </span>
                <span className="font-mono-hud text-xs font-bold px-2 py-0.5 rounded-md bg-[#FF1E42] text-white">
                  × JAMMIE
                </span>
              </motion.div>

              <h1 className="font-display font-extrabold text-lg sm:text-xl text-[#CBD5E1] leading-snug">
                <BlurText
                  text="CAN YOUR BRAND OUTRUN AI SLOP?"
                  delay={45}
                  initialDelay={0.22}
                />
              </h1>
            </div>

            <motion.p
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.45, delay: 0.35 }}
              className="text-xs sm:text-sm text-[#94A3B8] max-w-[44ch] leading-relaxed"
            >
              Smash through real strategy walls before the AI Slop cloud catches up. Zero signup—pick a cartridge below or mint your own.
            </motion.p>

            {/* Phase C — Primary Interactive Spring + Magnet CTA */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 280, damping: 22, delay: 0.38 }}
              className="pt-1 flex flex-wrap items-center gap-2.5"
            >
              <Magnet padding={40} magnetStrength={0.2}>
                <button
                  type="button"
                  onClick={() => launchBrandWithAnimation(previewBrand)}
                  className="console-bevel h-12 px-5 rounded-xl bg-[#FF1E42] text-white font-display font-extrabold text-sm tracking-tight flex items-center gap-2 shadow-[0_6px_0_#7F0D22] active:translate-y-0.5"
                >
                  <Play className="w-4 h-4 fill-white" />
                  <span>PLAY {previewBrand.name} NOW</span>
                </button>
              </Magnet>

              <button
                type="button"
                onClick={launchCustomStudio}
                className="h-12 px-4 rounded-xl border-2 border-white/20 bg-white/10 hover:bg-white/15 backdrop-blur-sm text-white font-mono-hud text-[11px] font-bold flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5 text-[#10B981]" />
                <span>YOUR BRAND (#07)</span>
              </button>
            </motion.div>
          </div>

          {/* Right / Center — Prebuilt 3D Kenney Cabinet Hero Stage + Live Cartridge Indicator */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 24, delay: 0.2 }}
            className="md:col-span-6 relative rounded-2xl border border-white/12 bg-[#11121A]/80 overflow-hidden"
          >
            <HeroArcade3D
              accentColor={previewBrand.accentColor}
              brandName={previewBrand.name}
              reducedMotion={prefersReducedMotion}
              className="w-full h-[215px] sm:h-[245px] md:h-[310px]"
            />

            {/* Floating Live Selected Cartridge HUD inside 3D stage */}
            <div className="pointer-events-none absolute bottom-2.5 inset-x-2.5 flex items-center justify-between gap-2 rounded-xl bg-[#0B0C10]/85 backdrop-blur-md border border-white/15 px-3 py-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border border-white/20"
                  style={{ backgroundColor: `${previewBrand.accentColor}26` }}
                >
                  <BrandSprite
                    slug={previewBrand.slug as SpriteSlug}
                    emotion="hyped"
                    accentColor={previewBrand.accentColor}
                    alt={`${previewBrand.name} mascot preview`}
                    className="w-8 h-8"
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono-hud text-[9px] font-bold text-[#10B981]">
                      SELECTED
                    </span>
                    <span className="font-mono-hud text-[9px] text-white/60">
                      {previewBrand.romCode}
                    </span>
                  </div>
                  <div className="font-display font-extrabold text-xs text-white truncate">
                    {previewBrand.name} · {previewBrand.brief.voice}
                  </div>
                </div>
              </div>

              <span
                className="font-mono-hud text-[9px] font-bold px-2 py-0.5 rounded-full shrink-0 border border-white/20 text-white"
                style={{ backgroundColor: `${previewBrand.accentColor}55` }}
              >
                LIVE 3D
              </span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* =================================================================== */}
      {/* MAIN BODY SECTIONS                                                  */}
      {/* =================================================================== */}
      <div className="px-3.5 md:px-6 py-5 space-y-6 pb-9">
        {founderMode && slot07Section}

        {/* SECTION 2: 6 INTERACTIVE BRAND CARTRIDGES */}
        <section id="brands" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-mono-hud text-[10px] font-bold text-[var(--jam)] tracking-wider">
                STAGE SELECT // 06 BRAND CARTRIDGES
              </div>
              <h2 className="font-display font-black text-xl tracking-tight">
                CHOOSE YOUR BRAND
              </h2>
            </div>
            <span className="font-mono-hud text-[10px] font-bold text-[var(--console-muted)] px-2.5 py-1 rounded-full bg-[var(--console-surface)] border border-[var(--console-ink)]/15">
              TAP TO DROP IN →
            </span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {ICONIC_BRANDS.map((brand, idx) => {
              const isSelected = previewBrand.slug === brand.slug;
              const isActivating = activatingSlug === brand.slug;
              return (
                <motion.div
                  key={brand.slug}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                  animate={
                    isActivating
                      ? { scale: [1, 1.04, 0.94], y: [0, -4, 2], opacity: 1 }
                      : { opacity: 1, y: 0, scale: 1 }
                  }
                  transition={
                    isActivating
                      ? { duration: 0.24, ease: [0.22, 1, 0.36, 1] }
                      : { duration: 0.35, delay: 0.08 + idx * 0.045, ease: [0.22, 1, 0.36, 1] }
                  }
                >
                  <TiltSpotlightCard
                    spotlightColor={`${brand.accentColor}38`}
                    maxTilt={9}
                    selected={isSelected}
                    dimmed={Boolean(selectedSlug && !isSelected)}
                    onHover={() => setSelectedSlug(brand.slug)}
                    onClick={() => launchBrandWithAnimation(brand)}
                    className={`rounded-[18px] bg-[var(--console-surface)] border-[2.5px] p-3 transition-shadow ${
                      isSelected
                        ? 'border-[var(--console-ink)] shadow-[0_6px_0_#111114]'
                        : 'border-[var(--console-ink)]/75 shadow-[0_3px_0_#111114]'
                    }`}
                  >
                    {/* Top Cartridge Grip & ROM Metadata */}
                    <div className="flex items-center justify-between gap-1 mb-2.5">
                      <span className="font-mono-hud text-[9px] font-bold text-[var(--console-muted)]">
                        {brand.romCode}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="w-8 h-1.5 rounded-full bg-[var(--console-ink)]/15" />
                        <span
                          className={`w-2.5 h-2.5 rounded-full border border-[#111114] transition-transform ${
                            isSelected ? 'scale-125' : ''
                          }`}
                          style={{ backgroundColor: brand.accentColor }}
                        />
                      </div>
                    </div>

                    {/* Sprite Stage + Brand Copy */}
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border-[1.5px] border-[var(--console-ink)]/25 overflow-hidden transition-transform group-hover:scale-105"
                        style={{ backgroundColor: `${brand.accentColor}22` }}
                      >
                        <BrandSprite
                          slug={brand.slug as SpriteSlug}
                          emotion={isSelected ? 'hyped' : 'sprint'}
                          accentColor={brand.accentColor}
                          alt={`${brand.name} brand mascot`}
                          className="w-11 h-11"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="font-display font-black text-sm tracking-tight truncate">
                          {brand.name}
                        </div>
                        <div className="text-[11px] text-[var(--console-muted)] leading-tight line-clamp-1 mt-0.5">
                          {brand.brief.voice}
                        </div>
                        <div className="mt-1.5 flex items-center justify-between">
                          <span className="font-mono-hud text-[9px] font-bold uppercase text-[var(--console-muted)]">
                            {isSelected ? 'ACTIVE' : 'READY'}
                          </span>
                          <span
                            className="font-mono-hud text-[9px] font-bold px-1.5 py-0.5 rounded"
                            style={{
                              backgroundColor: isSelected ? brand.accentColor : 'transparent',
                              color: isSelected ? '#111114' : 'var(--jam)',
                            }}
                          >
                            {isActivating ? 'BOOTING…' : 'PLAY ▸'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </TiltSpotlightCard>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* SECTION 3: SLOT #07 HERO CUSTOM CTA + INDIE CHALLENGERS */}
        {!founderMode && slot07Section}

        {challengers.length > 0 && (
          <section className="space-y-2">
            <div className="flex items-center justify-between font-mono-hud text-[10px] font-bold text-[var(--console-muted)]">
              <span className="flex items-center gap-1.5 text-[var(--jam)]">
                <Zap className="w-3.5 h-3.5" />
                COMMUNITY CARTRIDGES // FRESH RUNS
              </span>
              <span>{challengers.length} BUILT</span>
            </div>

            <div className="flex gap-2.5 overflow-x-auto pb-2 snap-x">
              {challengers.map((c) => (
                <TiltSpotlightCard
                  key={c.slug}
                  maxTilt={6}
                  spotlightColor={`${c.accentColor}30`}
                  onClick={() => {
                    audioSynth.playSelectCard(false);
                    onSelectChallenger(c);
                  }}
                  className="snap-start shrink-0 w-[164px] rounded-2xl bg-[var(--console-surface)] border-2 border-[var(--console-ink)] p-2.5 shadow-[0_3px_0_#111114]"
                >
                  <div className="flex items-center gap-2">
                    <BrandSprite
                      slug={((c.mascotBody || 'coffee-cup') as SpriteSlug)}
                      accentColor={c.accentColor}
                      alt={`${c.brandName} mascot`}
                      className="w-8 h-8 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="font-display font-bold text-xs truncate">{c.brandName}</div>
                      <div className="font-mono-hud text-[9px] text-[var(--console-muted)]">
                        {c.isSeededSample ? 'FEATURED' : 'LIVE'} · {c.playCount} RUNS
                      </div>
                    </div>
                  </div>
                </TiltSpotlightCard>
              ))}
            </div>
          </section>
        )}

        {/* SECTION 4: LIGHTWEIGHT PLAY PREVIEW & BENCHMARK TELEMETRY */}
        <section className="rounded-[20px] bg-[#111218] text-[#F6F3EC] border-[2.5px] border-[var(--console-ink)] p-3.5 md:p-4 shadow-[0_5px_0_#111114] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono-hud text-[10px]">
            <span className="font-bold text-[#10B981] flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" />
              TRACK PREVIEW // 4-GATE WALL BREAKER
            </span>
            <span className="text-[#CBD5E1]">
              {benchmark.ceoRate}% CEO · {benchmark.caughtRate}% CAUGHT SLOP
              {benchmark.totalCompleted > 0 ? ` · ${benchmark.totalCompleted} RUNS` : ''}
            </span>
          </div>

          <MiniTrackPreview
            focusBrand={{
              slug: previewBrand.slug as SpriteSlug,
              accent: previewBrand.accentColor,
              name: previewBrand.name,
            }}
          />

          <div className="grid grid-cols-4 gap-1.5">
            {GATE_PILLS.map((gate) => (
              <div
                key={gate.code}
                className="rounded-lg bg-white/5 border border-white/10 px-2 py-1.5 text-center font-mono-hud"
              >
                <div className="text-[9px] text-[#94A3B8]">{gate.code}</div>
                <div className="text-[10px] font-bold text-white truncate">{gate.label}</div>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 5: MANDATORY JAMMIE ATTRIBUTION */}
        <footer className="pt-1 pb-2 flex justify-center">
          <a
            href={waitlistUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => audioSynth.playClick('soft')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[var(--console-surface)] border border-[var(--console-ink)]/25 font-mono-hud text-[11px] font-bold text-[var(--console-ink)] hover:border-[var(--jam)] transition-colors"
          >
            <span className="w-2 h-2 rounded-full bg-[var(--jam)]" />
            <span>Made with Jammie. Join the waitlist.</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[var(--jam)]" />
          </a>
        </footer>
      </div>
    </div>
  );
}
