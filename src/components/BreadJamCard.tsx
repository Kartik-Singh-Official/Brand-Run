'use client';

import React, { useId, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import type { BrandDefinition } from '@/data/iconicBrands';
import type { WallRunSummary } from '@/engine/brandWallsTypes';
import type { DuelVerdict, FounderDiagnosis } from '@/lib/founderDiagnosis';
import {
  BREAD_INNER_PATH,
  BREAD_OUTER_PATH,
  deriveGatePillStates,
  getBreadJamSkin,
  getBreadRoleLines,
} from '@/lib/breadJamTheme';

interface BreadJamCardProps {
  brand: BrandDefinition;
  summary: WallRunSummary;
  diagnosis: FounderDiagnosis;
  duel: DuelVerdict | null;
  playerName?: string;
  mode?: 'foil' | 'cutout';
}

export function BreadJamCard({
  brand,
  summary,
  diagnosis,
  duel,
  playerName,
  mode = 'foil',
}: BreadJamCardProps) {
  const rawUid = useId().replace(/:/g, '');
  const strokeGradId = `metal-stroke-${rawUid}`;
  const fillGradId = `metal-fill-${rawUid}`;
  const studDomeId = `stud-dome-${rawUid}`;
  const studPatternId = `stud-plate-${rawUid}`;

  const skin = useMemo(() => getBreadJamSkin(brand), [brand]);
  const gatePills = useMemo(() => deriveGatePillStates(summary), [summary]);

  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 28 });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rotateX: (0.5 - py) * 7,
      rotateY: (px - 0.5) * 7,
      glareX: Math.round(px * 100),
      glareY: Math.round(py * 100),
    });
  };

  const resetTilt = () => setTilt({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 28 });

  // Dynamic progress bars inside the bread slice reflect actual strategy performance
  const avgEquity = Math.round(
    Object.values(summary.attributes).reduce((acc, v) => acc + v, 0) / 6
  );
  const bar1Pct = Math.max(24, Math.min(100, summary.strongestAttribute.value));
  const bar2Pct = Math.max(18, Math.min(100, avgEquity));
  const bar3Pct = Math.max(14, Math.min(100, summary.weakestAttribute.value));

  const [roleLine1, roleLine2] = useMemo(
    () => getBreadRoleLines(brand, summary),
    [brand, summary]
  );

  const aiSlopPct = Math.max(0, Math.round((1 - summary.legacyScore4 / 4) * 100));
  const topPillText = duel ? duel.shortBadge : diagnosis.percentileBadge;
  const isCutout = mode === 'cutout';

  // Deterministic 45-tile emoji backdrop grid matching Stitch's 9-col tilted wall
  const emojiGrid = useMemo(() => {
    if (skin.emojis.length === 0) return [];
    return Array.from({ length: 45 }, (_, i) => skin.emojis[i % skin.emojis.length]);
  }, [skin.emojis]);

  const metallicSurfaceBg = `linear-gradient(125deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0) 28%, rgba(255,255,255,0.18) 48%, rgba(255,255,255,0) 68%, rgba(255,255,255,0.16) 100%), linear-gradient(165deg, ${skin.cardStops[0]} 0%, ${skin.cardStops[1]} 32%, ${skin.cardStops[2]} 58%, ${skin.cardStops[3]} 82%, ${skin.cardStops[4]} 100%)`;

  const cutoutCheckerBg =
    'repeating-conic-gradient(#EBE6DC 0% 25%, #F8F5EE 0% 50%) 50% / 18px 18px';

  return (
    <motion.div
      initial={{ opacity: 0, y: 12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.34, ease: [0.23, 1, 0.32, 1] }}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetTilt}
      onPointerCancel={resetTilt}
      style={{
        transform: `perspective(950px) rotateX(${tilt.rotateX.toFixed(2)}deg) rotateY(${tilt.rotateY.toFixed(2)}deg)`,
        transition: 'transform 180ms cubic-bezier(0.23, 1, 0.32, 1)',
        background: isCutout ? cutoutCheckerBg : metallicSurfaceBg,
        borderColor: isCutout ? '#111114' : skin.borderHex,
        color: skin.textHex,
        boxShadow: isCutout
          ? '0 8px 0 #111114, 0 16px 28px rgba(0,0,0,0.18)'
          : '0 10px 0 #111114, 0 18px 34px rgba(0,0,0,0.28), inset 0 1px 1px rgba(255,255,255,0.6), inset 0 -2px 6px rgba(0,0,0,0.32)',
      }}
      className="relative w-full max-w-[360px] mx-auto aspect-[2/3] select-none overflow-hidden rounded-[22px] border-[2px]"
      aria-label={`${brand.name} Bread and Jam Verdict Card`}
    >
      {/* Background Texture: Hidden in transparent Bread Sticker cutout preview */}
      {!isCutout &&
        (skin.useStudPlate ? (
          <svg className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
            <defs>
              <radialGradient id={studDomeId} cx="0.32" cy="0.3" r="0.68">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="38%" stopColor="#D2D7DF" />
                <stop offset="75%" stopColor="#7D8694" />
                <stop offset="100%" stopColor="#4A525E" />
              </radialGradient>
              <pattern id={studPatternId} width="44" height="38" patternUnits="userSpaceOnUse">
                <circle cx="11.8" cy="10.2" r="5" fill="#1F242D" opacity="0.28" />
                <circle
                  cx="11"
                  cy="9.5"
                  r="4.8"
                  fill={`url(#${studDomeId})`}
                  stroke="#5C6470"
                  strokeWidth="0.4"
                />
                <circle cx="33.8" cy="29.2" r="5" fill="#1F242D" opacity="0.28" />
                <circle
                  cx="33"
                  cy="28.5"
                  r="4.8"
                  fill={`url(#${studDomeId})`}
                  stroke="#5C6470"
                  strokeWidth="0.4"
                />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#${studPatternId})`} />
          </svg>
        ) : (
          <div
            className="absolute -inset-6 grid grid-cols-9 gap-x-2.5 gap-y-4 -rotate-[8deg] scale-110 opacity-[0.22] pointer-events-none text-[16px] leading-none"
            aria-hidden="true"
          >
            {emojiGrid.map((emoji, idx) => (
              <span key={idx} className="text-center">
                {emoji}
              </span>
            ))}
          </div>
        ))}

      {/* Brushed Foil Micro-Grain + Diagonal Specular Sweep (Foil card only) */}
      {!isCutout && (
        <>
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundImage:
                'repeating-linear-gradient(90deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 1px, rgba(0,0,0,0.04) 1px, rgba(0,0,0,0.04) 2px)',
            }}
          />
          <div className="absolute -inset-x-10 top-6 h-32 -rotate-12 bg-gradient-to-b from-white/30 via-white/10 to-transparent pointer-events-none" />
        </>
      )}
      <div
        className="pointer-events-none absolute inset-0 z-30 transition-opacity duration-200"
        style={{
          background: `radial-gradient(circle at ${tilt.glareX}% ${tilt.glareY}%, rgba(255,255,255,0.24), transparent 52%)`,
        }}
      />
      {!isCutout && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden z-30">
          <div className="w-1/2 h-full bg-gradient-to-r from-transparent via-white/20 to-transparent animate-holo-sweep" />
        </div>
      )}

      {/* Top Editorial Header */}
      <header className="relative z-20 pt-[4.5%] px-5 text-center">
        <p
          className="font-mono-hud text-[10px] font-bold tracking-widest uppercase mb-0.5"
          style={{
            color: isCutout ? '#111114' : skin.kickerHex,
            textShadow:
              isCutout || skin.isLightSurface
                ? '0 1px 4px rgba(255,255,255,0.9)'
                : '0 2px 6px rgba(0,0,0,0.8)',
          }}
        >
          {isCutout
            ? `TRANSPARENT BREAD STICKER · ${brand.name.toUpperCase()}`
            : `${brand.name.toUpperCase()} · ${
                playerName?.trim() ? playerName.trim().toUpperCase() : 'IN'
              } · GATE ${String(summary.legacyScore4).padStart(2, '0')} / 04`}
        </p>
        <h2
          className="font-editorial text-[21px] sm:text-[22px] leading-[1.08] font-semibold italic tracking-tight"
          style={{
            color: isCutout ? '#111114' : skin.textHex,
            textShadow:
              isCutout || skin.isLightSurface
                ? '0 1px 6px rgba(255,255,255,0.9)'
                : '0 2px 8px rgba(0,0,0,0.7)',
          }}
        >
          {skin.taglineLine1}
          <br />
          {skin.taglineLine2}
        </h2>
      </header>

      {/* Centerpiece Metallic Foil Bread Slice + Callout Line */}
      <svg
        viewBox="0 0 360 320"
        className="relative z-10 w-full h-[54.8%] -mt-1"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={strokeGradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={skin.strokeStops[0]} />
            <stop offset="35%" stopColor={skin.strokeStops[1]} />
            <stop offset="55%" stopColor={skin.strokeStops[2]} />
            <stop offset="85%" stopColor={skin.strokeStops[3]} />
            <stop offset="100%" stopColor={skin.strokeStops[4]} />
          </linearGradient>
          <linearGradient id={fillGradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={skin.breadFillStops[0]} />
            <stop offset="50%" stopColor={skin.breadFillStops[1]} />
            <stop offset="100%" stopColor={skin.breadFillStops[2]} />
          </linearGradient>
        </defs>
        <path
          d={BREAD_OUTER_PATH}
          fill={`url(#${fillGradId})`}
          stroke={`url(#${strokeGradId})`}
          strokeWidth="2.2"
        />
        <path
          d={BREAD_INNER_PATH}
          fill="none"
          stroke={skin.dashHex}
          strokeOpacity={skin.dashOpacity}
          strokeWidth="1.2"
          strokeDasharray="3 3"
        />
        <line x1="274" y1="128" x2="360" y2="108" stroke={skin.dashHex} strokeWidth="1.4" />
        <circle
          cx="274"
          cy="128"
          r="4"
          fill={skin.dotFillHex}
          stroke={skin.dotStrokeHex}
          strokeWidth="1.6"
        />
      </svg>

      {/* Floating Left Pill Overlapping Bread Ear */}
      <div
        className="absolute left-[3.8%] top-[22.4%] z-30 flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 shadow-[0_6px_16px_rgba(0,0,0,0.28),inset_0_1px_0_rgba(255,255,255,0.95)] border border-black/15"
        style={{
          background: `linear-gradient(180deg, ${skin.readyCardFrom} 0%, ${skin.readyCardTo} 100%)`,
          color: skin.readyCardTextHex,
        }}
      >
        <span
          className="text-[12px] font-bold leading-none"
          style={{ color: summary.legacyScore4 >= 3 ? '#15803D' : '#C4121A' }}
        >
          {summary.legacyScore4 >= 3 ? '↗' : '↘'}
        </span>
        <span className="font-display text-[10.5px] font-extrabold uppercase tracking-wide whitespace-nowrap">
          {topPillText}
        </span>
      </div>

      {/* Bread Interior Content */}
      <div className="absolute inset-x-[27.8%] top-[23.6%] z-20 flex flex-col gap-2">
        {/* 3 Dynamic Progress / Jam Equity Bars */}
        <div className="flex flex-col gap-1.5 pl-[14%]">
          <div
            className="h-3 w-full rounded-full overflow-hidden shadow-[0_2px_6px_rgba(0,0,0,0.22)]"
            style={{ background: skin.isLightSurface ? 'rgba(255,255,255,0.38)' : 'rgba(0,0,0,0.24)' }}
          >
            <motion.div
              initial={{ width: '0%' }}
              animate={{ width: `${bar1Pct}%` }}
              transition={{ duration: 0.55, delay: 0.1, ease: [0.23, 1, 0.32, 1] }}
              className="h-full rounded-full"
              style={{
                background: `linear-gradient(180deg, ${skin.barTopFrom} 0%, ${skin.barTopTo} 100%)`,
              }}
            />
          </div>
          <div
            className="h-3 w-full rounded-full overflow-hidden border"
            style={{
              background: skin.isLightSurface ? 'rgba(255,255,255,0.34)' : 'rgba(0,0,0,0.2)',
              borderColor: skin.pillBorderHex,
            }}
          >
            <motion.div
              initial={{ width: '0%' }}
              animate={{ width: `${bar2Pct}%` }}
              transition={{ duration: 0.55, delay: 0.16, ease: [0.23, 1, 0.32, 1] }}
              className="h-full rounded-full opacity-95"
              style={{ backgroundColor: skin.barMidFill }}
            />
          </div>
          <div
            className="h-3 w-full rounded-full overflow-hidden border"
            style={{
              background: skin.isLightSurface ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.16)',
              borderColor: skin.pillBorderHex,
            }}
          >
            <motion.div
              initial={{ width: '0%' }}
              animate={{ width: `${bar3Pct}%` }}
              transition={{ duration: 0.55, delay: 0.22, ease: [0.23, 1, 0.32, 1] }}
              className="h-full rounded-full"
              style={{ backgroundColor: skin.barLowFill }}
            />
          </div>
        </div>

        {/* Stitch Hero Role Verdict Headline (Zero Squishing) */}
        <div className="mt-3 flex flex-col items-start gap-2">
          <h1
            className="font-display text-[19px] sm:text-[21px] font-extrabold leading-[1.04] uppercase tracking-tight"
            style={{
              color: skin.textHex,
              textShadow: skin.isLightSurface
                ? '0 1px 0 rgba(255,255,255,0.65)'
                : '0 2px 6px rgba(0,0,0,0.48)',
            }}
          >
            {roleLine1}
            <br />
            {roleLine2}
          </h1>

          <div className="flex items-center gap-1.5 self-end">
            <span
              className="font-mono-hud text-[9px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border"
              style={{
                backgroundColor: skin.slopBadgeBg,
                borderColor: skin.slopBadgeBorder,
                color: skin.slopBadgeText,
              }}
            >
              {aiSlopPct}% AI SLOP · {summary.legacyScore4}/4
            </span>
          </div>
        </div>
      </div>

      {/* Heart + Floating Right Founder DNA Card */}
      <div className="relative z-30 -mt-3 px-6 flex items-center justify-between">
        <svg
          className="w-6 h-6 ml-11"
          viewBox="0 0 24 24"
          fill={summary.legacyScore4 >= 4 ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth="1.7"
          style={{
            color: skin.dashHex,
            filter: skin.isLightSurface
              ? 'drop-shadow(0 1px 0 rgba(255,255,255,0.6))'
              : 'drop-shadow(0 2px 4px rgba(0,0,0,0.35))',
          }}
        >
          <path d="M12 21s-6.8-4.4-9.2-8.2C.9 9.7 2.2 5.6 5.8 4.4c2.2-.7 4.5.1 6.2 2 1.7-1.9 4-2.7 6.2-2 3.6 1.2 4.9 5.3 3 8.4C18.8 16.6 12 21 12 21z" />
        </svg>

        <div
          className="flex items-center gap-2 rounded-xl px-2.5 py-1.5 shadow-[0_6px_18px_rgba(0,0,0,0.3),inset_0_1px_0_rgba(255,255,255,0.95)] border border-black/15"
          style={{
            background: `linear-gradient(180deg, ${skin.readyCardFrom} 0%, ${skin.readyCardTo} 100%)`,
            color: skin.readyCardTextHex,
          }}
        >
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center font-display text-[11px] font-extrabold border border-white/30"
            style={{
              background: `linear-gradient(135deg, ${skin.monogramBgFrom} 0%, ${skin.monogramBgTo} 100%)`,
              color: skin.monogramTextHex,
            }}
          >
            {skin.monogram}
          </div>
          <div className="leading-tight pr-1">
            <div
              className="font-mono-hud text-[8.5px] uppercase font-bold"
              style={{ color: skin.readyMutedHex }}
            >
              founder dna
            </div>
            <div className="font-display text-[11.5px] font-extrabold uppercase">
              {diagnosis.brainMatchPct}% <span style={{ color: skin.readyStarHex }}>✦</span>
            </div>
          </div>
        </div>
      </div>

      {/* 4 Gate Pills Row (Hidden on Cutout Sticker mode so silhouette stays pure bread) */}
      <div
        className={`relative z-20 mt-3 px-6 grid grid-cols-4 gap-1.5 ${
          isCutout ? 'opacity-0 pointer-events-none' : ''
        }`}
      >
        {gatePills.map((pill) => {
          const isMiss = pill.passed === false;
          const symbol = pill.passed === null ? '·' : pill.passed ? '✓' : '✕';
          return (
            <span
              key={pill.dimension}
              className={`text-center font-mono-hud text-[9.5px] font-bold uppercase py-1 rounded-full border ${
                pill.dimension === 'rival' ? 'border-dashed' : ''
              }`}
              style={{
                borderColor: isMiss ? '#EF4444' : skin.pillBorderHex,
                backgroundColor: isMiss ? 'rgba(220,38,38,0.22)' : skin.pillBg,
                color: skin.pillTextHex,
              }}
            >
              {symbol} {pill.shortLabel}
            </span>
          );
        })}
      </div>

      {/* Bottom Chunky Metallic CTA Pill */}
      <footer className={`relative z-20 mt-3 px-6 ${isCutout ? 'opacity-0 pointer-events-none' : ''}`}>
        <div
          className="w-full rounded-full py-2 px-3.5 flex items-center justify-center gap-1.5 shadow-[0_6px_14px_rgba(0,0,0,0.28),inset_0_1px_0_rgba(255,255,255,0.85)] border border-white/25"
          style={{
            background: `linear-gradient(180deg, ${skin.ctaFrom} 0%, ${skin.ctaVia} 50%, ${skin.ctaTo} 100%)`,
            color: skin.ctaTextHex,
          }}
        >
          <span
            className="font-mono-hud text-[8.5px] sm:text-[9px] font-bold uppercase tracking-wider truncate"
            style={{ color: skin.ctaLeftHex }}
          >
            we pull founders
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-display text-[9px] sm:text-[9.5px] font-extrabold uppercase tracking-wide truncate">
            jammie pulls customers
          </span>
        </div>
      </footer>
    </motion.div>
  );
}
