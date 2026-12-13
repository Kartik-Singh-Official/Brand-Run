'use client';

import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Check, Sparkles, X } from 'lucide-react';
import { BrandSprite } from '@/components/ui/ConsolePrimitives';
import type { SynchronizedProfileCardData, TradingCardPattern } from '@/data/brandProfileCardsData';

function buildPatternBackgroundStyle(
  pattern: TradingCardPattern,
  fromHex: string,
  toHex: string,
  patternColor: string
): React.CSSProperties {
  const baseGradient = `linear-gradient(155deg, ${fromHex} 0%, ${toHex} 100%)`;

  switch (pattern) {
    case 'stripes':
      return {
        backgroundImage: `repeating-linear-gradient(135deg, ${patternColor} 0 10px, transparent 10px 26px), ${baseGradient}`,
      };
    case 'diagonal-foil':
      return {
        backgroundImage: `repeating-linear-gradient(45deg, ${patternColor} 0 2px, transparent 2px 18px), repeating-linear-gradient(-45deg, ${patternColor} 0 1px, transparent 1px 18px), ${baseGradient}`,
      };
    case 'perforated-steel':
      return {
        backgroundImage: `radial-gradient(${patternColor} 1.6px, transparent 1.6px), ${baseGradient}`,
        backgroundSize: '14px 14px, 100% 100%',
      };
    case 'molecular-mist':
      return {
        backgroundImage: `radial-gradient(circle at 18% 18%, rgba(255,255,255,0.65) 0%, transparent 32%), radial-gradient(circle at 86% 78%, ${patternColor} 0%, transparent 40%), ${baseGradient}`,
      };
    case 'cinema-strips':
      return {
        backgroundImage: `repeating-linear-gradient(-25deg, ${patternColor} 0 6px, transparent 6px 24px), ${baseGradient}`,
      };
    case 'checker-street':
      return {
        backgroundImage: `linear-gradient(45deg, ${patternColor} 25%, transparent 25%), linear-gradient(-45deg, ${patternColor} 25%, transparent 25%), ${baseGradient}`,
        backgroundSize: '20px 20px, 20px 20px, 100% 100%',
      };
    default:
      return {
        backgroundImage: `linear-gradient(${patternColor} 1px, transparent 1px), linear-gradient(90deg, ${patternColor} 1px, transparent 1px), ${baseGradient}`,
        backgroundSize: '18px 18px, 18px 18px, 100% 100%',
      };
  }
}

export function TradingProfileCard({ data }: { data: SynchronizedProfileCardData }) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 30 });
  const { theme } = data;

  const shellStyle = useMemo(
    () =>
      buildPatternBackgroundStyle(
        theme.pattern,
        theme.shellBgFrom,
        theme.shellBgTo,
        theme.shellPatternColor
      ),
    [theme]
  );

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - ny) * 6,
      ry: (nx - 0.5) * 7,
      gx: Math.round(nx * 100),
      gy: Math.round(ny * 100),
    });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0, gx: 50, gy: 30 });
  const headerTextColor = theme.isLightShell ? '#111114' : '#FFFFFF';
  const isPerfect = data.legacyScore4 >= 4;

  return (
    <motion.div
      ref={cardRef}
      initial={{ opacity: 0, y: 12, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.36, ease: [0.23, 1, 0.32, 1] }}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetTilt}
      style={{
        perspective: '1000px',
        transformStyle: 'preserve-3d',
      }}
      className="relative w-full max-w-[368px] mx-auto select-none"
    >
      <div
        className="relative rounded-[24px] border-[3px] p-2.5 overflow-hidden shadow-[0_8px_0_#111114] transition-transform duration-200 ease-out"
        style={{
          ...shellStyle,
          borderColor: theme.shellBorderHex,
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        }}
      >
        {/* Subtle holographic shimmer sweep */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-25 mix-blend-overlay"
          style={{
            background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.18) 38%, transparent 72%)`,
          }}
        />

        {/* Steel rivets for Nothing perforated metal plate */}
        {theme.pattern === 'perforated-steel' && (
          <>
            <span className="pointer-events-none absolute top-2 left-2 w-2.5 h-2.5 rounded-full bg-[#9CA3AF] border border-[#111114] shadow-inner" />
            <span className="pointer-events-none absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-[#9CA3AF] border border-[#111114] shadow-inner" />
            <span className="pointer-events-none absolute bottom-2 left-2 w-2.5 h-2.5 rounded-full bg-[#9CA3AF] border border-[#111114] shadow-inner" />
            <span className="pointer-events-none absolute bottom-2 right-2 w-2.5 h-2.5 rounded-full bg-[#9CA3AF] border border-[#111114] shadow-inner" />
          </>
        )}

        {/* TOP HEADER BAR: Edition # + Game Mode Tag */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-1.5 mb-2 px-0.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              className="px-2 py-0.5 rounded-full text-[8.5px] font-mono-hud font-extrabold tracking-[0.1em] border-[1.5px] whitespace-nowrap shrink-0"
              style={{
                backgroundColor: theme.roleBannerBgHex,
                color: theme.roleBannerTextHex,
                borderColor: theme.isLightShell ? '#111114' : 'rgba(255,255,255,0.28)',
              }}
            >
              {data.editionBadge}
            </span>
            <span
              className="font-mono-hud text-[8.5px] font-extrabold tracking-[0.04em] leading-tight uppercase"
              style={{ color: headerTextColor }}
            >
              {data.gameTitleBadge}
            </span>
          </div>

          <span
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[8px] font-mono-hud font-bold uppercase whitespace-nowrap shrink-0 border"
            style={{
              backgroundColor: isPerfect ? theme.statHighlightBgHex : 'rgba(17,17,20,0.72)',
              color: isPerfect ? theme.statHighlightTextHex : '#FFFFFF',
              borderColor: theme.isLightShell ? '#111114' : 'rgba(255,255,255,0.22)',
            }}
          >
            <Sparkles className="w-2.5 h-2.5 shrink-0" />
            {data.rarityTag}
          </span>
        </div>

        {/* HERO VIEWPORT: Mascot Breaking Finish Ribbon */}
        <div
          className="relative z-10 rounded-[16px] border-[2.5px] overflow-hidden px-3 pt-2.5 pb-2 mb-2"
          style={{
            backgroundColor: theme.viewportBgHex,
            borderColor: theme.viewportBorderHex,
          }}
        >
          {/* Viewport ambient radial highlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-65"
            style={{
              background: `radial-gradient(circle at 50% 45%, ${data.accentColor}22 0%, transparent 72%)`,
            }}
          />

          {/* Top badges inside viewport */}
          <div className="relative z-10 flex items-center justify-between gap-2 mb-1">
            <span className="px-2 py-0.5 rounded-md bg-[#111114] text-white font-mono-hud text-[9px] font-bold tracking-wider uppercase">
              {data.rawScoreLabel}
            </span>
            <span className="font-mono-hud text-[9px] font-bold text-[#111114]/65 uppercase tracking-wider">
              {data.brandHandle}
            </span>
          </div>

          {/* Centerpiece Mascot + Action Finish Ribbon */}
          <div className="relative z-10 h-[108px] flex items-center justify-center">
            {/* Diagonal / wavy action ribbon behind/across mascot */}
            <svg
              viewBox="0 0 320 74"
              className="absolute inset-x-0 top-1/2 -translate-y-1/2 w-full h-[58px] pointer-events-none"
              aria-hidden="true"
            >
              <path
                d="M -10 38 Q 76 14 146 36 L 142 52 Q 72 32 -10 54 Z"
                fill={theme.ribbonHex}
                stroke="#111114"
                strokeWidth="2.5"
              />
              <path
                d="M 176 24 Q 248 48 330 22 L 330 39 Q 250 64 172 41 Z"
                fill={theme.ribbonHex}
                stroke="#111114"
                strokeWidth="2.5"
              />
            </svg>

            <motion.div
              animate={{ y: [0, -4, 0], rotate: [-1.5, 1.5, -1.5] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
              className="relative z-10 w-[96px] h-[96px] drop-shadow-[0_6px_0_rgba(17,17,20,0.28)]"
            >
              <BrandSprite
                slug={data.mascotSlug}
                emotion={data.spriteEmotion}
                accentColor={data.accentColor}
                alt={`${data.brandName} mascot`}
                className="w-full h-full object-contain"
              />
            </motion.div>
          </div>

          {/* Bottom player crest strip inside viewport */}
          <div className="relative z-10 flex items-center justify-between gap-2 pt-1">
            <span className="font-mono-hud text-[8px] font-bold uppercase tracking-wider text-[#111114]/60 leading-tight">
              {data.roleSubline}
            </span>
            <span
              className="px-2 py-0.5 rounded-md border-[1.5px] border-[#111114] font-mono-hud text-[9px] font-extrabold uppercase tracking-wide shrink-0"
              style={{
                backgroundColor: theme.statHighlightBgHex,
                color: theme.statHighlightTextHex,
              }}
            >
              {data.playerBannerName}
            </span>
          </div>
        </div>

        {/* BOLD ROLE BANNER */}
        <div
          className="relative z-10 rounded-xl border-[2px] px-3 py-2 text-center mb-2.5 shadow-[0_3px_0_#111114]"
          style={{
            backgroundColor: theme.roleBannerBgHex,
            color: theme.roleBannerTextHex,
            borderColor: '#111114',
          }}
        >
          <div
            className={`font-display font-extrabold leading-tight tracking-tight uppercase break-words ${
              theme.dotMatrixHeadline
                ? 'font-mono-hud tracking-[0.1em] text-[12px] sm:text-[12.5px]'
                : 'text-[13px] sm:text-[14px]'
            }`}
          >
            {data.roleHeadline}
          </div>
        </div>

        {/* 3-CELL SYNCHRONIZED TELEMETRY STRIP */}
        <div className="relative z-10 grid grid-cols-3 gap-1.5 mb-2">
          {data.metrics.map((metric, idx) => {
            const isCenterHighlight = idx === 1;
            return (
              <div
                key={metric.label}
                className="rounded-xl border-[2px] border-[#111114] px-2 py-1.5 text-center shadow-[0_2px_0_#111114]"
                style={{
                  backgroundColor: isCenterHighlight ? theme.statHighlightBgHex : theme.statBoxBgHex,
                  color: isCenterHighlight ? theme.statHighlightTextHex : theme.statBoxTextHex,
                }}
              >
                <div
                  className={`font-jammie-display font-black leading-none tracking-tight ${
                    metric.value.length >= 5
                      ? 'text-[12.5px] sm:text-[13.5px]'
                      : 'text-[16px] sm:text-[17px]'
                  }`}
                >
                  {metric.value}
                </div>
                <div className="font-mono-hud text-[6.8px] font-bold uppercase tracking-wider opacity-80 mt-0.5 leading-tight">
                  {metric.label}
                </div>
              </div>
            );
          })}
        </div>

        {/* GAME-SYNCHRONIZED QUOTE CARD */}
        <div
          className="relative z-10 rounded-xl border-[2px] px-3 py-2 mb-2"
          style={{
            backgroundColor: theme.quoteBgHex,
            borderColor: '#111114',
            color: theme.quoteTextHex,
            borderLeftWidth: '5px',
            borderLeftColor: theme.quoteBorderHex,
          }}
        >
          <p className="text-[11px] font-medium leading-snug">
            &ldquo;{data.quoteText}&rdquo;
          </p>
          <div
            className="font-mono-hud text-[8px] font-bold uppercase tracking-wider mt-1"
            style={{ color: theme.quoteAccentHex }}
          >
            {data.quoteSubline}
          </div>
        </div>

        {/* 4 GAME-SYNCHRONIZED STATUS PILLS */}
        <div className="relative z-10 grid grid-cols-4 gap-1 mb-2">
          {data.pills.map((pill) => {
            const pass = pill.passed !== false;
            return (
              <div
                key={pill.label}
                className="rounded-full border-[1.5px] px-1 py-1 flex items-center justify-center gap-0.5 font-mono-hud text-[6.8px] sm:text-[7px] font-bold uppercase tracking-tight leading-none text-center"
                style={{
                  backgroundColor: pass ? theme.viewportBgHex : '#FEE2E2',
                  color: pass ? '#111114' : '#991B1B',
                  borderColor: pass ? '#111114' : '#DC2626',
                }}
              >
                {pass ? (
                  <Check className="w-2.5 h-2.5 shrink-0 text-[#059669]" />
                ) : (
                  <X className="w-2.5 h-2.5 shrink-0 text-[#DC2626]" />
                )}
                <span>{pill.label}</span>
              </div>
            );
          })}
        </div>

        {/* COLLECTOR FOOTER STRIP */}
        <div
          className="relative z-10 rounded-xl border-[2px] border-[#111114] px-3 py-1.5 text-center"
          style={{
            backgroundColor: theme.footerBgHex,
            color: theme.footerTextHex,
          }}
        >
          <div className="font-mono-hud text-[7.5px] font-extrabold tracking-[0.11em] uppercase leading-tight">
            {data.footerTagline}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
