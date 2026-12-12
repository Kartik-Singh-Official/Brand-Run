'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Check, Copy, Dices, Download, Laugh, RotateCcw, Share2, Sparkles, X } from 'lucide-react';
import { toast } from 'sonner';
import type { BrandDefinition, ExecutiveVerdict } from '@/data/iconicBrands';
import { exportShareCardPng, type GatePlayResult } from '@/lib/canvasExporter';
import { buildChallengeShareUrl } from '@/lib/urlCodec';
import { audioSynth } from '@/lib/audioSynth';
import { voiceManager } from '@/lib/voiceManager';
import Avatar from './cartoon-avatar/avatar/Avatar';
import { seedFounderAvatar } from './cartoon-avatar/util/founderAvatar';
import { BrandSprite, HardwareButton } from './ui/ConsolePrimitives';

export function VerdictPlaybook({
  brand,
  verdict,
  results,
  onSaveCardEvent,
  onRematch,
  onBackToLobby,
  onOpenStudio,
}: {
  brand: BrandDefinition;
  verdict: ExecutiveVerdict;
  results: GatePlayResult[];
  onSaveCardEvent: () => void;
  onRematch: () => void;
  onBackToLobby: () => void;
  onOpenStudio: () => void;
}) {
  const [cardFormat, setCardFormat] = useState<'ig' | 'linkedin'>('ig');
  const [playerName, setPlayerName] = useState('');
  const [avatarRoll, setAvatarRoll] = useState(0);
  const [roast, setRoast] = useState<string>('Loading an office roast from JokeAPI...');
  const [loadingRoast, setLoadingRoast] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportedImageUrl, setExportedImageUrl] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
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

  const emotion = verdict.score >= 3 ? 'hyped' : verdict.score === 2 ? 'sprint' : 'panicked';
  const founderAvatar = seedFounderAvatar(
    `${playerName.trim() || brand.slug}-${avatarRoll}`,
    verdict.tierKey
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
  }, [brand.slug, verdict.score]);

  // Synchronize impact stamp sound + score-matched Coqui announcer callout on Verdict reveal
  useEffect(() => {
    audioSynth.playVerdictStamp();
    const verdictVoice =
      verdict.score === 4
        ? 'new-high-score'
        : verdict.score === 3
          ? 'you-got-it'
          : verdict.score === 2
            ? 'alright'
            : 'good-luck';
    voiceManager.play(verdictVoice, {
      delayMs: 260,
      dedupeToken: `verdict-${brand.slug}-${verdict.score}`,
    });
  }, [brand.slug, verdict.score]);

  const getChallengeUrl = () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    return buildChallengeShareUrl({
      origin,
      brand,
      playerName: playerName.trim() || undefined,
      score: verdict.score,
    });
  };

  const handleSaveAndShare = async () => {
    audioSynth.playShareExportStart();
    setExporting(true);
    try {
      const challengeUrl = getChallengeUrl();

      const exported = await exportShareCardPng({
        format: cardFormat,
        brand,
        verdict,
        results,
      });
      setExportedImageUrl(exported.dataUrl);

      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(challengeUrl).catch(() => undefined);
        setCopiedLink(true);
      }

      // Try native mobile Web Share API with PNG file + challenge URL first
      let sharedNatively = false;
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        try {
          const blob = await fetch(exported.dataUrl).then((r) => r.blob());
          const file = new File([blob], exported.filename, { type: 'image/png' });
          if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: `${verdict.title} — RUN MY BRAND`,
              text: `${playerName.trim() || 'I'} scored ${verdict.score}/4 on ${brand.name}. Think you can beat it?`,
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
        description: 'Challenge link copied—paste it as your IG Link Sticker.',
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

  return (
    <div className="space-y-4">
      {/* Console Winner Header + Mood-Reactive Founder Cartoon Avatar */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
        className="rounded-[18px] bg-[#111114] text-[#F6F3EC] border-[2.5px] border-[var(--console-ink)] p-3.5 shadow-[0_4px_0_#111114] flex items-center gap-3"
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
            title="Shuffle avatar"
            className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-full bg-[var(--jam)] text-white border border-black flex items-center justify-center shadow active:scale-90"
          >
            <Dices className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center justify-between font-mono-hud text-[10px]">
            <span className="text-[var(--mint)] font-bold">● SYS // VERDICT</span>
            <span className="font-bold" style={{ color: verdict.badgeColor }}>
              {verdict.score}/4 GATES
            </span>
          </div>
          <h2 className="font-display font-extrabold text-lg leading-tight tracking-tight">
            {verdict.title}
          </h2>
          <p className="text-[11px] text-[#CBD5E1] leading-snug">{verdict.shareHook}</p>
        </div>
      </motion.div>

      {/* Live JokeAPI Office Roast Card */}
      <div className="rounded-[14px] bg-[var(--console-surface)] border-[2px] border-[var(--console-ink)] p-2.5 flex items-start justify-between gap-2.5 shadow-[0_3px_0_#111114]">
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="font-mono-hud text-[9px] font-bold text-[var(--jam)] flex items-center gap-1">
            <Laugh className="w-3 h-3" />
            OFFICE ROAST // JOKEAPI
          </div>
          <p className="text-xs font-medium leading-snug text-[var(--console-ink)]">
            {roast}
          </p>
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

      {/* Winner-Only Perk Reveal (Slot #7 Brands when 4/4) */}
      {brand.perkCode && verdict.score === 4 && (
        <div className="rounded-[16px] bg-[#FFFBEB] border-[2.5px] border-[var(--console-ink)] p-3 space-y-1.5 shadow-[0_4px_0_#111114]">
          <div className="font-mono-hud text-[10px] font-bold text-[#9A5200] flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5" />
            4/4 CEO WINNER PERK UNLOCKED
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

      {/* 2-Tab Card Switcher */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            audioSynth.playTabSwitch();
            setCardFormat('ig');
            setExportedImageUrl(null);
          }}
          className={`console-bevel py-2 rounded-xl font-mono-hud text-[11px] font-bold ${
            cardFormat === 'ig'
              ? 'bg-[var(--jam)] text-white'
              : 'bg-[var(--console-surface)] text-[var(--console-ink)]'
          }`}
        >
          ● 9:16 IG STORY
        </button>
        <button
          type="button"
          onClick={() => {
            audioSynth.playTabSwitch();
            setCardFormat('linkedin');
            setExportedImageUrl(null);
          }}
          className={`console-bevel py-2 rounded-xl font-mono-hud text-[11px] font-bold ${
            cardFormat === 'linkedin'
              ? 'bg-[var(--jam)] text-white'
              : 'bg-[var(--console-surface)] text-[var(--console-ink)]'
          }`}
        >
          ● 4:5 LINKEDIN
        </button>
      </div>

      {/* Live Collectible Cartridge Share Card Preview with Interactive 3D Foil Tilt */}
      {cardFormat === 'ig' ? (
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
          {/* Reactive Foil Spotlight + Diagonal Sweep */}
          <div
            className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-200"
            style={{
              background: `radial-gradient(circle at ${cardTilt.glareX}% ${cardTilt.glareY}%, rgba(255,255,255,0.22), transparent 55%)`,
            }}
          />
          <div className="pointer-events-none absolute inset-0 overflow-hidden z-20">
            <div className="w-1/2 h-full bg-gradient-to-r from-transparent via-white/25 to-transparent animate-holo-sweep" />
          </div>

          <div className="relative z-10 flex items-center justify-between font-mono-hud text-[10px] text-[var(--console-muted)]">
            <span className="flex items-center gap-1.5 font-bold text-[var(--console-ink)]">
              <span className="w-2 h-2 rounded-full bg-[var(--jam)] animate-pulse" />
              {brand.romCode} // {brand.handle}
            </span>
            <span
              className="font-extrabold px-2 py-0.5 rounded-full text-[#111114] border border-[#111114]/30 shadow-sm"
              style={{
                background:
                  verdict.score === 4
                    ? 'linear-gradient(135deg, #FDE047, #D4AF37)'
                    : verdict.badgeColor,
              }}
            >
              {verdict.score}/4 · {verdict.shortTier}
            </span>
          </div>

          {/* Dark Illuminated Poster Stage with Animated Mascot + 4-Gate Lights */}
          <div className="relative z-10 rounded-2xl bg-[#0B0B0F] text-[#F6F3EC] border-[2px] border-[var(--console-ink)] p-4 text-center space-y-3 overflow-hidden">
            <div
              className="w-44 h-44 rounded-full blur-2xl opacity-30 mx-auto absolute left-1/2 -translate-x-1/2 top-2"
              style={{ backgroundColor: brand.accentColor }}
            />
            <div className="relative z-10 flex flex-col items-center space-y-2.5">
              <div className={verdict.score >= 3 ? 'animate-mascot-hyped' : 'animate-mascot-sprint'}>
                <BrandSprite
                  slug={brand.mascotSlug}
                  emotion={emotion}
                  accentColor={brand.accentColor}
                  alt={brand.name}
                  className="w-28 h-28 drop-shadow-[0_10px_18px_rgba(0,0,0,0.65)]"
                />
              </div>

              <div className="space-y-0.5">
                <div className="font-display font-extrabold text-xl leading-tight tracking-tight">
                  {verdict.title}
                </div>
                <p className="text-[11px] text-[#CBD5E1] font-medium">
                  {brand.name} Survival Run · {verdict.score === 4 ? '100% On-Brand' : `${verdict.score}/4 Gates Cleared`}
                </p>
              </div>

              {/* 4-Light Pass/Fail Pill Matrix inside Stage */}
              <div className="grid grid-cols-4 gap-1 w-full pt-0.5">
                {results.map((r) => (
                  <div
                    key={r.gate.id}
                    className={`rounded-lg px-1 py-1 font-mono-hud text-[9px] font-bold flex items-center justify-center gap-0.5 border ${
                      r.isCorrect
                        ? 'bg-[#10B981]/15 border-[#10B981]/50 text-[#34D399]'
                        : 'bg-[#E63946]/15 border-[#E63946]/50 text-[#F87171]'
                    }`}
                  >
                    <span>{r.isCorrect ? '✓' : '✕'}</span>
                    <span className="truncate">{r.gate.dimensionLabel.split(' ')[0]}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div
            className="relative z-10 w-full rounded-xl border-2 border-dashed py-2 px-2.5 text-center font-mono-hud text-[10px] font-bold"
            style={{ borderColor: brand.accentColor }}
          >
            DROP IG LINK STICKER HERE → BEAT MY {verdict.score}/4
          </div>

          {/* Uncroppable Metallic Silver Barcode Seal */}
          <div className="relative z-10 rounded-lg bg-gradient-to-r from-[#E5E7EB] via-[#F8FAFC] to-[#D1D5DB] text-[#111114] border-[2px] border-[var(--console-ink)] px-2.5 py-1.5 flex items-center justify-between gap-2 font-mono-hud text-[10px] font-bold">
            <span className="tracking-tighter">║║│║│║│</span>
            <span className="truncate">MADE WITH JAMMIE · JOIN THE WAITLIST</span>
          </div>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
          className="relative overflow-hidden rounded-[22px] bg-[var(--console-surface)] border-[2.5px] border-[var(--console-ink)] p-4 shadow-[0_6px_0_#111114] space-y-3"
        >
          <div className="pointer-events-none absolute inset-0 overflow-hidden z-20">
            <div className="w-1/2 h-full bg-gradient-to-r from-transparent via-white/20 to-transparent animate-holo-sweep" />
          </div>

          <div className="relative z-10 flex items-center justify-between font-mono-hud text-[10px] pb-2 border-b-2 border-[var(--console-ink)]">
            <span className="font-bold">RUN MY BRAND // {brand.name}</span>
            <span className="font-bold text-[var(--jam)]">{verdict.score}/4 GATES</span>
          </div>
          <div className="relative z-10 flex items-center gap-3">
            <div className={verdict.score >= 3 ? 'animate-mascot-hyped shrink-0' : 'animate-mascot-sprint shrink-0'}>
              <BrandSprite
                slug={brand.mascotSlug}
                emotion={emotion}
                accentColor={brand.accentColor}
                alt={brand.name}
                className="w-20 h-20"
              />
            </div>
            <div>
              <div className="font-mono-hud text-[10px] font-bold text-[var(--jam)]">
                VERDICT · {verdict.shortTier}
              </div>
              <div className="font-display font-extrabold text-base leading-tight">
                {verdict.title}
              </div>
            </div>
          </div>
          <div className="relative z-10 rounded-xl bg-[var(--console-bg)] border-[2px] border-[var(--console-ink)] p-2.5 space-y-1.5 text-xs">
            {results.slice(0, 2).map((r) => (
              <div key={r.gate.id} className="leading-snug">
                <span className="font-mono-hud text-[10px] font-bold mr-1.5">
                  {r.isCorrect ? '✓' : '✕'} {r.gate.dimensionLabel}:
                </span>
                <span className="font-editorial italic text-[13px]">{r.gate.founderTip}</span>
              </div>
            ))}
          </div>
          <div className="relative z-10 flex items-center justify-between font-mono-hud text-[10px] pt-1">
            <span className="font-bold">Made with Jammie. Join the waitlist.</span>
            <span className="text-[var(--jam)] font-bold">jammie.ai</span>
          </div>
        </motion.div>
      )}

      {/* Signer Name + Save + Copy + Rematch Actions */}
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
          <span>{exporting ? 'RENDERING HIGH-DPI PNG...' : 'SAVE CARD & COPY CHALLENGE LINK'}</span>
        </HardwareButton>

        <div className="grid grid-cols-2 gap-2">
          <HardwareButton onClick={onRematch} variant="ink" sfx="none">
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{verdict.score < 4 ? 'REMATCH 4/4' : 'RUN AGAIN'}</span>
          </HardwareButton>
          <HardwareButton onClick={handleCopyOnly} variant="cream" sfx="none">
            <Copy className="w-3.5 h-3.5" />
            <span>{copiedLink ? 'LINK COPIED!' : 'COPY LINK'}</span>
          </HardwareButton>
        </div>

        <p className="text-center font-mono-hud text-[10px] text-[var(--console-muted)]">
          Tag <strong className="text-[var(--console-ink)]">{brand.handle}</strong> +{' '}
          <strong className="text-[var(--jam)]">@jammie.ai</strong> on Stories
        </p>
      </div>

      {/* Live Long-Pressable <img> Fallback for Instagram In-App Browser */}
      {exportedImageUrl && (
        <div className="rounded-xl bg-[var(--console-surface)] border-[2px] border-[var(--console-ink)] p-2.5 space-y-1.5 text-center">
          <div className="font-mono-hud text-[10px] font-bold text-[var(--jam)]">
            ON INSTAGRAM IN-APP BROWSER? LONG-PRESS IMAGE TO SAVE
          </div>
          <img
            src={exportedImageUrl}
            alt="Exported Share Card"
            className="w-44 mx-auto rounded-lg border border-[var(--console-ink)]"
          />
        </div>
      )}

      {/* Full 4-Gate Right-vs-Wrong Founder Playbook */}
      <section className="rounded-[18px] bg-[var(--console-surface)] border-[2.5px] border-[var(--console-ink)] p-3.5 shadow-[0_4px_0_#111114] space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="font-mono-hud text-[11px] font-bold uppercase tracking-wider">
            4-GATE FOUNDER PLAYBOOK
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

        <div className="space-y-2.5">
          {results.map((item, idx) => {
            const picked = item.gate.options[item.pickedIndex];
            const right = item.gate.options.find((o) => o.kind === 'correct');
            return (
              <div
                key={item.gate.id}
                className="rounded-xl bg-[var(--console-bg)] border-[2px] border-[var(--console-ink)] p-2.5 space-y-1.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-hud text-[10px] font-bold">
                    G{idx + 1} · {item.gate.dimensionLabel.toUpperCase()}
                  </span>
                  <span
                    className={`font-mono-hud text-[10px] font-bold px-2 py-0.5 rounded-full border border-[var(--console-ink)] flex items-center gap-1 ${
                      item.isCorrect
                        ? 'bg-[#A7F3D0] text-[#064E3B]'
                        : 'bg-[#FECACA] text-[#7F1D1D]'
                    }`}
                  >
                    {item.isCorrect ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                    {item.isCorrect ? '+1 ON-BRAND' : '0 · MISSED'}
                  </span>
                </div>

                <div className="font-semibold leading-snug">{item.gate.crisis}</div>

                <div className="grid grid-cols-1 gap-1 pt-0.5 font-mono-hud text-[11px]">
                  <div>
                    <span className="text-[var(--console-muted)]">Your pick: </span>
                    <span className={item.isCorrect ? 'font-bold text-[#065F46]' : 'font-bold text-[var(--jam)]'}>
                      {picked?.label}
                    </span>
                  </div>
                  {!item.isCorrect && right && (
                    <div>
                      <span className="text-[var(--console-muted)]">Right call (+1): </span>
                      <span className="font-bold text-[#065F46]">{right.label}</span>
                    </div>
                  )}
                </div>

                <div className="font-editorial italic text-[13px] text-[var(--console-muted)] border-t border-[var(--console-ink)]/15 pt-1">
                  “{item.gate.founderTip}”
                </div>
              </div>
            );
          })}
        </div>

        {!brand.isCustom && (
          <HardwareButton onClick={onOpenStudio} variant="cream" className="w-full mt-1">
            <span>NOW PUT YOUR OWN BRAND ON THE TRACK (25s) →</span>
          </HardwareButton>
        )}
      </section>
    </div>
  );
}
