'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, Check, Sparkles, X } from 'lucide-react';
import type { BrandDefinition, GateDimension } from '@/data/iconicBrands';
import type { WallRunSummary } from '@/engine/brandWallsTypes';
import { getJammieWaitlistUrl } from '@/lib/urlCodec';
import { audioSynth } from '@/lib/audioSynth';

const DIAGNOSTIC_DIMS: Array<{ dim: GateDimension; label: string }> = [
  { dim: 'buyer', label: 'Identity' },
  { dim: 'brief', label: 'Creator' },
  { dim: 'ai_slop', label: 'AI Slop' },
  { dim: 'rival', label: 'Rival' },
];

export function WaitlistBridge({
  brand,
  summary,
  onWaitlistClick,
}: {
  brand: BrandDefinition;
  summary: WallRunSummary;
  onWaitlistClick: (missedGate?: string) => void;
}) {
  const [founderBrand, setFounderBrand] = useState(brand.isCustom ? brand.name : '');
  const [showFixMode, setShowFixMode] = useState<'after' | 'before'>('after');

  const missedItem = summary.wallHistory.find((h) => !h.isCorrect);
  const sampleItem = missedItem || summary.wallHistory[summary.wallHistory.length - 1];
  const offBrandChoice = sampleItem
    ? sampleItem.scenario.choices.find((c) => !c.isCorrect)
    : null;
  const onBrandChoice = sampleItem
    ? sampleItem.scenario.choices[sampleItem.scenario.correctIndex]
    : null;

  const waitlistUrl = getJammieWaitlistUrl(
    summary.legacyScore4,
    brand.slug,
    summary.missedDimension,
    founderBrand
  );

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="rounded-[18px] bg-[var(--console-surface)] border-[2.5px] border-[var(--console-ink)] p-3 shadow-[0_4px_0_#111114] space-y-2.5"
    >
      <div className="flex items-center justify-between font-mono-hud text-[10px] text-[var(--console-muted)]">
        <span className="font-bold flex items-center gap-1 text-[var(--console-ink)]">
          <Sparkles className="w-3 h-3 text-[var(--jam)]" />
          JAMMIE BRAND BRAIN DIAGNOSTIC
        </span>
        <span className="w-2 h-2 rounded-full bg-[var(--jam)] animate-pulse" />
      </div>

      {/* 4-Light Brand Brain Diagnostic Strip */}
      <div className="grid grid-cols-4 gap-1.5">
        {DIAGNOSTIC_DIMS.map(({ dim, label }) => {
          const matching = summary.wallHistory.filter((h) => h.scenario.dimension === dim);
          const passed = matching.length > 0 && matching.every((h) => h.isCorrect);
          return (
            <div
              key={dim}
              className={`rounded-lg border-[2px] border-[var(--console-ink)] px-1.5 py-1.5 font-mono-hud text-[10px] font-bold flex items-center justify-center gap-1 whitespace-nowrap ${
                passed ? 'bg-[#A7F3D0] text-[#064E3B]' : 'bg-[#FECACA] text-[#7F1D1D]'
              }`}
            >
              {passed ? <Check className="w-3 h-3 shrink-0" /> : <X className="w-3 h-3 shrink-0" />}
              <span>{label}</span>
            </div>
          );
        })}
      </div>

      {/* Interactive Live Jammie Before/After Brand Fix */}
      {sampleItem && offBrandChoice && onBrandChoice && (
        <div className="rounded-xl bg-[#111114] text-[#F6F3EC] border-[2px] border-[#111114] p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono-hud text-[9px] font-bold text-[#FDE047] uppercase">
              {missedItem
                ? `FIXING YOUR ${missedItem.scenario.category} LEAK`
                : 'HOW JAMMIE GUARDS THIS CALL'}
            </span>
            <div className="inline-flex rounded-lg bg-white/10 p-0.5 font-mono-hud text-[9px] font-bold">
              <button
                type="button"
                onClick={() => {
                  audioSynth.playTabSwitch();
                  setShowFixMode('before');
                }}
                className={`px-2 py-0.5 rounded-md transition ${
                  showFixMode === 'before' ? 'bg-[#E63946] text-white' : 'text-white/60'
                }`}
              >
                SLOP
              </button>
              <button
                type="button"
                onClick={() => {
                  audioSynth.playTabSwitch();
                  setShowFixMode('after');
                }}
                className={`px-2 py-0.5 rounded-md transition ${
                  showFixMode === 'after' ? 'bg-[#10B981] text-[#111114]' : 'text-white/60'
                }`}
              >
                JAMMIE ✓
              </button>
            </div>
          </div>

          <motion.div
            key={showFixMode}
            initial={{ opacity: 0.4, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16 }}
            className={`rounded-lg px-2.5 py-2 border text-xs font-semibold flex items-center justify-between gap-2 ${
              showFixMode === 'after'
                ? 'bg-[#064E3B]/70 border-[#10B981] text-[#ECFDF5]'
                : 'bg-[#7F1D1D]/70 border-[#E63946] text-[#FEE2E2]'
            }`}
          >
            <span className="leading-snug">
              {showFixMode === 'after' ? onBrandChoice.label : offBrandChoice.label}
            </span>
            <span className="font-mono-hud text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-black/30 shrink-0">
              {showFixMode === 'after' ? 'ON-BRAND ✓' : 'OFF-BRAND ✕'}
            </span>
          </motion.div>
        </div>
      )}

      <p className="text-xs leading-relaxed font-medium text-[var(--console-ink)]">
        {summary.waitlistPivot}
      </p>

      {brand.isCustom && brand.customAudit?.missingGaps && brand.customAudit.missingGaps.length > 0 && (
        <div className="rounded-xl bg-[#FEF2F2] border-[1.5px] border-[#DC2626] p-2.5 space-y-1">
          <div className="font-mono-hud text-[9px] font-extrabold text-[#991B1B] uppercase">
            WHAT&apos;S MISSING IN {brand.name.toUpperCase()} · FULFILLED BY JAMMIE:
          </div>
          {brand.customAudit.missingGaps.slice(0, 3).map((gap) => (
            <div key={gap} className="text-[11px] font-semibold text-[#7F1D1D] leading-snug flex items-start gap-1">
              <span className="text-[#DC2626]">✕</span>
              <span>{gap}</span>
            </div>
          ))}
        </div>
      )}

      {/* Optional Zero-Friction Founder Store / @Handle Pre-fill */}
      <div className="rounded-xl bg-[var(--console-bg)] border-[2px] border-[var(--console-ink)] px-3 py-2 flex items-center gap-2">
        <span className="font-mono-hud text-[9px] font-extrabold text-[var(--jam)] shrink-0">
          YOUR BRAND:
        </span>
        <input
          type="text"
          maxLength={44}
          value={founderBrand}
          onChange={(e) => setFounderBrand(e.target.value)}
          placeholder="@handle or yourstore.com (optional)"
          className="w-full bg-transparent text-xs sm:text-sm font-semibold outline-none placeholder:text-[var(--console-muted)]/70"
        />
      </div>

      <motion.a
        whileTap={{ scale: 0.98 }}
        href={waitlistUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => {
          audioSynth.playWaitlistClick();
          onWaitlistClick(summary.missedDimension);
        }}
        className="console-bevel w-full min-h-[48px] px-4 py-2.5 rounded-[14px] bg-[#0D7A56] text-white font-mono-hud font-bold text-xs sm:text-sm flex items-center justify-center gap-2 text-center shadow-[0_4px_0_#111114]"
      >
        <span>
          {founderBrand.trim()
            ? `Lock ${founderBrand.trim()} Into Jammie Waitlist`
            : summary.waitlistCta}
        </span>
        <ArrowUpRight className="w-4 h-4 shrink-0" />
      </motion.a>

      <div className="pt-1 border-t border-[var(--console-ink)]/15 text-center space-y-0.5">
        <div className="font-mono-hud text-[10px] font-bold text-[var(--console-ink)]">
          Made with Jammie. Join the waitlist.
        </div>
        <div className="font-mono-hud text-[9px] text-[var(--console-muted)]">
          From ShopOS · Backed by $20M from Binny Bansal&apos;s 3STATE Ventures
        </div>
      </div>
    </motion.section>
  );
}
