'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Check,
  Copy,
  Dices,
  Flame,
  Heart,
  Laugh,
  MessageCircle,
  RotateCcw,
  Share2,
  Sparkles,
  Swords,
  Trophy,
  Wand2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import type { BrandDefinition } from '@/data/iconicBrands';
import {
  STRATEGY_ATTRIBUTE_LABELS,
  type StrategyAttributeKey,
  type WallRunSummary,
} from '@/engine/brandWallsTypes';
import { exportWallShareCardPng, type SocialCardFormat } from '@/lib/canvasExporter';
import { buildChallengeShareUrl } from '@/lib/urlCodec';
import {
  getNextRecommendedBrand,
  readPersonalBest,
  readRetentionSnapshot,
  type LocalPersonalBest,
  type RetentionSnapshot,
} from '@/lib/localBestStorage';
import {
  buildBrandGuardrailPrompt,
  getDuelVerdict,
  getFounderDiagnosis,
} from '@/lib/founderDiagnosis';
import { audioSynth } from '@/lib/audioSynth';
import { voiceManager } from '@/lib/voiceManager';
import Avatar from './cartoon-avatar/avatar/Avatar';
import { seedFounderAvatar } from './cartoon-avatar/util/founderAvatar';
import { BrandSprite, HardwareButton } from './ui/ConsolePrimitives';

export function VerdictPlaybook({
  brand,
  summary,
  referralChallenge = null,
  onSaveCardEvent,
  onRematch,
  onBackToLobby,
  onPlayBrand,
  onOpenStudio,
}: {
  brand: BrandDefinition;
  summary: WallRunSummary;
  referralChallenge?: { by: string; score: number } | null;
  onSaveCardEvent: () => void;
  onRematch: () => void;
  onBackToLobby: () => void;
  onPlayBrand?: (brand: BrandDefinition) => void;
  onOpenStudio?: () => void;
}) {
  const [cardFormat, setCardFormat] = useState<SocialCardFormat>('ig-story');
  const [playerName, setPlayerName] = useState('');
  const [avatarRoll, setAvatarRoll] = useState(0);
  const [roast, setRoast] = useState<string>('');
  const [loadingRoast, setLoadingRoast] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportedImageUrl, setExportedImageUrl] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedRules, setCopiedRules] = useState(false);
  const [personalBest, setPersonalBest] = useState<LocalPersonalBest | null>(null);
  const [retention, setRetention] = useState<RetentionSnapshot | null>(null);
  const [nextJar, setNextJar] = useState<BrandDefinition | null>(null);
  const [cardTilt, setCardTilt] = useState({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 30 });
  const [displayScore, setDisplayScore] = useState(0);
  const [displayMatchPct, setDisplayMatchPct] = useState(0);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://brandrun.vercel.app';
  const challengeUrl = buildChallengeShareUrl({
    origin,
    brand,
    playerName: playerName.trim() || undefined,
    score: summary.legacyScore4,
    seed: summary.challengeSeed,
  });

  const diagnosis = getFounderDiagnosis(brand, summary, challengeUrl);
  const duel = getDuelVerdict(referralChallenge, summary, brand.name);

  // Smooth RAF odometer count-up for score & Brain Match %
  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setDisplayScore(summary.score);
      setDisplayMatchPct(diagnosis.brainMatchPct);
      return;
    }

    let raf = 0;
    const start = performance.now();
    const duration = 680;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayScore(Math.round(summary.score * eased));
      setDisplayMatchPct(Math.round(diagnosis.brainMatchPct * eased));
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [diagnosis.brainMatchPct, summary.score]);

  const handleCardTiltMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setCardTilt({
      rotateX: (0.5 - py) * 7,
      rotateY: (px - 0.5) * 7,
      glareX: Math.round(px * 100),
      glareY: Math.round(py * 100),
    });
  };

  const resetCardTilt = () => {
    setCardTilt({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 30 });
  };

  const emotion =
    summary.legacyScore4 >= 3 ? 'hyped' : summary.legacyScore4 === 2 ? 'sprint' : 'panicked';
  const founderAvatar = seedFounderAvatar(
    `${playerName.trim() || brand.slug}-${avatarRoll}`,
    summary.tierKey
  );

  const loadRoast = async () => {
    setLoadingRoast(true);
    try {
      const res = await fetch('/api/joke', { cache: 'no-store' });
      const data = (await res.json()) as { joke?: string };
      if (data.joke) setRoast(data.joke);
    } catch {
      setRoast('If a rival can paste their logo onto your headline, delete the draft.');
    } finally {
      setLoadingRoast(false);
    }
  };

  useEffect(() => {
    setPersonalBest(readPersonalBest(brand.slug));
    setRetention(readRetentionSnapshot());
    setNextJar(getNextRecommendedBrand(brand.slug));
  }, [brand.slug, summary.score]);

  const guardrailPrompt = buildBrandGuardrailPrompt(brand, summary);

  const handleCopyGuardrails = async () => {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(guardrailPrompt).catch(() => undefined);
      setCopiedRules(true);
      audioSynth.playCopySuccess();
      toast.success('Brand Guardrail Prompt copied!', {
        description: 'Paste straight into ChatGPT, Claude, or your creator brief.',
      });
    }
  };

  // Synchronize impact stamp sound + score-matched Coqui announcer callout on Verdict reveal
  useEffect(() => {
    audioSynth.playVerdictStamp();
    const verdictVoice =
      summary.legacyScore4 === 4
        ? 'new-high-score'
        : summary.legacyScore4 === 3
          ? 'you-got-it'
          : summary.legacyScore4 === 2
            ? 'alright'
            : 'good-luck';
    voiceManager.play(verdictVoice, {
      delayMs: 260,
      dedupeToken: `verdict-${brand.slug}-${summary.score}-${summary.challengeSeed}`,
    });
  }, [brand.slug, summary.challengeSeed, summary.legacyScore4, summary.score]);

  const handleSaveAndShare = async (explicitFormat?: SocialCardFormat) => {
    const activeFormat = explicitFormat ?? cardFormat;
    if (explicitFormat) setCardFormat(explicitFormat);
    audioSynth.playShareExportStart();
    setExporting(true);
    try {
      const exported = await exportWallShareCardPng({
        format: activeFormat,
        brand,
        summary,
        playerName: playerName.trim() || undefined,
        referralChallenge,
        challengeUrl,
      });
      setExportedImageUrl(exported.dataUrl);

      if (navigator.clipboard?.writeText) {
        const tagLine =
          activeFormat === 'ig-story'
            ? `${challengeUrl} (Tag @jammie.ai ${brand.handle})`
            : diagnosis.shareCaption;
        await navigator.clipboard.writeText(tagLine).catch(() => undefined);
        setCopiedLink(true);
      }

      let sharedNatively = false;
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        try {
          const blob = await fetch(exported.dataUrl).then((r) => r.blob());
          const file = new File([blob], exported.filename, { type: 'image/png' });
          if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: `${summary.identity} (${diagnosis.brainMatchPct}% Brain Match)`,
              text: diagnosis.shareCaption,
              url: challengeUrl,
              files: [file],
            });
            sharedNatively = true;
          }
        } catch (err) {
          if (err instanceof Error && err.name === 'AbortError') {
            onSaveCardEvent();
            return;
          }
        }
      }

      if (!sharedNatively) {
        const a = document.createElement('a');
        a.href = exported.dataUrl;
        a.download = exported.filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }

      onSaveCardEvent();
      audioSynth.playShareExportReady();
      voiceManager.play('all-done', { delayMs: 140, cooldownMs: 1500 });
      toast.success(`Card ready! Tag ${brand.handle} + @jammie.ai`, {
        description: 'Link & caption copied — drop into LinkedIn or IG Stories.',
      });
    } catch {
      audioSynth.playError();
      toast.error('Could not export card—long-press the preview image instead.');
    } finally {
      setExporting(false);
    }
  };

  const handleLinkedInShare = async () => {
    audioSynth.playClick('hard');
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(diagnosis.shareCaption).catch(() => undefined);
      setCopiedLink(true);
    }
    onSaveCardEvent();
    const liUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(challengeUrl)}`;
    window.open(liUrl, '_blank', 'noopener,noreferrer');
    toast.success('Founder caption + link copied! Paste directly into your LinkedIn post.');
  };

  const handleCopyOnly = async () => {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(challengeUrl).catch(() => undefined);
      setCopiedLink(true);
      audioSynth.playCopySuccess();
      toast.success('Challenge link copied!');
    }
  };

  const handleWhatsAppShare = () => {
    audioSynth.playClick('hard');
    onSaveCardEvent();
    const text = duel
      ? `${duel.shortBadge} running ${brand.name} (${diagnosis.brainMatchPct}% Brain Match)! Beat my 25s run: ${challengeUrl}`
      : `I scored ${summary.legacyScore4}/4 (${diagnosis.brainMatchPct}% Brain Match · ${summary.identity}) running ${brand.name}! Think your brand survives AI slop in 25s? ${challengeUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const attrKeys = Object.keys(summary.attributes) as StrategyAttributeKey[];

  return (
    <div className="space-y-3.5">
      {/* 1v1 Rivalry Duel Banner (Visible whenever friend share link brought the player in) */}
      {duel && (
        <motion.div
          initial={{ opacity: 0, y: -10, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 380, damping: 24 }}
          className={`rounded-2xl border-[2.5px] border-[#111114] p-3 shadow-[0_5px_0_#111114] flex items-center gap-2.5 ${
            duel.outcome === 'won'
              ? 'bg-[#064E3B] text-[#ECFDF5]'
              : duel.outcome === 'tied'
                ? 'bg-[#78350F] text-[#FEF3C7]'
                : 'bg-[#7F1D1D] text-[#FEE2E2]'
          }`}
        >
          <div className="w-9 h-9 rounded-xl bg-black/25 border border-white/25 flex items-center justify-center shrink-0">
            <Swords className="w-5 h-5 text-[#FDE047]" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-mono-hud text-[10px] font-extrabold tracking-wide text-[#FDE047]">
              {duel.headline}
            </div>
            <p className="text-[11px] leading-snug opacity-90">{duel.subline}</p>
          </div>
        </motion.div>
      )}

      {/* Executive Identity Header + Animated Score Odometer */}
      <motion.div
        initial={{ opacity: 0, scale: 1.06 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
        className="rounded-[20px] bg-[#111114] text-[#F6F3EC] border-[2.5px] border-[var(--console-ink)] p-3.5 shadow-[0_5px_0_#111114] flex items-center gap-3"
      >
        <div className="relative shrink-0">
          <div className="w-16 h-16 rounded-2xl bg-[#1E2028] border-2 border-white/20 overflow-hidden flex items-center justify-center">
            <Avatar settings={founderAvatar} className="w-16 h-16" />
          </div>
          <button
            type="button"
            onClick={() => {
              audioSynth.playDiceRoll();
              setAvatarRoll((r) => r + 1);
            }}
            aria-label="Shuffle founder cartoon avatar"
            className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-full bg-[var(--jam)] text-white border border-black flex items-center justify-center shadow active:scale-90"
          >
            <Dices className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center justify-between gap-1 font-mono-hud text-[9px]">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#D4AF37] text-[#111114] font-extrabold">
              <Trophy className="w-2.5 h-2.5" />
              {diagnosis.percentileBadge}
            </span>
            <span className="font-bold text-[#FDE047]">
              {displayMatchPct}% BRAIN MATCH
            </span>
          </div>
          <h2 className="font-display font-extrabold text-lg sm:text-xl leading-tight tracking-tight">
            {summary.identity}
          </h2>
          <p className="text-[11px] text-[#CBD5E1] leading-snug">{diagnosis.personaTitle}</p>
        </div>
      </motion.div>

      {/* Run Telemetry Pill Grid (Animated Count-up) */}
      <div className="grid grid-cols-4 gap-1.5">
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.04 }}
          className="rounded-xl bg-[var(--console-surface)] border-[2px] border-[var(--console-ink)] p-2 text-center"
        >
          <div className="font-mono-hud text-[9px] text-[var(--console-muted)]">SCORE</div>
          <div className="font-mono-hud text-sm font-extrabold text-[var(--jam)] tabular-nums">
            {displayScore.toLocaleString()}
          </div>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          className="rounded-xl bg-[var(--console-surface)] border-[2px] border-[var(--console-ink)] p-2 text-center"
        >
          <div className="font-mono-hud text-[9px] text-[var(--console-muted)]">ON-BRAND</div>
          <div className="font-mono-hud text-sm font-extrabold text-[#10B981]">
            {summary.legacyScore4}/4
          </div>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12 }}
          className="rounded-xl bg-[var(--console-surface)] border-[2px] border-[var(--console-ink)] p-2 text-center"
        >
          <div className="font-mono-hud text-[9px] text-[var(--console-muted)]">STREAK</div>
          <div className="font-mono-hud text-sm font-extrabold text-[var(--amber)] inline-flex items-center justify-center gap-0.5">
            <Flame className="w-3 h-3" />
            {summary.highestCombo}x
          </div>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.16 }}
          className="rounded-xl bg-[var(--console-surface)] border-[2px] border-[var(--console-ink)] p-2 text-center"
        >
          <div className="font-mono-hud text-[9px] text-[var(--console-muted)]">BEST</div>
          <div className="font-mono-hud text-sm font-extrabold flex items-center justify-center gap-0.5 text-[#E63946] tabular-nums">
            <Heart className="w-3 h-3 fill-current" />
            {(personalBest?.bestScore && personalBest.bestScore > summary.score
              ? personalBest.bestScore
              : summary.score
            ).toLocaleString()}
          </div>
        </motion.div>
      </div>

      {/* 3-Tab Social Asset Format Switcher */}
      <div className="grid grid-cols-3 gap-1.5">
        {(
          [
            { id: 'ig-story', label: '9:16 STORY' },
            { id: 'ig-feed', label: '4:5 FEED' },
            { id: 'linkedin', label: '4:5 LINKEDIN' },
          ] as Array<{ id: SocialCardFormat; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              audioSynth.playTabSwitch();
              setCardFormat(tab.id);
              setExportedImageUrl(null);
            }}
            className={`console-bevel py-2 rounded-xl font-mono-hud text-[10px] font-bold ${
              cardFormat === tab.id
                ? 'bg-[var(--jam)] text-white'
                : 'bg-[var(--console-surface)] text-[var(--console-ink)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Interactive Collectible Verdict Cartridge Preview with 3D Tilt & Holo Sweep */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
        onPointerMove={handleCardTiltMove}
        onPointerLeave={resetCardTilt}
        onPointerCancel={resetCardTilt}
        style={{
          transform: `perspective(900px) rotateX(${cardTilt.rotateX.toFixed(2)}deg) rotateY(${cardTilt.rotateY.toFixed(2)}deg)`,
          transition: 'transform 180ms cubic-bezier(0.23, 1, 0.32, 1)',
        }}
        className="relative overflow-hidden rounded-[22px] bg-[var(--console-surface)] border-[2.5px] border-[var(--console-ink)] p-3 shadow-[0_6px_0_#111114] space-y-2.5"
      >
        <div
          className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-200"
          style={{
            background: `radial-gradient(circle at ${cardTilt.glareX}% ${cardTilt.glareY}%, rgba(255,255,255,0.22), transparent 55%)`,
          }}
        />
        <div className="pointer-events-none absolute inset-0 overflow-hidden z-20">
          <div className="w-1/2 h-full bg-gradient-to-r from-transparent via-white/20 to-transparent animate-holo-sweep" />
        </div>

        <div className="relative z-10 flex items-center justify-between font-mono-hud text-[10px] text-[var(--console-muted)]">
          <span className="flex items-center gap-1.5 font-bold text-[var(--console-ink)]">
            <span className="w-2 h-2 rounded-full bg-[var(--jam)] animate-pulse" />
            {brand.romCode} // {brand.handle}
          </span>
          <span
            className="font-extrabold px-2 py-0.5 rounded-full text-[#111114] border border-[#111114]/30"
            style={{ backgroundColor: summary.badgeColor }}
          >
            {displayMatchPct}% MATCH · {summary.legacyScore4}/4
          </span>
        </div>

        {/* Dark Spotlight Stage */}
        <div className="relative z-10 rounded-2xl bg-[#0B0B0F] text-[#F6F3EC] border-[2px] border-[var(--console-ink)] p-3.5 text-center space-y-2 overflow-hidden">
          <div
            className="w-40 h-40 rounded-full blur-2xl opacity-30 mx-auto absolute left-1/2 -translate-x-1/2 top-1"
            style={{ backgroundColor: brand.accentColor }}
          />
          <div className="relative z-10 flex flex-col items-center space-y-1.5">
            <div className={summary.legacyScore4 >= 3 ? 'animate-mascot-hyped' : 'animate-mascot-sprint'}>
              <BrandSprite
                slug={brand.mascotSlug}
                emotion={emotion}
                accentColor={brand.accentColor}
                alt={brand.name}
                className="w-24 h-24 drop-shadow-[0_10px_18px_rgba(0,0,0,0.65)]"
              />
            </div>

            <motion.div
              initial={{ scale: 1.18, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 360, damping: 22, delay: 0.1 }}
              className="font-display font-extrabold text-lg leading-tight tracking-tight"
            >
              {summary.identity}
            </motion.div>

            <p className="font-editorial italic text-sm text-[#E2E8F0] leading-snug max-w-[300px]">
              &ldquo;{diagnosis.personaLine}&rdquo;
            </p>
          </div>
        </div>

        {/* 6-Attribute Animated Strategy Equity Bars */}
        <div className="relative z-10 rounded-xl bg-[var(--console-bg)] border-[2px] border-[var(--console-ink)] p-2.5 space-y-2">
          <div className="flex items-center justify-between font-mono-hud text-[9px] font-bold">
            <span className="text-[#10B981]">
              ▲ EDGE: {summary.strongestAttribute.label.toUpperCase()} ({summary.strongestAttribute.value})
            </span>
            <span className="text-[#D97706]">
              ▼ LEAK: {summary.weakestAttribute.label.toUpperCase()} ({summary.weakestAttribute.value})
            </span>
          </div>

          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
            {attrKeys.map((key, idx) => {
              const val = summary.attributes[key];
              const barColor = val >= 75 ? '#10B981' : val >= 55 ? '#F59E0B' : '#E63946';
              return (
                <div key={key} className="space-y-0.5">
                  <div className="flex items-center justify-between font-mono-hud text-[9px] font-bold">
                    <span className="truncate">{STRATEGY_ATTRIBUTE_LABELS[key]}</span>
                    <span style={{ color: barColor }}>{val}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--console-ink)]/15 overflow-hidden">
                    <motion.div
                      initial={{ width: '0%' }}
                      animate={{ width: `${val}%` }}
                      transition={{ duration: 0.6, delay: 0.15 + idx * 0.05, ease: [0.23, 1, 0.32, 1] }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: barColor }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div
          className="relative z-10 w-full rounded-xl border-2 border-dashed py-1.5 px-2.5 text-center font-mono-hud text-[10px] font-bold"
          style={{ borderColor: brand.accentColor }}
        >
          {duel ? `${duel.shortBadge} · CHALLENGE BACK` : `CAN YOUR BRAND BEAT ${summary.score.toLocaleString()} PTS?`}
        </div>

        <div className="relative z-10 rounded-lg bg-gradient-to-r from-[#E5E7EB] via-[#F8FAFC] to-[#D1D5DB] text-[#111114] border-[2px] border-[var(--console-ink)] px-2.5 py-1.5 flex items-center justify-between gap-2 font-mono-hud text-[10px] font-bold">
          <span className="tracking-tighter">║║│║│║│</span>
          <span className="truncate">MADE WITH JAMMIE · JOIN THE WAITLIST</span>
        </div>
      </motion.div>

      {/* Winner-Only Perk Reveal (Slot #7 Brands when clearing strong run) */}
      {brand.perkCode && summary.legacyScore4 >= 3 && (
        <div className="rounded-[16px] bg-[#FFFBEB] border-[2.5px] border-[var(--console-ink)] p-3 space-y-1.5 shadow-[0_4px_0_#111114]">
          <div className="font-mono-hud text-[10px] font-bold text-[#9A5200] flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5" />
            WINNER PERK UNLOCKED
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono-hud text-base font-extrabold tracking-wider bg-[#111114] text-[#FACC15] px-2.5 py-1 rounded-lg">
              {brand.perkCode}
            </span>
            {brand.storeUrl && (
              <a
                href={brand.storeUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => audioSynth.playClick('soft')}
                className="font-mono-hud text-xs font-bold underline text-[var(--jam)]"
              >
                Redeem at Store →
              </a>
            )}
          </div>
        </div>
      )}

      {/* One-Tap Founder Distribution Stack (PNG + LinkedIn + IG Story + WhatsApp + Copy) */}
      <div className="space-y-2">
        <div className="rounded-xl bg-[var(--console-surface)] border-[2px] border-[var(--console-ink)] px-3 py-2 flex items-center gap-2">
          <span className="font-mono-hud text-[10px] font-bold text-[var(--console-muted)] shrink-0">
            YOUR NAME:
          </span>
          <input
            type="text"
            maxLength={24}
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            placeholder="Put your name on the challenge card"
            className="w-full bg-transparent text-base font-semibold outline-none placeholder:text-[var(--console-muted)]/70"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <HardwareButton
            onClick={() => void handleSaveAndShare('ig-story')}
            disabled={exporting}
            variant="crimson"
            sfx="none"
            className="w-full"
          >
            <Share2 className="w-4 h-4 shrink-0" />
            <span className="truncate">{exporting ? 'RENDERING...' : 'IG STORY CARD'}</span>
          </HardwareButton>

          <HardwareButton
            onClick={() => void handleLinkedInShare()}
            variant="ink"
            sfx="none"
            className="w-full"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0 fill-current" aria-hidden="true">
              <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
            </svg>
            <span className="truncate">POST LINKEDIN</span>
          </HardwareButton>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          <HardwareButton onClick={handleWhatsAppShare} variant="mint" sfx="none" className="px-2">
            <MessageCircle className="w-3.5 h-3.5" />
            <span>WHATSAPP</span>
          </HardwareButton>
          <HardwareButton onClick={handleCopyOnly} variant="cream" sfx="none" className="px-2">
            <Copy className="w-3.5 h-3.5" />
            <span>{copiedLink ? 'COPIED!' : 'COPY LINK'}</span>
          </HardwareButton>
          <HardwareButton onClick={onRematch} variant="cream" sfx="none" className="px-2">
            <RotateCcw className="w-3.5 h-3.5" />
            <span>REMATCH</span>
          </HardwareButton>
        </div>

        {/* Retention Chaining: Daily Streak Progress + 1-Tap Next Unmastered Jar */}
        {(retention || nextJar) && (
          <div className="rounded-xl bg-[var(--console-surface)] border-[2px] border-[var(--console-ink)] p-2.5 flex items-center justify-between gap-2.5 shadow-[0_3px_0_#111114]">
            <div className="min-w-0">
              <div className="font-mono-hud text-[9.5px] font-extrabold text-[var(--jam)] flex items-center gap-1">
                <span>
                  {retention?.todayCompleted
                    ? '👑 DAILY DROP CLEARED'
                    : `🔥 ${retention?.streakDays || 1}-DAY STREAK`}
                </span>
                <span>·</span>
                <span>{retention?.masteredSlugs.length ?? 0}/6 CEO JARS</span>
              </div>
              <div className="text-[11px] font-semibold text-[var(--console-ink)] truncate">
                {nextJar
                  ? `Next challenge: ${nextJar.name} (${retention?.scoresBySlug[nextJar.slug] ?? 0}/4)`
                  : 'All 6 iconic brands available'}
              </div>
            </div>
            {nextJar && onPlayBrand && (
              <button
                type="button"
                onClick={() => {
                  audioSynth.playClick('hard');
                  onPlayBrand(nextJar);
                }}
                className="console-bevel shrink-0 px-3 py-1.5 rounded-lg bg-[#111114] text-[#FDE047] font-mono-hud text-[10px] font-extrabold flex items-center gap-1"
              >
                <span>RUN {nextJar.name}</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
          </div>
        )}
      </div>

      {exportedImageUrl && (
        <div className="rounded-xl bg-[var(--console-surface)] border-[2px] border-[var(--console-ink)] p-2.5 space-y-1.5 text-center">
          <div className="font-mono-hud text-[10px] font-bold text-[var(--jam)]">
            LONG-PRESS IMAGE BELOW TO SAVE · LINK COPIED FOR STORY STICKER
          </div>
          <img
            src={exportedImageUrl}
            alt="Exported Verdict Share Card"
            className="w-48 mx-auto rounded-lg border border-[var(--console-ink)]"
          />
        </div>
      )}

      {/* High-Visibility Slot #7 Hook: Invite Visitor to Put THEIR Own Brand in the Game */}
      {onOpenStudio && (
        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          onClick={() => {
            audioSynth.playClick('hard');
            onOpenStudio();
          }}
          className="w-full rounded-[16px] bg-[#111114] text-[#F6F3EC] border-[2.5px] border-[var(--console-ink)] p-3 shadow-[0_4px_0_#111114] flex items-center justify-between gap-3 text-left group hover:bg-[#191B22] transition-colors"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[var(--amber)] text-[#111114] flex items-center justify-center shrink-0">
              <Wand2 className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="font-mono-hud text-[10px] font-extrabold text-[var(--amber)]">
                FOUNDERS &amp; MARKETERS
              </div>
              <div className="font-display font-bold text-sm leading-tight truncate">
                Put YOUR brand in this game (25s)
              </div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[var(--amber)] shrink-0 group-hover:translate-x-0.5 transition-transform" />
        </motion.button>
      )}

      {/* Tangible Value Takeaway: Copy-Paste AI & Agency Brand Guardrail Playbook */}
      <section className="rounded-[18px] bg-[#111114] text-[#F6F3EC] border-[2.5px] border-[var(--console-ink)] p-3.5 shadow-[0_5px_0_#111114] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="font-mono-hud text-[9.5px] font-extrabold text-[#10B981]">
              FREE TAKEAWAY · READY TO USE TODAY
            </div>
            <h3 className="font-display font-bold text-sm tracking-tight">
              Your {brand.name} AI Brand Guardrails
            </h3>
          </div>
          <button
            type="button"
            onClick={() => void handleCopyGuardrails()}
            className="shrink-0 px-2.5 py-1.5 rounded-lg bg-[#10B981] text-[#111114] font-mono-hud text-[10px] font-extrabold flex items-center gap-1 active:scale-95 transition"
          >
            {copiedRules ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
            <span>{copiedRules ? 'COPIED!' : 'COPY PROMPT'}</span>
          </button>
        </div>

        <pre className="rounded-xl bg-black/55 border border-white/15 p-2.5 text-[10px] font-mono-hud text-[#CBD5E1] whitespace-pre-wrap leading-relaxed max-h-[128px] overflow-y-auto">
          {guardrailPrompt}
        </pre>

        <div className="font-mono-hud text-[9.5px] text-white/70">
          Paste into ChatGPT, Claude, or agency briefs so nobody ships generic slop for {brand.name}.
        </div>
      </section>

      {/* Wall-by-Wall Strategic Debrief */}
      <section className="rounded-[18px] bg-[var(--console-surface)] border-[2.5px] border-[var(--console-ink)] p-3.5 shadow-[0_4px_0_#111114] space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="font-mono-hud text-[11px] font-bold uppercase tracking-wider">
            GATE-BY-GATE DEBRIEF ({summary.wallHistory.length})
          </h3>
          <button
            type="button"
            onClick={() => {
              audioSynth.playClick('soft');
              onBackToLobby();
            }}
            className="font-mono-hud text-[10px] font-bold text-[var(--jam)] underline"
          >
            TRY ANOTHER BRAND
          </button>
        </div>

        <div className="space-y-2">
          {summary.wallHistory.map((item) => {
            const picked = item.scenario.choices[item.chosenLane];
            const right = item.scenario.choices[item.scenario.correctIndex];
            return (
              <div
                key={`${item.wallIndex}-${item.scenario.id}`}
                className="rounded-xl bg-[var(--console-bg)] border-[2px] border-[var(--console-ink)] p-2.5 space-y-1 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-hud text-[10px] font-bold truncate">
                    G{item.wallIndex + 1} · {item.scenario.category}
                  </span>
                  <span
                    className={`font-mono-hud text-[10px] font-bold px-2 py-0.5 rounded-full border border-[var(--console-ink)] flex items-center gap-1 shrink-0 ${
                      item.isCorrect
                        ? 'bg-[#A7F3D0] text-[#064E3B]'
                        : 'bg-[#FECACA] text-[#7F1D1D]'
                    }`}
                  >
                    {item.isCorrect ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                    {item.isCorrect ? `+${item.pointsEarned}` : 'MISSED'}
                  </span>
                </div>

                <div className="font-semibold leading-snug">{item.scenario.question}</div>

                <div className="font-mono-hud text-[10px] space-y-0.5 pt-0.5">
                  <div>
                    <span className="text-[var(--console-muted)]">You: </span>
                    <span className="font-bold">{picked?.label}</span>
                  </div>
                  {!item.isCorrect && right && (
                    <div className="text-[#0D7A56] font-bold">On-Brand Call: {right.label}</div>
                  )}
                </div>

                <p className="font-editorial italic text-xs text-[var(--console-muted)] leading-snug">
                  {item.scenario.explanation}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Optional JokeAPI Bonus Roast Drawer */}
      <div className="rounded-[14px] bg-[var(--console-surface)] border-[2px] border-[var(--console-ink)] p-2.5 flex items-center justify-between gap-2.5 shadow-[0_3px_0_#111114]">
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="font-mono-hud text-[9px] font-bold text-[var(--console-muted)] flex items-center gap-1">
            <Laugh className="w-3 h-3 text-[var(--jam)]" />
            BONUS OFFICE ROAST // JOKEAPI
          </div>
          <p className="text-xs font-medium leading-snug text-[var(--console-ink)]">
            {roast || 'Tap the dice for a bonus agency & founder roast.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            audioSynth.playDiceRoll();
            void loadRoast();
          }}
          disabled={loadingRoast}
          aria-label="Get a random office roast"
          className="console-bevel shrink-0 px-2.5 py-1.5 rounded-lg bg-[var(--console-bg)] font-mono-hud text-[10px] font-bold"
        >
          {loadingRoast ? '...' : '🎲 ROAST'}
        </button>
      </div>
    </div>
  );
}
