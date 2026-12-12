'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, Flame, Plus, Sparkles, Zap } from 'lucide-react';
import { ICONIC_BRANDS, SLOT7_ARCHETYPES, type BrandDefinition } from '@/data/iconicBrands';
import type { ChallengerItem } from '@/app/api/stats/route';
import type { ArchetypeSlug } from '@/lib/caricatureSvg';
import { getCachedSpriteImage, syncSpriteManifest } from '@/lib/spriteResolver';
import { audioSynth } from '@/lib/audioSynth';
import { BrandSprite, CrtScreen, HardwareButton } from './ui/ConsolePrimitives';

const ATTRACT_MASCOTS = [
  {
    slug: 'nothing',
    accent: '#E5E7EB',
    name: 'NOTHING',
    call: 'Keep Glyph transparent',
  },
  {
    slug: 'cred',
    accent: '#D4AF37',
    name: 'CRED',
    call: 'Keep 750+ velvet rope',
  },
  {
    slug: 'rapido',
    accent: '#F9C935',
    name: 'RAPIDO',
    call: 'Stay yellow & fast',
  },
  {
    slug: 'zomato',
    accent: '#E23744',
    name: 'ZOMATO',
    call: 'Meme the confusion',
  },
  {
    slug: 'minimalist',
    accent: '#CBD5E1',
    name: 'MINIMALIST',
    call: '10% Niacinamide. Zero fluff.',
  },
  {
    slug: 'netflix',
    accent: '#E50914',
    name: 'NETFLIX',
    call: 'Cancel your 9AM. Watch.',
  },
] as const;

const SLOP_BUZZWORDS = ['SYNERGY', 'ELEVATE', 'CURATED', 'SEAMLESS'] as const;

function MiniTrackPreview() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % ATTRACT_MASCOTS.length);
    }, 2400);
    return () => window.clearInterval(id);
  }, []);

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
      const h = 96;

      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const heroIdx = Math.floor(t / 2.4) % ATTRACT_MASCOTS.length;
      const activeHero = ATTRACT_MASCOTS[heroIdx] ?? ATTRACT_MASCOTS[0];
      const horizonY = 26;

      // 1. Deep arcade sky + brand-tinted horizon glow
      ctx.fillStyle = '#07080C';
      ctx.fillRect(0, 0, w, horizonY);

      const skyGlow = ctx.createRadialGradient(w * 0.56, horizonY, 2, w * 0.56, horizonY, w * 0.58);
      skyGlow.addColorStop(0, `${activeHero.accent}48`);
      skyGlow.addColorStop(1, 'rgba(7,8,12,0)');
      ctx.fillStyle = skyGlow;
      ctx.fillRect(0, 0, w, horizonY + 14);

      // 2. 2.5D Perspective 3-Lane Road
      ctx.fillStyle = '#0D0F16';
      ctx.fillRect(0, horizonY, w, h - horizonY);

      const vpX = w * 0.48;
      const roadLeftBottom = w * 0.08;
      const roadRightBottom = w * 0.96;
      const roadLeftTop = vpX - 36;
      const roadRightTop = vpX + 36;

      ctx.beginPath();
      ctx.moveTo(roadLeftTop, horizonY);
      ctx.lineTo(roadRightTop, horizonY);
      ctx.lineTo(roadRightBottom, h);
      ctx.lineTo(roadLeftBottom, h);
      ctx.closePath();
      ctx.fillStyle = '#121520';
      ctx.fill();

      // Road outer neon rails
      ctx.strokeStyle = `${activeHero.accent}75`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(roadLeftTop, horizonY);
      ctx.lineTo(roadLeftBottom, h);
      ctx.moveTo(roadRightTop, horizonY);
      ctx.lineTo(roadRightBottom, h);
      ctx.stroke();

      // Horizon line
      ctx.strokeStyle = `${activeHero.accent}95`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, horizonY);
      ctx.lineTo(w, horizonY);
      ctx.stroke();

      // Perspective inner lane dividers (animated dashes)
      const lane1Top = vpX - 12;
      const lane1Bot = roadLeftBottom + (roadRightBottom - roadLeftBottom) * 0.33;
      const lane2Top = vpX + 12;
      const lane2Bot = roadLeftBottom + (roadRightBottom - roadLeftBottom) * 0.67;

      ctx.strokeStyle = 'rgba(246, 243, 236, 0.24)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([8, 8]);
      ctx.lineDashOffset = reducedMotion ? 0 : -t * 72;
      ctx.beginPath();
      ctx.moveTo(lane1Top, horizonY);
      ctx.lineTo(lane1Bot, h);
      ctx.moveTo(lane2Top, horizonY);
      ctx.lineTo(lane2Bot, h);
      ctx.stroke();
      ctx.setLineDash([]);

      // 3. Floating AI Slop cliché words drifting from cloud
      if (!reducedMotion) {
        ctx.font = '700 8px "JetBrains Mono", monospace';
        SLOP_BUZZWORDS.forEach((word, i) => {
          const cycle = (t * 0.55 + i * 0.25) % 1;
          const wx = 18 + cycle * 74;
          const wy = 20 + Math.sin(t * 2.4 + i) * 7 + i * 11;
          ctx.fillStyle = `rgba(148, 163, 184, ${(1 - cycle) * 0.55})`;
          ctx.fillText(word, wx, wy);
        });
      }

      // 4. Trailing AI Slop cloud on left
      const cloudImg = getCachedSpriteImage('ai-slop', 'sprint', { stride: (t * 1.5) % 1 });
      const cloudY = horizonY + 14 + (reducedMotion ? 0 : Math.sin(t * 4) * 2.5);
      if (cloudImg) {
        ctx.drawImage(cloudImg, 8, cloudY, 82, 46);
      }

      // 5. Cycling iconic mascot weaving across lanes on right
      const weave = reducedMotion ? 0 : Math.sin(t * 2.3);
      const heroX = w - 84 + weave * 16;
      const heroY = horizonY + 8 + (reducedMotion ? 0 : Math.abs(Math.cos(t * 5.2)) * -3);
      const lean = reducedMotion ? 0 : weave * 0.14;

      // Ground shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.beginPath();
      ctx.ellipse(heroX + 27, heroY + 51, 17, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      const heroImg = getCachedSpriteImage(activeHero.slug, 'sprint', {
        accentColor: activeHero.accent,
        stride: (t * 3.4) % 1,
      });
      if (heroImg) {
        ctx.save();
        ctx.translate(heroX + 27, heroY + 27);
        ctx.rotate(lean);
        ctx.drawImage(heroImg, -27, -27, 54, 54);
        ctx.restore();
      }

      // 6. Top-left & top-right mini HUD labels
      ctx.fillStyle = '#10B981';
      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.fillText('OUTRUN AI SLOP', 10, 15);

      ctx.fillStyle = activeHero.accent;
      ctx.textAlign = 'right';
      ctx.fillText(`${activeHero.name} · LIVE`, w - 10, 15);
      ctx.textAlign = 'left';

      ctx.restore();
      if (!reducedMotion) {
        raf = requestAnimationFrame(render);
      }
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, []);

  const currentHero = ATTRACT_MASCOTS[activeIndex] ?? ATTRACT_MASCOTS[0];

  return (
    <div className="rounded-xl overflow-hidden border border-[#282C37] bg-[#07080C]">
      <canvas
        ref={canvasRef}
        className="w-full h-[96px] block"
        aria-label="Live 2.5D 3-lane arcade preview"
      />
      <div className="px-2.5 py-1.5 bg-[#0E1016] border-t border-[#1E222D] flex items-center justify-between gap-2 font-mono-hud text-[9px]">
        <span className="text-[#94A3B8] truncate">
          SAMPLE CALL: <span className="text-[#F6F3EC] font-bold">{currentHero.call}</span>
        </span>
        <span className="text-[var(--mint)] font-bold shrink-0">+1 ON-BRAND!</span>
      </div>
    </div>
  );
}

export function ArcadeLobby({
  benchmark,
  challengers,
  founderMode,
  onSelectBrand,
  onSelectChallenger,
  onOpenStudio,
}: {
  benchmark: { ceoRate: number; caughtRate: number; totalCompleted: number; isSample: boolean };
  challengers: ChallengerItem[];
  founderMode: boolean;
  onSelectBrand: (brand: BrandDefinition) => void;
  onSelectChallenger: (challenger: ChallengerItem) => void;
  onOpenStudio: () => void;
}) {
  const [slot7Index, setSlot7Index] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSlot7Index((prev) => (prev + 1) % SLOT7_ARCHETYPES.length);
    }, 2200);
    return () => window.clearInterval(id);
  }, []);

  const safeCeoRate = Math.min(95, Math.max(5, benchmark.ceoRate));
  const safeCaughtRate = 100 - safeCeoRate;
  const activeArchetype = SLOT7_ARCHETYPES[slot7Index] ?? SLOT7_ARCHETYPES[0];

  const studioCTA = (
    <div className="space-y-2">
      <HardwareButton onClick={onOpenStudio} variant="crimson" className="w-full">
        <Plus className="w-4 h-4 stroke-[2.8]" />
        <span>
          {founderMode
            ? 'PUT YOUR BRAND NEXT TO CRED & NOTHING (25s)'
            : 'MINT YOUR OWN BRAND (25s)'}
        </span>
      </HardwareButton>
      <div className="flex items-center justify-center gap-2 font-mono-hud text-[10px] text-[var(--console-muted)]">
        <span>ZERO SIGNUP</span>
        <span aria-hidden="true">·</span>
        <span>SHAREABLE /PLAY LINK</span>
        <span aria-hidden="true">·</span>
        <span>9:16 IG CARD</span>
      </div>
    </div>
  );

  return (
    <div className="px-3.5 py-3.5 space-y-4 pb-8">
      {/* Recessed CRT Hero Window */}
      <CrtScreen className="p-3.5" innerClassName="space-y-3">
        {/* Top Hardware Telemetry Strip */}
        <div className="flex items-center justify-between gap-2 text-[10px] font-mono-hud">
          <span className="inline-flex items-center gap-1.5 text-[var(--mint)] font-bold">
            <span className="w-2 h-2 rounded-full bg-[var(--mint)] shadow-[0_0_8px_#10B981] animate-pulse" />
            CRT-01 // ONLINE
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#191C24] border border-[#2C313E] px-2 py-0.5 text-[var(--amber)] font-bold">
            <Flame className="w-3 h-3" />
            25s · 4 GATES
          </span>
        </div>

        {/* Hero Headline & Subline */}
        <div className="space-y-1.5">
          <h1 className="font-display font-extrabold text-[24px] leading-[1.03] tracking-tight text-[#F6F3EC]">
            CAN YOUR BRAND{' '}
            <span className="text-[#FF4D5E] drop-shadow-[0_0_12px_rgba(230,57,70,0.35)]">
              OUTRUN AI SLOP?
            </span>
          </h1>
          <p className="text-[12px] text-[#CBD5E1] leading-[1.4]">
            Most founders miss at least one gate. Survive 4 real brand calls in 25 seconds—then put{' '}
            <span className="text-[#F6F3EC] font-semibold">YOUR</span> brand on the track.
          </p>
        </div>

        {/* 2.5D Auto-Playing Mini Track Preview + Live Sample Call */}
        <MiniTrackPreview />

        {/* 3-Step Micro-Loop Strip */}
        <div className="grid grid-cols-3 gap-1.5 font-mono-hud text-[9px] text-center">
          <div className="rounded-lg bg-[#14161D] border border-[#252934] py-1.5 px-1 text-[#CBD5E1]">
            <span className="text-[var(--mint)] font-bold">01</span> PICK BRAND
          </div>
          <div className="rounded-lg bg-[#14161D] border border-[#252934] py-1.5 px-1 text-[#CBD5E1]">
            <span className="text-[var(--amber)] font-bold">02</span> 4×6s GATES
          </div>
          <div className="rounded-lg bg-[#14161D] border border-[#252934] py-1.5 px-1 text-[#CBD5E1]">
            <span className="text-[#FF4D5E] font-bold">03</span> FLEX CARD
          </div>
        </div>

        {/* Live Supabase Survival Benchmark Bar */}
        <div className="rounded-xl bg-[#14161D] border border-[#252934] p-2.5 space-y-1.5">
          <div className="flex items-center justify-between gap-2 font-mono-hud text-[10px]">
            <span className="text-[var(--mint)] font-bold truncate">
              {benchmark.isSample
                ? `BENCHMARK: ${safeCeoRate}% HIT 4/4 CEO`
                : `LIVE: ${safeCeoRate}% HIT 4/4 CEO`}
            </span>
            <span className="text-[#F87171] font-bold shrink-0">
              {safeCaughtRate}% CAUGHT BY SLOP
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[#242834] overflow-hidden flex">
            <div
              className="h-full bg-[var(--mint)] transition-all duration-500"
              style={{ width: `${safeCeoRate}%` }}
            />
            <div
              className="h-full bg-[#E63946] transition-all duration-500"
              style={{ width: `${safeCaughtRate}%` }}
            />
          </div>
        </div>
      </CrtScreen>

      {/* LinkedIn / Founder Mode pins Slot #7 right at the top */}
      {founderMode && (
        <section className="rounded-[18px] border-[2.5px] border-[var(--jam)] bg-[var(--console-surface)] p-3 shadow-[0_4px_0_#111114] space-y-2">
          <div className="flex items-center justify-between font-mono-hud text-[10px]">
            <span className="font-bold text-[var(--jam)] flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              FOUNDER FAST-TRACK · SLOT #07
            </span>
            <span className="text-[var(--console-muted)]">25s AI BRAIN</span>
          </div>
          {studioCTA}
        </section>
      )}

      {/* Challenger Strip — Same Shelf as Iconic Brands */}
      <section className="space-y-2">
        <div className="flex items-center justify-between px-0.5">
          <span className="font-mono-hud text-[10px] font-bold uppercase tracking-wider text-[var(--console-muted)] flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--mint)]" />
            INDIE CHALLENGERS MINTED TODAY
          </span>
          <button
            type="button"
            onClick={() => {
              audioSynth.playClick('soft');
              onOpenStudio();
            }}
            className="font-mono-hud text-[10px] font-bold text-[var(--jam)] hover:underline underline-offset-2 inline-flex items-center gap-0.5"
          >
            + ADD YOURS
          </button>
        </div>

        <div className="relative">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1.5 pr-8">
            {challengers.map((item) => (
              <button
                key={item.slug}
                type="button"
                onClick={() => {
                  audioSynth.playSelectCard(false);
                  onSelectChallenger(item);
                }}
                className="console-bevel shrink-0 bg-[var(--console-surface)] rounded-full pl-2 pr-3 py-1.5 flex items-center gap-2 min-h-[38px]"
              >
                <span
                  className="w-6 h-6 rounded-full border border-[var(--console-ink)]/25 flex items-center justify-center shrink-0"
                  style={{ backgroundColor: `${item.accentColor}22` }}
                >
                  <BrandSprite
                    slug={(item.mascotBody as ArchetypeSlug) || 'coffee-cup'}
                    accentColor={item.accentColor}
                    alt={item.brandName}
                    className="w-4 h-4"
                  />
                </span>
                <span className="font-mono-hud text-[11px] font-bold whitespace-nowrap">
                  {item.brandName}
                </span>
                <span className="font-mono-hud text-[10px] text-[var(--console-muted)] whitespace-nowrap">
                  · {item.playCount} runs
                </span>
              </button>
            ))}
          </div>
          <div className="pointer-events-none absolute right-0 top-0 bottom-1.5 w-8 bg-gradient-to-l from-[var(--console-bg)] to-transparent" />
        </div>
      </section>

      {/* 2x3 Iconic Brand Cartridge Grid */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <span className="font-mono-hud text-[10px] font-bold uppercase tracking-wider text-[var(--console-muted)] flex items-center gap-1">
            <Zap className="w-3.5 h-3.5 text-[var(--jam)] fill-[var(--jam)]" />
            SELECT BRAND CARTRIDGE
          </span>
          <span className="font-mono-hud text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--console-surface-muted)] border border-[var(--console-ink)]/20 text-[var(--console-ink)]">
            6 ICONIC · 1-TAP
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {ICONIC_BRANDS.map((brand, index) => (
            <motion.button
              key={brand.slug}
              type="button"
              onClick={() => {
                audioSynth.playSelectCard(true);
                onSelectBrand(brand);
              }}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, delay: index * 0.035, ease: [0.23, 1, 0.32, 1] }}
              className="group console-bevel bg-[var(--console-surface)] rounded-[16px] overflow-hidden text-left flex flex-col justify-between relative"
            >
              {/* Top Cartridge Color Lip + Hardware Grip Ridges */}
              <div
                className="h-3 w-full border-b-[2px] border-[var(--console-ink)] flex items-center justify-between px-2.5"
                style={{ backgroundColor: brand.accentColor }}
              >
                <span className="flex items-center gap-1">
                  <span className="w-3 h-[2px] rounded-full bg-[#111114]/45" />
                  <span className="w-3 h-[2px] rounded-full bg-[#111114]/45" />
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#111114]/60" />
              </div>

              <div className="p-2.5 flex-1 flex flex-col justify-between gap-2">
                {/* ROM Code & Handle */}
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono-hud text-[10px] font-bold text-[var(--console-muted)]">
                    {brand.romCode}
                  </span>
                  <span className="font-mono-hud text-[9px] text-[var(--console-muted)] truncate">
                    {brand.handle}
                  </span>
                </div>

                {/* Recessed Mascot Stage with Subtle Accent Spotlight */}
                <div className="relative h-[74px] w-full rounded-xl bg-[var(--console-bg)] border border-[var(--console-ink)]/15 flex items-center justify-center overflow-hidden">
                  <div
                    className="absolute inset-0 opacity-25 pointer-events-none"
                    style={{
                      background: `radial-gradient(circle at 50% 58%, ${brand.accentColor}, transparent 70%)`,
                    }}
                  />
                  <div
                    className="absolute bottom-2 w-10 h-2 rounded-full bg-[var(--console-ink)]/15 blur-[1px]"
                    aria-hidden="true"
                  />
                  <div
                    className="relative z-10 animate-mascot-sprint"
                    style={{ animationDelay: `${index * 95}ms` }}
                  >
                    <BrandSprite
                      slug={brand.mascotSlug}
                      emotion="sprint"
                      accentColor={brand.accentColor}
                      alt={brand.name}
                      className="w-16 h-16"
                    />
                  </div>
                </div>

                {/* Brand Title + Voice + Run Cue */}
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-display font-extrabold text-[14px] tracking-tight truncate">
                      {brand.name}
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[var(--console-muted)] group-hover:text-[var(--jam)] transition-colors shrink-0" />
                  </div>
                  <div className="text-[11px] text-[var(--console-muted)] leading-tight line-clamp-1">
                    {brand.brief.voice}
                  </div>
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      </section>

      {/* Default Slot #7 Bottom Dock — Blank Mintable Cartridge */}
      {!founderMode && (
        <section className="pt-1">
          <div className="relative overflow-hidden rounded-[18px] border-[2.5px] border-dashed border-[var(--jam)] bg-[var(--console-surface)] p-3.5 space-y-2.5">
            {/* Subtle Holographic Sheen */}
            <div
              className="pointer-events-none absolute inset-y-0 w-24 bg-gradient-to-r from-transparent via-[var(--jam)]/10 to-transparent animate-holo-sweep"
              aria-hidden="true"
            />
            <div className="relative flex items-center justify-between font-mono-hud text-[10px]">
              <span className="font-bold text-[var(--jam)] flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                SLOT #07 · YOUR BRAND
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[var(--console-bg)] border border-[var(--console-ink)]/15 text-[var(--console-muted)] font-bold">
                AI BRAIN GEN
              </span>
            </div>

            <div className="relative flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-[var(--console-bg)] border border-[var(--console-ink)]/15 flex items-center justify-center shrink-0">
                <BrandSprite
                  slug={activeArchetype.slug}
                  emotion="sprint"
                  accentColor={activeArchetype.defaultColor}
                  alt={activeArchetype.label}
                  className="w-9 h-9"
                />
              </div>
              <div className="min-w-0">
                <div className="font-display font-bold text-sm leading-tight">
                  Put your store on the track
                </div>
                <p className="text-[11px] text-[var(--console-muted)] leading-snug mt-0.5">
                  Pick from 8 mascots · Gemini builds 4 tailored brand gates in 25s.
                </p>
              </div>
            </div>

            <div className="relative">{studioCTA}</div>
          </div>
        </section>
      )}

      {/* Mandatory Jammie Colophon & ShopOS Credibility Anchor */}
      <footer className="pt-2 text-center space-y-1">
        <p className="font-mono-hud text-[10px] font-bold text-[var(--console-ink)]">
          Made with Jammie. Join the waitlist.
        </p>
        <p className="font-mono-hud text-[9px] text-[var(--console-muted)]">
          From ShopOS · Backed by $20M from Binny Bansal&apos;s 3STATE Ventures
        </p>
      </footer>
    </div>
  );
}
