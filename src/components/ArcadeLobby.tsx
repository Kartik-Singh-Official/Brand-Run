'use client';

import React, { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { Plus, Sparkles, Zap } from 'lucide-react';
import { ICONIC_BRANDS, type BrandDefinition } from '@/data/iconicBrands';
import type { ChallengerItem } from '@/app/api/stats/route';
import type { ArchetypeSlug } from '@/lib/caricatureSvg';
import { getCachedSpriteImage, syncSpriteManifest } from '@/lib/spriteResolver';
import { audioSynth } from '@/lib/audioSynth';
import { BrandSprite, CrtScreen, HardwareButton } from './ui/ConsolePrimitives';

const ATTRACT_MASCOTS = [
  { slug: 'nothing', accent: '#E5E7EB', name: 'NOTHING' },
  { slug: 'cred', accent: '#D4AF37', name: 'CRED' },
  { slug: 'rapido', accent: '#F9C935', name: 'RAPIDO' },
  { slug: 'zomato', accent: '#E23744', name: 'ZOMATO' },
  { slug: 'minimalist', accent: '#CBD5E1', name: 'MINIMALIST' },
  { slug: 'netflix', accent: '#E50914', name: 'NETFLIX' },
] as const;

function MiniTrackPreview() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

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
      const h = 76;

      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const heroIdx = Math.floor(t / 2.2) % ATTRACT_MASCOTS.length;
      const activeHero = ATTRACT_MASCOTS[heroIdx] ?? ATTRACT_MASCOTS[0];

      // Subtle track stripes
      ctx.fillStyle = '#0B0B0F';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = `${activeHero.accent}44`;
      ctx.lineWidth = 2;
      ctx.setLineDash([12, 12]);
      ctx.lineDashOffset = reducedMotion ? 0 : t * 70;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.34);
      ctx.lineTo(w, h * 0.34);
      ctx.moveTo(0, h * 0.67);
      ctx.lineTo(w, h * 0.67);
      ctx.stroke();
      ctx.setLineDash([]);

      // Trailing AI Slop cloud on left
      const cloudImg = getCachedSpriteImage('ai-slop', 'sprint', { stride: (t * 1.5) % 1 });
      const cloudY = h / 2 - 24 + (reducedMotion ? 0 : Math.sin(t * 4) * 2.5);
      if (cloudImg) {
        ctx.drawImage(cloudImg, 10, cloudY, 84, 46);
      }

      // Cycling iconic mascot dodging lanes on right
      const laneOffset = reducedMotion ? 0 : Math.sin(t * 2.1) * 14;
      const heroImg = getCachedSpriteImage(activeHero.slug, 'sprint', {
        accentColor: activeHero.accent,
        stride: (t * 3.2) % 1,
      });
      if (heroImg) {
        ctx.drawImage(heroImg, w - 74, h / 2 - 26 + laneOffset, 52, 52);
      }

      // Center speed spark + cycling brand tag
      ctx.fillStyle = '#10B981';
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.fillText(`OUTRUN AI SLOP · ${activeHero.name} →`, 102, h / 2 + 4);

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
      className="w-full h-[76px] rounded-xl border border-[#23262F] block"
      aria-label="Live mini 2D arcade preview"
    />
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
  const studioCTA = (
    <div className="space-y-1.5">
      <HardwareButton onClick={onOpenStudio} variant="crimson" className="w-full">
        <Plus className="w-4 h-4 stroke-[2.8]" />
        <span>
          {founderMode
            ? 'PUT YOUR BRAND NEXT TO CRED & NOTHING (25s)'
            : 'MINT YOUR OWN BRAND (25s)'}
        </span>
      </HardwareButton>
      <p className="text-center font-mono-hud text-[10px] text-[var(--console-muted)]">
        ZERO SIGNUP · SHAREABLE /PLAY LINK + 9:16 IG CARD
      </p>
    </div>
  );

  return (
    <div className="px-3.5 py-3.5 space-y-4 pb-8">
      {/* Recessed CRT Hero Window */}
      <CrtScreen className="p-3.5 space-y-2.5">
        <div className="flex items-center justify-between text-[10px] font-mono-hud">
          <span className="flex items-center gap-1.5 text-[var(--mint)] font-bold">
            <span className="w-2 h-2 rounded-full bg-[var(--mint)] animate-pulse" />
            CRT-01 // ONLINE
          </span>
          <span className="text-[var(--amber)] font-bold">25s · 4 GATES</span>
        </div>

        <h1 className="font-display font-extrabold text-[23px] leading-[1.06] tracking-tight text-[#F6F3EC]">
          CAN YOUR BRAND OUTRUN AI SLOP?
        </h1>
        <p className="text-xs text-[#CBD5E1] leading-snug">
          Most founders miss at least one gate. Survive 4 real brand calls—then put yours on the track.
        </p>

        {/* 76px Auto-Playing Mini Track Preview */}
        <MiniTrackPreview />

        {/* Live Supabase Benchmark Ticker */}
        <div className="rounded-lg bg-[#16181F] border border-[#262A34] px-2.5 py-1.5 flex items-center justify-between gap-2 font-mono-hud text-[10px]">
          <span className="text-[var(--mint)] font-bold truncate">
            {benchmark.isSample
              ? `BENCHMARK SEED: ${benchmark.ceoRate}% HIT 4/4 CEO`
              : `LIVE BENCHMARK: ${benchmark.ceoRate}% HIT 4/4 CEO`}
          </span>
          <span className="text-[#F87171] font-bold shrink-0">
            {benchmark.caughtRate}% CAUGHT
          </span>
        </div>
      </CrtScreen>

      {/* LinkedIn / Founder Mode pins Slot #7 right at the top */}
      {founderMode && studioCTA}

      {/* Challenger Strip — Same Shelf as Iconic Brands */}
      <section className="space-y-1.5">
        <div className="flex items-center justify-between px-0.5">
          <span className="font-mono-hud text-[10px] font-bold uppercase tracking-wider text-[var(--console-muted)]">
            INDIE CHALLENGERS MINTED TODAY
          </span>
          <button
            type="button"
            onClick={() => {
              audioSynth.playClick('soft');
              onOpenStudio();
            }}
            className="font-mono-hud text-[10px] font-bold text-[var(--jam)] underline underline-offset-2"
          >
            + ADD YOURS
          </button>
        </div>

        <div className="relative">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 pr-6">
            {challengers.map((item) => (
              <button
                key={item.slug}
                type="button"
                onClick={() => {
                  audioSynth.playSelectCard(false);
                  onSelectChallenger(item);
                }}
                className="console-bevel shrink-0 bg-[var(--console-surface)] rounded-full px-3 py-1.5 flex items-center gap-2 min-h-[38px]"
              >
                <BrandSprite
                  slug={(item.mascotBody as ArchetypeSlug) || 'coffee-cup'}
                  accentColor={item.accentColor}
                  alt={item.brandName}
                  className="w-5 h-5"
                />
                <span className="font-mono-hud text-[11px] font-bold whitespace-nowrap">
                  {item.brandName}
                </span>
                <span className="font-mono-hud text-[10px] text-[var(--console-muted)] whitespace-nowrap">
                  · {item.playCount} runs
                </span>
              </button>
            ))}
          </div>
          <div className="pointer-events-none absolute right-0 top-0 bottom-1 w-8 bg-gradient-to-l from-[var(--console-bg)] to-transparent" />
        </div>
      </section>

      {/* 2x3 Iconic Brand Cartridge Grid */}
      <section className="space-y-2">
        <div className="flex items-center justify-between px-0.5">
          <span className="font-mono-hud text-[10px] font-bold uppercase tracking-wider text-[var(--console-muted)] flex items-center gap-1">
            <Zap className="w-3 h-3 text-[var(--jam)]" />
            SELECT BRAND CARTRIDGE (6 ICONIC)
          </span>
          <span className="font-mono-hud text-[10px] text-[var(--console-muted)]">1-TAP PLAY</span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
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
              transition={{ duration: 0.22, delay: index * 0.03, ease: [0.23, 1, 0.32, 1] }}
              className="console-bevel bg-[var(--console-surface)] rounded-[14px] overflow-hidden text-left flex flex-col justify-between"
            >
              {/* Top Cartridge Color Lip */}
              <div
                className="h-2 w-full border-b-[2px] border-[var(--console-ink)]"
                style={{ backgroundColor: brand.accentColor }}
              />
              <div className="p-2.5 flex-1 flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono-hud text-[10px] font-bold text-[var(--console-muted)]">
                    {brand.romCode}
                  </span>
                  <span
                    className="w-2 h-2 rounded-full border border-[var(--console-ink)]"
                    style={{ backgroundColor: brand.accentColor }}
                  />
                </div>

                {/* Built-in Funky 2D Caricature (or Nano Banana Drop-In PNG) */}
                <div className="h-[68px] w-full rounded-lg bg-[var(--console-bg)] border border-[var(--console-ink)]/15 flex items-center justify-center overflow-hidden">
                  <div
                    className="animate-mascot-sprint"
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

                <div className="min-w-0">
                  <div className="font-display font-extrabold text-sm tracking-tight truncate">
                    {brand.name}
                  </div>
                  <div className="text-[11px] text-[var(--console-muted)] leading-tight line-clamp-1 mt-0.5">
                    {brand.brief.voice}
                  </div>
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      </section>

      {/* Default Slot #7 Bottom Dock */}
      {!founderMode && (
        <section className="pt-1">
          <div className="rounded-[18px] border-[2.5px] border-dashed border-[var(--jam)] bg-[var(--console-surface)] p-3 space-y-2.5">
            <div className="flex items-center justify-between font-mono-hud text-[10px]">
              <span className="font-bold text-[var(--jam)] flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                SLOT #07 · YOUR BRAND
              </span>
              <span className="text-[var(--console-muted)]">AI BRAIN GEN</span>
            </div>
            {studioCTA}
          </div>
        </section>
      )}

      {/* Mandatory Jammie Colophon */}
      <footer className="pt-2 text-center font-mono-hud text-[10px] text-[var(--console-muted)]">
        Made with Jammie. Join the waitlist.
      </footer>
    </div>
  );
}
