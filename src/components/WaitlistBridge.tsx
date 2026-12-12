'use client';

import React from 'react';
import { ArrowUpRight, Check, X } from 'lucide-react';
import type { BrandDefinition, ExecutiveVerdict } from '@/data/iconicBrands';
import type { GatePlayResult } from '@/lib/canvasExporter';
import { getJammieWaitlistUrl } from '@/lib/urlCodec';
import { audioSynth } from '@/lib/audioSynth';

export function WaitlistBridge({
  brand,
  verdict,
  results,
  onWaitlistClick,
}: {
  brand: BrandDefinition;
  verdict: ExecutiveVerdict;
  results: GatePlayResult[];
  onWaitlistClick: (missedGate?: string) => void;
}) {
  const firstMissed = results.find((r) => !r.isCorrect);
  const waitlistUrl = getJammieWaitlistUrl(
    verdict.score,
    brand.slug,
    firstMissed?.gate.dimension
  );

  return (
    <section className="rounded-[18px] bg-[var(--console-surface)] border-[2.5px] border-[var(--console-ink)] p-3.5 shadow-[0_4px_0_#111114] space-y-3">
      <div className="flex items-center justify-between font-mono-hud text-[10px] text-[var(--console-muted)]">
        <span className="font-bold">BRAND BRAIN DIAGNOSTIC</span>
        <span className="w-2 h-2 rounded-full bg-[var(--jam)]" />
      </div>

      {/* 4-Light Brand Brain Diagnostic Strip */}
      <div className="grid grid-cols-4 gap-1.5">
        {results.map((r) => {
          const shortLabel =
            r.gate.dimension === 'ai_slop'
              ? 'AI Slop'
              : r.gate.dimensionLabel.split(' ')[0];
          return (
            <div
              key={r.gate.id}
              className={`rounded-lg border-[2px] border-[var(--console-ink)] px-1.5 py-1.5 font-mono-hud text-[10px] font-bold flex items-center justify-center gap-1 whitespace-nowrap ${
                r.isCorrect
                  ? 'bg-[#A7F3D0] text-[#064E3B]'
                  : 'bg-[#FDE68A] text-[#78350F]'
              }`}
            >
              {r.isCorrect ? <Check className="w-3 h-3 shrink-0" /> : <X className="w-3 h-3 shrink-0" />}
              <span>{shortLabel}</span>
            </div>
          );
        })}
      </div>

      {/* Slot #7 Guest Session Escalator */}
      {brand.isCustom && (
        <div className="rounded-lg bg-[#111114] text-[#F6F3EC] border border-[#2C313A] px-2.5 py-1.5 font-mono-hud text-[10px] flex items-center justify-between gap-2">
          <span className="text-[var(--amber)] font-bold">● GUEST SESSION · LOCAL TAB</span>
          <span>SAVE {brand.name.toUpperCase()}</span>
        </div>
      )}

      {/* Score-Matched Psychological Pivot */}
      <p className="text-xs leading-relaxed font-medium text-[var(--console-ink)]">
        {verdict.waitlistPivot}
      </p>

      {/* Primary Jammie Waitlist CTA */}
      <a
        href={waitlistUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => {
          audioSynth.playWaitlistClick();
          onWaitlistClick(firstMissed?.gate.dimension);
        }}
        className="console-bevel w-full min-h-[48px] px-4 py-2.5 rounded-[14px] bg-[#0D7A56] text-white font-mono-hud font-bold text-xs sm:text-sm flex items-center justify-center gap-2 text-center"
      >
        <span>
          {brand.isCustom
            ? `Save ${brand.name}'s Brand Brain in Jammie → Join Waitlist`
            : verdict.waitlistCta}
        </span>
        <ArrowUpRight className="w-4 h-4 shrink-0" />
      </a>

      {/* Credibility Anchor + Mandatory Attribution */}
      <div className="pt-1 border-t border-[var(--console-ink)]/15 text-center space-y-0.5">
        <div className="font-mono-hud text-[10px] font-bold text-[var(--console-ink)]">
          Made with Jammie. Join the waitlist.
        </div>
        <div className="font-mono-hud text-[9px] text-[var(--console-muted)]">
          From ShopOS · Backed by $20M from Binny Bansal&apos;s 3STATE Ventures
        </div>
      </div>
    </section>
  );
}
