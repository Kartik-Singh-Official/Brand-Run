'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  Copy,
  Dices,
  Heart,
  Laugh,
  MessageCircle,
  RotateCcw,
  Share2,
  Sparkles,
  Trophy,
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
import { readPersonalBest, type LocalPersonalBest } from '@/lib/localBestStorage';
import { audioSynth } from '@/lib/audioSynth';
import { voiceManager } from '@/lib/voiceManager';
import Avatar from './cartoon-avatar/avatar/Avatar';
import { seedFounderAvatar } from './cartoon-avatar/util/founderAvatar';
import { BrandSprite, HardwareButton } from './ui/ConsolePrimitives';

export function VerdictPlaybook({
  brand,
  summary,
  onSaveCardEvent,
  onRematch,
  onBackToLobby,
}: {
  brand: BrandDefinition;
  summary: WallRunSummary;
  onSaveCardEvent: () => void;
  onRematch: () => void;
  onBackToLobby: () => void;
  onOpenStudio?: () => void;
}) {
  const [cardFormat, setCardFormat] = useState<SocialCardFormat>('ig-story');
  const [playerName, setPlayerName] = useState('');
  const [avatarRoll, setAvatarRoll] = useState(0);
  const [roast, setRoast] = useState<string>('Loading an office roast from JokeAPI...');
  const [loadingRoast, setLoadingRoast] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportedImageUrl, setExportedImageUrl] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [personalBest, setPersonalBest] = useState<LocalPersonalBest | null>(null);
  const [cardTilt, setCardTilt] = useState({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 30 });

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
    void loadRoast();
    setPersonalBest(readPersonalBest(brand.slug));
  }, [brand.slug, summary.score]);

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

  const getChallengeUrl = () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    return buildChallengeShareUrl({
      origin,
      brand,
      playerName: playerName.trim() || undefined,
      score: summary.legacyScore4,
      seed: summary.challengeSeed,
    });
  };

  const handleSaveAndShare = async () => {
    audioSynth.playShareExportStart();
    setExporting(true);
    try {
      const challengeUrl = getChallengeUrl();
      const exported = await exportWallShareCardPng({
        format: cardFormat,
        brand,
        summary,
        playerName: playerName.trim() || undefined,
      });
      setExportedImageUrl(exported.dataUrl);

      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(challengeUrl).catch(() => undefined);
        setCopiedLink(true);
      }

      let sharedNatively = false;
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        try {
          const blob = await fetch(exported.dataUrl).then((r) => r.blob());
          const file = new File([blob], exported.filename, { type: 'image/png' });
          if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: `${summary.identity} — BRAND RUN`,
              text: `I smashed ${summary.wallsCleared}/${summary.totalWalls} Brand Walls (${summary.score.toLocaleString()} pts, ${summary.highestCombo}x streak) on ${brand.name}. Can your brand beat mine?`,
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
      toast.success(`Verdict card exported! Tag ${brand.handle} + @jammie.ai`, {
        description: 'Challenge link copied — drop it in Stories or LinkedIn.',
      });
    } catch {
      audioSynth.playError();
      toast.error('Could not export card—long-press the preview image instead.');
    } finally {
      setExporting(false);
    }
  };

  const handleCopyOnly = async () => {
    const challengeUrl = getChallengeUrl();
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(challengeUrl).catch(() => undefined);
      setCopiedLink(true);
      audioSynth.playCopySuccess();
      toast.success('Challenge link copied!');
    }
  };

  const handleWhatsAppShare = () => {
    audioSynth.playClick('hard');
    const url = getChallengeUrl();
    const text = `I smashed ${summary.wallsCleared}/${summary.totalWalls} Brand Walls (${summary.score.toLocaleString()} pts, ${summary.highestCombo}x streak) running ${brand.name} and earned "${summary.identity}"! Can your brand beat mine? ${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const attrKeys = Object.keys(summary.attributes) as StrategyAttributeKey[];

  return (
    <div className="space-y-4">
      {/* Executive Identity Header + Personal Best */}
      <motion.div
        initial={{ opacity: 0, scale: 1.06 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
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
              {personalBest && summary.score >= personalBest.bestScore
                ? `PERSONAL BEST · ${summary.score.toLocaleString()} PTS`
                : `BEST: ${(personalBest?.bestScore ?? summary.score).toLocaleString()} PTS`}
            </span>
            <span className="font-bold" style={{ color: summary.badgeColor }}>
              {summary.wallsCleared}/{summary.totalWalls} WALLS
            </span>
          </div>
          <h2 className="font-display font-extrabold text-lg sm:text-xl leading-tight tracking-tight">
            {summary.identity}
          </h2>
          <p className="text-[11px] text-[#CBD5E1] leading-snug">{summary.insight}</p>
        </div>
      </motion.div>

      {/* Run Telemetry Pill Grid */}
      <div className="grid grid-cols-4 gap-1.5">
        <div className="rounded-xl bg-[var(--console-surface)] border-[2px] border-[var(--console-ink)] p-2 text-center">
          <div className="font-mono-hud text-[9px] text-[var(--console-muted)]">SCORE</div>
          <div className="font-mono-hud text-sm font-extrabold text-[var(--jam)]">
            {summary.score.toLocaleString()}
          </div>
        </div>
        <div className="rounded-xl bg-[var(--console-surface)] border-[2px] border-[var(--console-ink)] p-2 text-center">
          <div className="font-mono-hud text-[9px] text-[var(--console-muted)]">SMASHED</div>
          <div className="font-mono-hud text-sm font-extrabold text-[#10B981]">
            {summary.correctCount}✓ / {summary.incorrectCount}✕
          </div>
        </div>
        <div className="rounded-xl bg-[var(--console-surface)] border-[2px] border-[var(--console-ink)] p-2 text-center">
          <div className="font-mono-hud text-[9px] text-[var(--console-muted)]">PEAK COMBO</div>
          <div className="font-mono-hud text-sm font-extrabold text-[var(--amber)]">
            {summary.highestCombo}x
          </div>
        </div>
        <div className="rounded-xl bg-[var(--console-surface)] border-[2px] border-[var(--console-ink)] p-2 text-center">
          <div className="font-mono-hud text-[9px] text-[var(--console-muted)]">LIVES</div>
          <div className="font-mono-hud text-sm font-extrabold flex items-center justify-center gap-0.5 text-[#E63946]">
            <Heart className="w-3 h-3 fill-current" />
            {summary.livesRemaining}/{summary.maxLives}
          </div>
        </div>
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

      {/* Interactive Collectible Verdict Cartridge Preview with 3D Tilt */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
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
            {cardFormat.toUpperCase()} · {summary.score.toLocaleString()} PTS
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

            <div className="font-display font-extrabold text-lg leading-tight tracking-tight">
              {summary.identity}
            </div>
            <div className="font-mono-hud text-[10px] font-bold" style={{ color: summary.badgeColor }}>
              {summary.shareHook}
            </div>
          </div>
        </div>

        {/* 6-Attribute Strategy Equity Bars */}
        <div className="relative z-10 rounded-xl bg-[var(--console-bg)] border-[2px] border-[var(--console-ink)] p-2.5 space-y-2">
          <div className="flex items-center justify-between font-mono-hud text-[9px] font-bold">
            <span className="text-[#10B981]">▲ STRONGEST: {summary.strongestAttribute.label.toUpperCase()} ({summary.strongestAttribute.value})</span>
            <span className="text-[#D97706]">▼ WATCH: {summary.weakestAttribute.label.toUpperCase()} ({summary.weakestAttribute.value})</span>
          </div>

          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
            {attrKeys.map((key) => {
              const val = summary.attributes[key];
              const barColor = val >= 75 ? '#10B981' : val >= 55 ? '#F59E0B' : '#E63946';
              return (
                <div key={key} className="space-y-0.5">
                  <div className="flex items-center justify-between font-mono-hud text-[9px] font-bold">
                    <span className="truncate">{STRATEGY_ATTRIBUTE_LABELS[key]}</span>
                    <span style={{ color: barColor }}>{val}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--console-ink)]/15 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-[width] duration-300"
                      style={{ width: `${val}%`, backgroundColor: barColor }}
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
          CAN YOUR BRAND BEAT {summary.score.toLocaleString()} PTS?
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

      {/* Signer Name + Share + WhatsApp + Copy + Rematch Stack */}
      <div className="space-y-2">
        <div className="rounded-xl bg-[var(--console-surface)] border-[2px] border-[var(--console-ink)] px-3 py-2 flex items-center gap-2">
          <span className="font-mono-hud text-[10px] font-bold text-[var(--console-muted)] shrink-0">
            CHALLENGE AS:
          </span>
          <input
            type="text"
            maxLength={24}
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            placeholder="Your first name (optional)"
            className="w-full bg-transparent text-base font-semibold outline-none placeholder:text-[var(--console-muted)]/70"
          />
        </div>

        <HardwareButton
          onClick={handleSaveAndShare}
          disabled={exporting}
          variant="crimson"
          sfx="none"
          className="w-full"
        >
          <Share2 className="w-4 h-4" />
          <span>{exporting ? 'RENDERING HIGH-DPI PNG...' : `SHARE / DOWNLOAD ${cardFormat.toUpperCase()} PNG`}</span>
        </HardwareButton>

        <div className="grid grid-cols-3 gap-1.5">
          <HardwareButton onClick={handleWhatsAppShare} variant="mint" sfx="none" className="px-2">
            <MessageCircle className="w-3.5 h-3.5" />
            <span>WHATSAPP</span>
          </HardwareButton>
          <HardwareButton onClick={handleCopyOnly} variant="cream" sfx="none" className="px-2">
            <Copy className="w-3.5 h-3.5" />
            <span>{copiedLink ? 'COPIED!' : 'COPY LINK'}</span>
          </HardwareButton>
          <HardwareButton onClick={onRematch} variant="ink" sfx="none" className="px-2">
            <RotateCcw className="w-3.5 h-3.5" />
            <span>REMATCH</span>
          </HardwareButton>
        </div>
      </div>

      {exportedImageUrl && (
        <div className="rounded-xl bg-[var(--console-surface)] border-[2px] border-[var(--console-ink)] p-2.5 space-y-1.5 text-center">
          <div className="font-mono-hud text-[10px] font-bold text-[var(--jam)]">
            LONG-PRESS IMAGE BELOW TO SAVE TO CAMERA ROLL
          </div>
          <img
            src={exportedImageUrl}
            alt="Exported Verdict Share Card"
            className="w-48 mx-auto rounded-lg border border-[var(--console-ink)]"
          />
        </div>
      )}

      {/* Live JokeAPI Office Roast Card */}
      <div className="rounded-[14px] bg-[var(--console-surface)] border-[2px] border-[var(--console-ink)] p-2.5 flex items-start justify-between gap-2.5 shadow-[0_3px_0_#111114]">
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="font-mono-hud text-[9px] font-bold text-[var(--jam)] flex items-center gap-1">
            <Laugh className="w-3 h-3" />
            OFFICE ROAST // JOKEAPI
          </div>
          <p className="text-xs font-medium leading-snug text-[var(--console-ink)]">{roast}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            audioSynth.playDiceRoll();
            void loadRoast();
          }}
          disabled={loadingRoast}
          aria-label="Get another joke"
          className="console-bevel shrink-0 px-2 py-1.5 rounded-lg bg-[var(--console-bg)] font-mono-hud text-[10px] font-bold"
        >
          {loadingRoast ? '...' : '🎲 ROAST'}
        </button>
      </div>

      {/* Wall-by-Wall Strategic Debrief */}
      <section className="rounded-[18px] bg-[var(--console-surface)] border-[2.5px] border-[var(--console-ink)] p-3.5 shadow-[0_4px_0_#111114] space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="font-mono-hud text-[11px] font-bold uppercase tracking-wider">
            WALL-BY-WALL STRATEGY DEBRIEF ({summary.wallHistory.length})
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
                    W{item.wallIndex + 1} · {item.scenario.category}
                  </span>
                  <span
                    className={`font-mono-hud text-[10px] font-bold px-2 py-0.5 rounded-full border border-[var(--console-ink)] flex items-center gap-1 shrink-0 ${
                      item.isCorrect
                        ? 'bg-[#A7F3D0] text-[#064E3B]'
                        : 'bg-[#FECACA] text-[#7F1D1D]'
                    }`}
                  >
                    {item.isCorrect ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                    {item.isCorrect ? `+${item.pointsEarned}` : '-1 ♥'}
                  </span>
                </div>

                <div className="font-semibold leading-snug">{item.scenario.question}</div>

                <div className="font-mono-hud text-[10px] space-y-0.5 pt-0.5">
                  <div>
                    <span className="text-[var(--console-muted)]">You: </span>
                    <span className="font-bold">{picked?.label}</span>
                  </div>
                  {!item.isCorrect && right && (
                    <div className="text-[#0D7A56] font-bold">Best call: {right.label}</div>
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
    </div>
  );
}
