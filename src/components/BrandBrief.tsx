'use client';

import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Play, Swords } from 'lucide-react';
import { getJammieWaitlistUrl } from '@/lib/urlCodec';
import type { BrandDefinition } from '@/data/iconicBrands';
import { preloadBrandSprites } from '@/lib/spriteResolver';
import { audioSynth } from '@/lib/audioSynth';
import { voiceManager } from '@/lib/voiceManager';
import Avatar from './cartoon-avatar/avatar/Avatar';
import { seedFounderAvatar } from './cartoon-avatar/util/founderAvatar';
import { BrandSprite, CrtScreen, HardwareButton } from './ui/ConsolePrimitives';
import { getBrandGameTitle } from '@/data/iconicBrandCards';

export function BrandBrief({
  brand,
  referralChallenge,
  onStartRun,
  onBack,
  onWaitlistClick,
}: {
  brand: BrandDefinition;
  referralChallenge?: { by: string; score: number } | null;
  onStartRun: () => void;
  onBack: () => void;
  onWaitlistClick?: () => void;
}) {
  useEffect(() => {
    preloadBrandSprites(brand.mascotSlug, brand.accentColor);
    voiceManager.preloadEssential();
    audioSynth.playBriefEnter();
    voiceManager.play('get-ready', {
      delayMs: 140,
      cooldownMs: 2500,
      dedupeToken: `brief-${brand.slug}`,
    });
  }, [brand.mascotSlug, brand.accentColor, brand.slug]);

  return (
    <div className="px-3.5 py-4 flex-1 flex flex-col justify-between gap-4">
      <div className="space-y-3.5">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              audioSynth.playBack();
              onBack();
            }}
            className="console-bevel h-9 px-3 rounded-xl bg-[var(--console-surface)] flex items-center gap-1.5 font-mono-hud text-[11px] font-bold"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>DECK</span>
          </button>
          <span className="font-mono-hud text-[11px] font-bold px-2.5 py-1 rounded-full bg-[var(--console-surface)] border border-[var(--console-ink)]">
            {brand.romCode} · {brand.handle}
          </span>
        </div>

        {/* Inbound Referral Challenge Header */}
        {referralChallenge && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-xl bg-[var(--jam)] text-white border-[2.5px] border-[var(--console-ink)] p-2.5 flex items-center gap-2.5 shadow-[0_4px_0_#111114]"
          >
            <div className="w-11 h-11 rounded-full bg-white/15 border border-white/40 overflow-hidden shrink-0 flex items-center justify-center">
              <Avatar
                settings={seedFounderAvatar(
                  referralChallenge.by,
                  referralChallenge.score >= 4
                    ? 'ceo'
                    : referralChallenge.score === 3
                      ? 'md'
                      : referralChallenge.score === 2
                        ? 'probation'
                        : 'intern'
                )}
                className="w-11 h-11"
              />
            </div>
            <div className="text-xs leading-snug flex-1">
              <div className="font-mono-hud font-bold uppercase text-[10px] opacity-90 flex items-center gap-1">
                <Swords className="w-3 h-3" />
                DIRECT FRIEND CHALLENGE
              </div>
              <div className="font-bold">
                {referralChallenge.by} scored {referralChallenge.score}/4 — Think you can beat it?
              </div>
            </div>
          </motion.div>
        )}

        {/* CRT Mascot Spotlight */}
        <CrtScreen className="p-4 text-center space-y-2.5">
          <div className="flex items-center justify-between font-mono-hud text-[10px]">
            <span className="text-[var(--mint)] font-bold">● 3-SECOND BRIEF</span>
            <span className="text-[#CBD5E1]">
              {brand.slug === 'nothing'
                ? 'GLYPH CHASE · 2D MAZE'
                : brand.slug === 'netflix'
                  ? 'STREAMVERSE · 2D MAZE'
                  : 'READY IN GATE 1'}
            </span>
          </div>

          <div className="relative h-[132px] flex items-center justify-center">
            <div
              className="absolute w-28 h-28 rounded-full blur-2xl opacity-35"
              style={{ backgroundColor: brand.accentColor }}
            />
            <motion.div
              animate={{ y: [0, -5, 0] }}
              transition={{ duration: 0.75, repeat: Infinity, ease: 'easeInOut' }}
              className="relative z-10"
            >
              <BrandSprite
                slug={brand.mascotSlug}
                emotion="sprint"
                accentColor={brand.accentColor}
                alt={brand.name}
                className="w-28 h-28"
              />
            </motion.div>
          </div>

          <div className="space-y-0.5">
            <div className="font-mono-hud text-[10px] font-extrabold tracking-[0.14em] text-[#FDE047] uppercase">
              {getBrandGameTitle(brand.slug, brand.name).gameTitle}
            </div>
            <h2 className="font-display font-extrabold text-2xl tracking-tight text-[#F6F3EC]">
              {brand.name}
            </h2>
          </div>
          <p className="text-[11px] font-mono-hud text-[#9CA3AF]">
            {brand.slug === 'nothing'
              ? 'Grab 4 Nothing ideologies before Samsung & Apple catch you'
              : brand.slug === 'netflix'
                ? 'Grab 4 Netflix ideologies before JioHotstar & Prime catch you'
                : 'Outrun GENERIC AI SLOP across 4 zones · 6s per gate'}
          </p>
        </CrtScreen>

        {/* 3-Bullet Brand Brain Cheat Sheet */}
        <div className="bg-[var(--console-surface)] border-[2.5px] border-[var(--console-ink)] rounded-[16px] p-3.5 space-y-2.5 shadow-[0_4px_0_#111114]">
          <div className="font-mono-hud text-[10px] font-bold uppercase tracking-wider text-[var(--console-muted)]">
            MEMORIZE BEFORE YOU RUN
          </div>
          <div className="space-y-2 text-xs">
            <div className="flex items-start gap-2">
              <span className="font-mono-hud text-[10px] font-bold px-2 py-0.5 rounded bg-[var(--console-ink)] text-[#F6F3EC] shrink-0 mt-0.5">
                FOR
              </span>
              <span className="font-semibold leading-snug">{brand.brief.forWho}</span>
            </div>
            <div className="flex items-start gap-2">
              <span
                className="font-mono-hud text-[10px] font-bold px-2 py-0.5 rounded text-[var(--console-ink)] border border-[var(--console-ink)] shrink-0 mt-0.5"
                style={{ backgroundColor: brand.accentColor }}
              >
                VOICE
              </span>
              <span className="font-semibold leading-snug">{brand.brief.voice}</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="font-mono-hud text-[10px] font-bold px-2 py-0.5 rounded bg-[var(--jam-signal)] text-white shrink-0 mt-0.5">
                ENEMY
              </span>
              <span className="font-semibold leading-snug">{brand.brief.enemy}</span>
            </div>
            {brand.customAudit?.missingGaps?.[0] && (
              <div className="flex items-start gap-2 pt-1 border-t border-[var(--console-ink)]/15">
                <span className="font-mono-hud text-[9.5px] font-bold px-2 py-0.5 rounded bg-[#DC2626] text-white shrink-0 mt-0.5">
                  MISSING
                </span>
                <span className="font-semibold leading-snug text-[#7F1D1D]">
                  {brand.customAudit.missingGaps[0]}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Sticky Thumb-Zone Launch Button */}
      <div className="sticky bottom-0 z-20 space-y-1.5 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] bg-gradient-to-t from-[var(--console-bg)] via-[var(--console-bg)] to-transparent">
        <HardwareButton onClick={onStartRun} variant="crimson" sfx="none" className="w-full py-3.5 text-sm">
          <Play className="w-4 h-4 fill-current" />
          <span>
            {referralChallenge
              ? `BEAT ${referralChallenge.by.toUpperCase()} IN 25s →`
              : 'START 25s RUN →'}
          </span>
        </HardwareButton>
        <div className="flex items-center justify-between gap-2 px-1">
          <p className="font-mono-hud text-[9.5px] text-[var(--console-muted)] truncate">
            {brand.slug === 'nothing' || brand.slug === 'netflix'
              ? 'SWIPE MAZE OR ARROWS / WASD'
              : 'SWIPE OR PRESS ← ↑ →'}
          </p>
          <a
            href={getJammieWaitlistUrl(0, brand.slug)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              audioSynth.playWaitlistClick();
              onWaitlistClick?.();
            }}
            className="font-mono-hud text-[9.5px] font-extrabold text-[#0D7A56] underline whitespace-nowrap shrink-0"
          >
            Join Jammie Waitlist ↗
          </a>
        </div>
      </div>
    </div>
  );
}
