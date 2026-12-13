'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Copy,
  MessageCircle,
  RotateCcw,
  Share2,
  Sparkles,
  Swords,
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
import { exportWallShareCardPng } from '@/lib/canvasExporter';
import { buildChallengeShareUrl } from '@/lib/urlCodec';
import {
  getNextRecommendedBrand,
  readRetentionSnapshot,
  type RetentionSnapshot,
} from '@/lib/localBestStorage';
import {
  buildBrandGuardrailPrompt,
  getDuelVerdict,
  getFounderDiagnosis,
} from '@/lib/founderDiagnosis';
import { audioSynth } from '@/lib/audioSynth';
import { voiceManager } from '@/lib/voiceManager';
import { TradingProfileCard } from './TradingProfileCard';
import { CompletionStickersVault } from './CompletionStickersVault';
import {
  buildSynchronizedProfileCardData,
  getCompletionGiftStickers,
} from '@/data/brandProfileCardsData';
import { HardwareButton } from './ui/ConsolePrimitives';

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
  const [debriefOpen, setDebriefOpen] = useState(false);
  const [playerName, setPlayerName] = useState('');
  const [exporting, setExporting] = useState(false);
  const [exportedImageUrl, setExportedImageUrl] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedRules, setCopiedRules] = useState(false);
  const [retention, setRetention] = useState<RetentionSnapshot | null>(null);
  const [nextJar, setNextJar] = useState<BrandDefinition | null>(null);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://brand-arcade-official.vercel.app';
  const challengeUrl = buildChallengeShareUrl({
    origin,
    brand,
    playerName: playerName.trim() || undefined,
    score: summary.legacyScore4,
    seed: summary.challengeSeed,
  });

  const diagnosis = getFounderDiagnosis(brand, summary, challengeUrl);
  const duel = getDuelVerdict(referralChallenge, summary, brand.name);
  const profileCardData = buildSynchronizedProfileCardData({
    brand,
    summary,
    diagnosis,
    duel,
    playerName,
    challengeUrl,
  });
  const completionStickers = getCompletionGiftStickers({
    brand,
    cardData: profileCardData,
  });

  useEffect(() => {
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

  const handleSaveAndShare = async () => {
    audioSynth.playShareExportStart();
    setExporting(true);
    try {
      const exported = await exportWallShareCardPng({
        format: 'ig-story',
        brand,
        summary,
        playerName: playerName.trim() || undefined,
        referralChallenge,
        challengeUrl,
      });
      setExportedImageUrl(exported.dataUrl);

      if (navigator.clipboard?.writeText) {
        await navigator.clipboard
          .writeText(`${challengeUrl} (Tag @jammie.ai ${brand.handle})`)
          .catch(() => undefined);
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
      toast.success(`${brand.name} 9:16 Card saved! Tag ${brand.handle} + @jammie.ai`, {
        description: 'Link & caption copied — ready for IG Stories, LinkedIn, or chat.',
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

      {/* HERO: Brand-Synchronized 9:16 Trading Profile Card */}
      <TradingProfileCard data={profileCardData} />

      {/* Winner-Only Perk Reveal (Custom Studio Brands when clearing >= 3) */}
      {brand.perkCode && summary.legacyScore4 >= 3 && (
        <div className="rounded-[14px] bg-[#FFFBEB] border-[2px] border-[var(--console-ink)] px-3 py-2 flex items-center justify-between gap-2 shadow-[0_3px_0_#111114]">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-3.5 h-3.5 text-[#9A5200] shrink-0" />
            <span className="font-mono-hud text-xs font-extrabold tracking-wider bg-[#111114] text-[#FACC15] px-2 py-0.5 rounded-md">
              {brand.perkCode}
            </span>
          </div>
          {brand.storeUrl && (
            <a
              href={brand.storeUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => audioSynth.playClick('soft')}
              className="font-mono-hud text-[11px] font-bold underline text-[var(--jam)] whitespace-nowrap"
            >
              Redeem →
            </a>
          )}
        </div>
      )}

      {/* Compact Founder Name + 9:16 Story Share & Social Distribution */}
      <div className="space-y-2">
        <div className="rounded-xl bg-[var(--console-surface)] border-[2px] border-[var(--console-ink)] px-3 py-1.5 flex items-center gap-2">
          <span className="font-mono-hud text-[9.5px] font-bold text-[var(--console-muted)] shrink-0">
            NAME:
          </span>
          <input
            type="text"
            maxLength={24}
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            placeholder="Tag your name on the 9:16 card"
            className="w-full bg-transparent text-sm font-semibold outline-none placeholder:text-[var(--console-muted)]/70"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <HardwareButton
            onClick={() => void handleSaveAndShare()}
            disabled={exporting}
            variant="crimson"
            sfx="none"
            className="w-full"
          >
            <Share2 className="w-4 h-4 shrink-0" />
            <span className="whitespace-nowrap">
              {exporting ? 'EXPORTING...' : 'SHARE 9:16 CARD'}
            </span>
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
            <span className="whitespace-nowrap">LINKEDIN</span>
          </HardwareButton>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          <HardwareButton onClick={handleWhatsAppShare} variant="mint" sfx="none" className="px-2">
            <MessageCircle className="w-3.5 h-3.5 shrink-0" />
            <span className="whitespace-nowrap">WHATSAPP</span>
          </HardwareButton>
          <HardwareButton onClick={handleCopyOnly} variant="cream" sfx="none" className="px-2">
            <Copy className="w-3.5 h-3.5 shrink-0" />
            <span className="whitespace-nowrap">{copiedLink ? 'COPIED!' : 'COPY LINK'}</span>
          </HardwareButton>
          <HardwareButton onClick={onRematch} variant="cream" sfx="none" className="px-2">
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span className="whitespace-nowrap">REMATCH</span>
          </HardwareButton>
        </div>

        {(retention || nextJar) && (
          <div className="rounded-xl bg-[var(--console-surface)] border-[2px] border-[var(--console-ink)] px-2.5 py-2 flex items-center justify-between gap-2 shadow-[0_3px_0_#111114]">
            <div className="min-w-0 font-mono-hud text-[9.5px] font-bold truncate">
              <span className="text-[var(--jam)]">🔥 {retention?.streakDays || 1}D</span>
              <span className="text-[var(--console-muted)]"> · {retention?.masteredSlugs.length ?? 0}/6 CEO · </span>
              <span>{nextJar ? `Next: ${nextJar.name}` : 'All Cleared'}</span>
            </div>
            {nextJar && onPlayBrand && (
              <button
                type="button"
                onClick={() => {
                  audioSynth.playClick('hard');
                  onPlayBrand(nextJar);
                }}
                className="console-bevel shrink-0 px-2.5 py-1 rounded-lg bg-[#111114] text-[#FDE047] font-mono-hud text-[9.5px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap"
              >
                <span>PLAY {nextJar.name}</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
          </div>
        )}
      </div>

      {exportedImageUrl && (
        <div className="rounded-xl bg-[var(--console-surface)] border-[2px] border-[var(--console-ink)] p-2.5 space-y-1.5 text-center">
          <div className="font-mono-hud text-[10px] font-bold text-[var(--jam)]">
            LONG-PRESS 9:16 CARD BELOW TO SAVE · LINK COPIED
          </div>
          <img
            src={exportedImageUrl}
            alt="Exported 9:16 Trading Profile Card"
            className="w-48 mx-auto rounded-xl border border-[var(--console-ink)]"
          />
        </div>
      )}

      {onOpenStudio && (
        <button
          type="button"
          onClick={() => {
            audioSynth.playClick('soft');
            onOpenStudio();
          }}
          className="w-full rounded-xl bg-[#111114] text-[#F6F3EC] border-[2px] border-[var(--console-ink)] px-3 py-2 flex items-center justify-between gap-2 text-left"
        >
          <span className="inline-flex items-center gap-1.5 font-mono-hud text-[10px] font-bold text-[var(--amber)] truncate">
            <Wand2 className="w-3.5 h-3.5 shrink-0" />
            <span>Put YOUR own brand in this 25s game</span>
          </span>
          <ArrowRight className="w-3.5 h-3.5 text-[var(--amber)] shrink-0" />
        </button>
      )}

      {/* Downloadable Quiz Completion Gift Stickers Vault */}
      <CompletionStickersVault
        brandName={brand.name}
        stickers={completionStickers}
        onStickerDownload={() => onSaveCardEvent()}
      />

      {/* Compact Collapsible Strategy Debrief + AI Guardrail Prompt */}
      <section className="rounded-[16px] bg-[var(--console-surface)] border-[2px] border-[var(--console-ink)] p-3 shadow-[0_3px_0_#111114] space-y-2">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              audioSynth.playClick('soft');
              setDebriefOpen((o) => !o);
            }}
            className="flex items-center gap-1.5 font-mono-hud text-[10.5px] font-bold uppercase tracking-wider text-left"
          >
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${debriefOpen ? 'rotate-180' : ''}`}
            />
            <span>STRATEGY DEBRIEF &amp; AI PROMPT</span>
          </button>
          <button
            type="button"
            onClick={() => {
              audioSynth.playClick('soft');
              onBackToLobby();
            }}
            className="font-mono-hud text-[10px] font-bold text-[var(--jam)] underline shrink-0"
          >
            ALL BRANDS
          </button>
        </div>

        {debriefOpen && (
          <div className="space-y-2.5 pt-1">
            <div className="rounded-xl bg-[#111114] text-[#F6F3EC] p-2.5 space-y-2 border border-[var(--console-ink)]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-hud text-[9.5px] font-bold text-[#FDE047] flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  AI BRAND GUARDRAIL PROMPT
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopyGuardrails()}
                  className="console-bevel px-2 py-1 rounded-lg bg-[#0D7A56] text-white font-mono-hud text-[9px] font-extrabold shrink-0"
                >
                  {copiedRules ? 'COPIED ✓' : 'COPY PROMPT'}
                </button>
              </div>
              <pre className="rounded-lg bg-black/50 p-2 text-[9.5px] font-mono-hud text-[#CBD5E1] whitespace-pre-wrap leading-relaxed max-h-[100px] overflow-y-auto">
                {guardrailPrompt}
              </pre>
            </div>

            <div className="rounded-xl bg-[var(--console-bg)] border-[2px] border-[var(--console-ink)] p-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5">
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
                        transition={{ duration: 0.45, delay: idx * 0.04, ease: [0.23, 1, 0.32, 1] }}
                        className="h-full rounded-full"
                        style={{ backgroundColor: barColor }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {summary.wallHistory.length > 0 && (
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
            )}
          </div>
        )}
      </section>
    </div>
  );
}
