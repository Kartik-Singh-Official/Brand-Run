'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Download,
  RotateCcw,
  Share2,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { toast } from 'sonner';
import type { BrandDefinition } from '@/data/iconicBrands';
import {
  MINIMALIST_QUESTIONS,
  type MinimalistOptionKey,
} from '@/data/games/minimalistIndexData';
import {
  calculateMinimalistIndex,
  type MinimalistAnswerMap,
  type MinimalistIndexResult,
  type MinimalistPersonalization,
} from '@/lib/games/minimalistScoring';
import {
  exportMinimalistIndexPng,
  type MinimalistShareFormat,
} from '@/lib/games/minimalistCardExporter';
import { audioSynth } from '@/lib/audioSynth';
import { WaitlistBridge } from '../WaitlistBridge';
import type { WallRunSummary } from '@/engine/brandWallsTypes';
import {
  buildMinimalistProfileCardData,
  getCompletionGiftStickers,
} from '@/data/brandProfileCardsData';
import { exportTradingProfileCardPng } from '@/lib/tradingCardExporter';
import { TradingProfileCard } from '../TradingProfileCard';
import { CompletionStickersVault } from '../CompletionStickersVault';

type ExperiencePhase = 'opening' | 'questions' | 'synthesizing' | 'reveal';

export interface MinimalistIndexExperienceProps {
  brand: BrandDefinition;
  muted: boolean;
  onToggleMute: () => void;
  onExitToLobby: () => void;
  onTrackEvent: (payload: {
    eventType: string;
    brandSlug?: string;
    score?: number;
    missedGate?: string | null;
  }) => void;
}

/**
 * Pure scientific editorial backdrop: soft translucent serum spheres & delicate molecular hairlines.
 */
function ScientificAtmosphere() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* Hairline laboratory grid */}
      <div
        className="absolute inset-0 opacity-45"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(20,20,22,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(20,20,22,0.035) 1px, transparent 1px)',
          backgroundSize: '44px 44px',
        }}
      />

      {/* Top-left translucent serum drop sphere */}
      <motion.div
        animate={{ y: [0, -8, 0], x: [0, 4, 0] }}
        transition={{ duration: 7.5, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -top-6 -left-6 w-28 h-28 rounded-full border border-[#141416]/10 shadow-[inset_0_8px_18px_rgba(255,255,255,0.9),0_12px_28px_rgba(20,20,22,0.05)]"
        style={{
          background:
            'radial-gradient(circle at 32% 30%, rgba(255,255,255,0.95), rgba(226,232,240,0.45) 65%, rgba(203,213,225,0.2))',
        }}
      />

      {/* Top-right rotating atomic molecule line-art */}
      <motion.svg
        animate={{ rotate: 360 }}
        transition={{ duration: 48, repeat: Infinity, ease: 'linear' }}
        viewBox="0 0 120 120"
        className="absolute top-6 right-2 w-24 h-24 text-[#0F766E]/20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.1"
      >
        <ellipse cx="60" cy="60" rx="48" ry="18" transform="rotate(28 60 60)" />
        <ellipse cx="60" cy="60" rx="48" ry="18" transform="rotate(-32 60 60)" />
        <circle cx="60" cy="60" r="6" fill="currentColor" fillOpacity="0.35" />
      </motion.svg>

      {/* Bottom-left delicate hexagonal dropper structure */}
      <motion.svg
        animate={{ y: [0, 6, 0] }}
        transition={{ duration: 8.5, repeat: Infinity, ease: 'easeInOut' }}
        viewBox="0 0 120 120"
        className="absolute bottom-14 -left-4 w-28 h-28 text-[#141416]/12"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.1"
      >
        <polygon points="60,14 98,36 98,80 60,102 22,80 22,36" />
        <circle cx="60" cy="58" r="14" />
        <line x1="60" y1="14" x2="60" y2="44" />
      </motion.svg>

      {/* Bottom-right translucent orb */}
      <motion.div
        animate={{ y: [0, -6, 0] }}
        transition={{ duration: 6.8, repeat: Infinity, ease: 'easeInOut', delay: 1.2 }}
        className="absolute bottom-8 right-5 w-20 h-20 rounded-full border border-[#141416]/10 shadow-[inset_0_6px_14px_rgba(255,255,255,0.9),0_10px_24px_rgba(20,20,22,0.05)]"
        style={{
          background:
            'radial-gradient(circle at 35% 32%, rgba(255,255,255,0.95), rgba(204,251,241,0.32) 70%, rgba(228,228,231,0.18))',
        }}
      />
    </div>
  );
}

export function MinimalistIndexExperience({
  brand,
  muted,
  onToggleMute,
  onExitToLobby,
  onTrackEvent,
}: MinimalistIndexExperienceProps) {
  const [stage, setStage] = useState<ExperiencePhase>('opening');
  const [questionIndex, setQuestionIndex] = useState(0); // 0..7
  const [answers, setAnswers] = useState<MinimalistAnswerMap>({});
  const [selectingKey, setSelectingKey] = useState<MinimalistOptionKey | null>(null);
  const [result, setResult] = useState<MinimalistIndexResult | null>(null);
  const [revealStep, setRevealStep] = useState(0); // 0..5 progressive reveal phases
  const [playerName, setPlayerName] = useState('');
  const [shareFormat, setShareFormat] = useState<MinimalistShareFormat>('ig-story');
  const [revealCardStyle, setRevealCardStyle] = useState<'profile' | 'certificate'>('profile');
  const [exportedUrl, setExportedUrl] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const advanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const trackedStartRef = useRef(false);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    };
  }, []);

  const currentQuestion = MINIMALIST_QUESTIONS[questionIndex] ?? MINIMALIST_QUESTIONS[0];

  const handleStartDiscovery = () => {
    audioSynth.unlock();
    audioSynth.playClick('soft');
    if (!trackedStartRef.current) {
      trackedStartRef.current = true;
      onTrackEvent({ eventType: 'personality_started', brandSlug: 'minimalist' });
    }
    setStage('questions');
  };

  const triggerSynthesisAndReveal = useCallback(
    (finalAnswers: MinimalistAnswerMap) => {
      const deterministic = calculateMinimalistIndex(finalAnswers);
      setResult(deterministic);
      setStage('synthesizing');
      setRevealStep(0);
      audioSynth.playTabSwitch();

      onTrackEvent({
        eventType: 'personality_completed',
        brandSlug: 'minimalist',
        score: deterministic.topDimensions[0].score,
        missedGate: `${deterministic.dominant.id}:${deterministic.secondary.id}`,
      });

      // Kick off Gemini personalization asynchronously — never blocks the reveal
      fetch('/api/minimalist-personalize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          answers: deterministic.answers,
          dimensions: deterministic.dimensions,
          dominantId: deterministic.dominant.id,
          secondaryId: deterministic.secondary.id,
          traits: deterministic.signatureQualities,
        }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { personalization?: MinimalistPersonalization } | null) => {
          if (data?.personalization) {
            setResult((prev) =>
              prev && prev.answerSignature === deterministic.answerSignature
                ? { ...prev, personalization: data.personalization! }
                : prev
            );
          }
        })
        .catch(() => undefined);

      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = setTimeout(() => {
        setStage('reveal');
        audioSynth.playBriefEnter();
      }, 1350);
    },
    [onTrackEvent]
  );

  // Staggered 5-phase reveal choreography once on reveal screen
  useEffect(() => {
    if (stage !== 'reveal') return;
    setRevealStep(1);
    const timers = [
      setTimeout(() => setRevealStep(2), 180),
      setTimeout(() => setRevealStep(3), 380),
      setTimeout(() => setRevealStep(4), 560),
      setTimeout(() => setRevealStep(5), 760),
    ];
    return () => timers.forEach(clearTimeout);
  }, [stage]);

  const handleSelectOption = (optionKey: MinimalistOptionKey) => {
    if (selectingKey) return;
    audioSynth.unlock();
    audioSynth.playPickOption(MINIMALIST_QUESTIONS[questionIndex].index % 3);

    const qId = currentQuestion.id;
    const nextAnswers: MinimalistAnswerMap = { ...answers, [qId]: optionKey };
    setAnswers(nextAnswers);
    setSelectingKey(optionKey);

    onTrackEvent({
      eventType: 'personality_question',
      brandSlug: 'minimalist',
      score: questionIndex + 1,
      missedGate: `${qId}:${optionKey}`,
    });

    if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    advanceTimerRef.current = setTimeout(() => {
      setSelectingKey(null);
      if (questionIndex < MINIMALIST_QUESTIONS.length - 1) {
        audioSynth.playTabSwitch();
        setQuestionIndex((idx) => idx + 1);
      } else {
        triggerSynthesisAndReveal(nextAnswers);
      }
    }, 260);
  };

  const handleBackQuestion = () => {
    if (selectingKey) return;
    audioSynth.playBack();
    if (questionIndex > 0) {
      setQuestionIndex((idx) => idx - 1);
    } else {
      setStage('opening');
    }
  };

  const handleRestart = () => {
    audioSynth.playClick('soft');
    setAnswers({});
    setQuestionIndex(0);
    setResult(null);
    setExportedUrl(null);
    setStage('questions');
    onTrackEvent({ eventType: 'personality_started', brandSlug: 'minimalist' });
  };

  const challengeUrl = useMemo(() => {
    const base =
      typeof window !== 'undefined'
        ? window.location.origin
        : 'https://brandrun.vercel.app';
    return `${base}/?brand=minimalist&ref=index`;
  }, []);

  const minimalistProfileCard = useMemo(
    () => (result ? buildMinimalistProfileCardData(brand, result, playerName) : null),
    [brand, result, playerName]
  );

  const minimalistStickers = useMemo(
    () =>
      result && minimalistProfileCard
        ? getCompletionGiftStickers({
            brand,
            cardData: minimalistProfileCard,
            minimalistResult: result,
          })
        : [],
    [brand, result, minimalistProfileCard]
  );

  const handleExportCard = async (targetFormat: MinimalistShareFormat) => {
    if (!result || exporting) return;
    setShareFormat(targetFormat);
    setExporting(true);
    audioSynth.playShareExportStart();

    try {
      const exported =
        revealCardStyle === 'profile' && minimalistProfileCard
          ? await exportTradingProfileCardPng({
              format: targetFormat === 'ig-story' ? 'ig-story' : 'linkedin',
              cardData: minimalistProfileCard,
              challengeUrl,
            })
          : await exportMinimalistIndexPng({
              format: targetFormat,
              result,
              playerName: playerName.trim() || undefined,
            });
      setExportedUrl(exported.dataUrl);

      const shareText = `My Minimalist Index archetype: ${result.dominant.word} (${result.dominant.title}) — "${result.personalization.oneLineStatement}" Discover the science of you: ${challengeUrl}`;
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareText).catch(() => undefined);
      }

      let sharedNatively = false;
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        try {
          const blob = await fetch(exported.dataUrl).then((r) => r.blob());
          const file = new File([blob], exported.filename, { type: 'image/png' });
          if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: `THE MINIMALIST INDEX — ${result.dominant.word}`,
              text: shareText,
              url: challengeUrl,
              files: [file],
            });
            sharedNatively = true;
          }
        } catch (err) {
          if (err instanceof Error && err.name === 'AbortError') {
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

      onTrackEvent({
        eventType: 'personality_card_saved',
        brandSlug: 'minimalist',
        missedGate: `${result.dominant.id}:${targetFormat}`,
      });
      audioSynth.playShareExportReady();
      toast.success('Personality certificate saved!', {
        description: 'Ready to post on Instagram Stories or LinkedIn.',
      });
    } catch {
      toast.error('Could not export certificate — try copying the challenge link.');
    } finally {
      setExporting(false);
    }
  };

  const handleCopyChallenge = async () => {
    if (!result) return;
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(challengeUrl).catch(() => undefined);
      setCopiedLink(true);
      audioSynth.playCopySuccess();
      onTrackEvent({
        eventType: 'personality_link_copied',
        brandSlug: 'minimalist',
        missedGate: result.dominant.id,
      });
      toast.success('Discovery link copied! Invite a friend to find their Index.');
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  // Minimalist WaitlistBridge adapter summary (preserves waitlist tracking without quiz scoring)
  const waitlistSummary: WallRunSummary | null = useMemo(() => {
    if (!result) return null;
    return {
      brandSlug: 'minimalist',
      brandName: brand.name,
      totalWalls: 8,
      wallsCleared: 8,
      correctCount: 8,
      incorrectCount: 0,
      score: result.topDimensions[0].score,
      legacyScore4: 4,
      highestCombo: 8,
      livesRemaining: 1,
      maxLives: 1,
      attributes: {
        differentiation: result.dimensions.personalPhilosophy,
        relevance: result.dimensions.skincareAffinity,
        consistency: result.dimensions.ritualOrientation,
        trust: result.dimensions.informationPreference,
        effectiveness: result.dimensions.scientificCuriosity,
        advantage: result.dimensions.discoveryInstinct,
      },
      strongestAttribute: {
        key: 'differentiation',
        label: result.topDimensions[0].label,
        value: result.topDimensions[0].score,
      },
      weakestAttribute: {
        key: 'trust',
        label: result.rankedDimensions[result.rankedDimensions.length - 1].label,
        value: result.rankedDimensions[result.rankedDimensions.length - 1].score,
      },
      identity: 'THE BRAND ARCHITECT',
      tierKey: 'ceo',
      badgeColor: '#0F766E',
      insight: result.personalization.oneLineStatement,
      shareHook: `${result.dominant.word} — ${result.dominant.title}`,
      waitlistPivot: `Your Minimalist Index reveals a ${result.dominant.word.toLowerCase()} approach shaped by ${result.topDimensions[0].label.toLowerCase()} and ${result.topDimensions[1].label.toLowerCase()}. Jammie helps founders turn that exact clarity into effortless marketing.`,
      waitlistCta: 'Explore Jammie For Clinical Brands →',
      wallHistory: [],
      challengeSeed: 1,
    };
  }, [brand.name, result]);

  return (
    <div className="relative flex-1 flex flex-col min-h-[100dvh] bg-[#FAF9F6] text-[#141416] overflow-x-hidden">
      <ScientificAtmosphere />

      {/* STAGE 1: OPENING INVITATION */}
      {stage === 'opening' && (
        <motion.div
          key="opening"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="relative z-10 flex-1 flex flex-col justify-between px-5 pt-4 pb-8"
        >
          {/* Minimalist top bar */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={onExitToLobby}
              className="inline-flex items-center gap-1.5 text-xs font-mono-hud font-semibold text-[#52525B] hover:text-[#141416] py-1.5 px-2.5 rounded-full border border-[#D4D4D8] bg-white/75 backdrop-blur-sm active:scale-95 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>BACK</span>
            </button>

            <button
              type="button"
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              onClick={onToggleMute}
              className="w-8 h-8 rounded-full border border-[#D4D4D8] bg-white/75 flex items-center justify-center text-[#52525B] active:scale-95"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>

          {/* Center Scientific Editorial Hero */}
          <div className="my-auto text-center space-y-5 max-w-[330px] mx-auto">
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="font-mono-hud text-[10px] font-bold tracking-[0.22em] text-[#52525B] uppercase"
            >
              MINIMALIST LABS // PERSONALITY ARCHIVE
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.05 }}
              className="font-editorial text-[38px] sm:text-[42px] leading-[1.03] tracking-tight text-[#141416]"
            >
              THE MINIMALIST
              <br />
              INDEX
            </motion.h1>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.45, delay: 0.12 }}
              className="font-editorial italic text-xl text-[#0F766E] leading-snug"
            >
              &ldquo;There&rsquo;s more to your choices than you think.&rdquo;
            </motion.p>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.45, delay: 0.18 }}
              className="text-sm text-[#52525B] leading-relaxed"
            >
              Discover your relationship with science, simplicity and the little things that make
              you, you.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.22 }}
              className="pt-2 space-y-3"
            >
              <button
                type="button"
                onClick={handleStartDiscovery}
                className="w-full py-3.5 px-6 rounded-full bg-[#141416] text-[#FAF9F6] font-mono-hud text-xs font-bold tracking-[0.14em] uppercase shadow-[0_10px_24px_rgba(20,20,22,0.18)] hover:bg-[#27272A] active:scale-[0.98] transition inline-flex items-center justify-center gap-2"
              >
                <span>DISCOVER YOUR INDEX</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full border border-[#D4D4D8] bg-white/80 font-mono-hud text-[10px] font-semibold tracking-wider text-[#52525B]">
                <span>45–60 SEC</span>
                <span>·</span>
                <span>8 REFLECTIONS</span>
                <span>·</span>
                <span>NO WRONG ANSWERS</span>
              </div>
            </motion.div>
          </div>

          <div className="text-center font-mono-hud text-[10px] tracking-[0.18em] text-[#71717A] uppercase">
            DISCOVER THE SCIENCE OF YOU
          </div>
        </motion.div>
      )}

      {/* STAGE 2: EIGHT PERSONALITY REFLECTIONS */}
      {stage === 'questions' && (
        <div className="relative z-10 flex-1 flex flex-col justify-between px-4 pt-3 pb-6">
          {/* Thin top hairline progress bar + controls */}
          <div className="space-y-2.5">
            <div className="h-[3px] w-full rounded-full bg-[#E4E4E7] overflow-hidden">
              <motion.div
                className="h-full bg-[#141416]"
                initial={false}
                animate={{
                  width: `${((questionIndex + 1) / MINIMALIST_QUESTIONS.length) * 100}%`,
                }}
                transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
              />
            </div>

            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={handleBackQuestion}
                className="inline-flex items-center gap-1 font-mono-hud text-[11px] font-semibold text-[#52525B] hover:text-[#141416] py-1 px-2 rounded-lg active:scale-95"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{questionIndex === 0 ? 'Intro' : 'Back'}</span>
              </button>

              <span className="font-mono-hud text-[10px] font-bold tracking-[0.18em] text-[#52525B]">
                THE MINIMALIST INDEX
              </span>

              <button
                type="button"
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                onClick={onToggleMute}
                className="w-8 h-8 rounded-full border border-[#D4D4D8] bg-white/80 flex items-center justify-center text-[#52525B]"
              >
                {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {/* Centered Editorial Question + 4 Tactile Choice Cards */}
          <AnimatePresence mode="wait">
            <motion.div
              key={currentQuestion.id}
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
              className="my-auto py-4 space-y-5"
            >
              <div className="space-y-2 px-1">
                <div className="font-mono-hud text-[10.5px] font-bold tracking-[0.16em] text-[#0F766E] uppercase">
                  0{currentQuestion.index} / 08 · {currentQuestion.category}
                </div>
                <h2 className="font-editorial text-[26px] sm:text-[28px] leading-[1.14] text-[#141416]">
                  {currentQuestion.prompt}
                </h2>
              </div>

              <div className="space-y-2.5">
                {currentQuestion.options.map((opt) => {
                  const chosen =
                    selectingKey === opt.key ||
                    (selectingKey === null && answers[currentQuestion.id] === opt.key);

                  return (
                    <motion.button
                      key={opt.key}
                      type="button"
                      whileTap={{ scale: 0.985 }}
                      onClick={() => handleSelectOption(opt.key)}
                      className={`w-full text-left rounded-2xl border px-3.5 py-3.5 flex items-center gap-3 transition-all duration-150 ${
                        chosen
                          ? 'bg-[#141416] text-[#FAF9F6] border-[#141416] shadow-[0_8px_20px_rgba(20,20,22,0.16)]'
                          : 'bg-white/85 backdrop-blur-sm text-[#141416] border-[#D4D4D8] hover:border-[#141416]/45 shadow-[0_2px_8px_rgba(20,20,22,0.03)]'
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-lg font-mono-hud text-xs font-bold flex items-center justify-center shrink-0 border ${
                          chosen
                            ? 'bg-white/15 border-white/30 text-white'
                            : 'bg-[#F4F4F5] border-[#E4E4E7] text-[#3F3F46]'
                        }`}
                      >
                        {opt.key}
                      </span>
                      <span className="flex-1 text-[14.5px] font-medium leading-snug">
                        {opt.text}
                      </span>
                      {chosen && <Check className="w-4 h-4 text-[#9CF2E8] shrink-0" />}
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="flex items-center justify-between font-mono-hud text-[9.5px] font-semibold tracking-[0.14em] text-[#71717A] uppercase px-1">
            <span>ARCHIVE SERIES · VOL. IV</span>
            <span>TAP TO SELECT</span>
          </div>
        </div>
      )}

      {/* STAGE 3: SYNTHESIS CHOREOGRAPHY (PHASE 1 -> 2) */}
      {stage === 'synthesizing' && (
        <motion.div
          key="synthesizing"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 text-center space-y-6"
        >
          <div className="relative w-28 h-28 flex items-center justify-center">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 3.2, repeat: Infinity, ease: 'linear' }}
              className="absolute inset-0 rounded-full border border-dashed border-[#0F766E]/60"
            />
            <motion.div
              animate={{ rotate: -360 }}
              transition={{ duration: 5.0, repeat: Infinity, ease: 'linear' }}
              className="absolute inset-3 rounded-full border border-[#141416]/25"
            />
            <motion.div
              animate={{ scale: [0.92, 1.08, 0.92] }}
              transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
              className="w-12 h-12 rounded-full bg-[#141416] text-[#9CF2E8] flex items-center justify-center"
            >
              <Sparkles className="w-5 h-5" />
            </motion.div>
          </div>

          <div className="space-y-1.5">
            <div className="font-mono-hud text-[10px] font-bold tracking-[0.2em] text-[#0F766E] uppercase">
              SYNTHESIZING 6 DIMENSIONS
            </div>
            <h2 className="font-editorial text-2xl text-[#141416]">
              Distilling your personal archive&hellip;
            </h2>
            <p className="text-xs text-[#52525B]">
              Mapping curiosity, ritual cadence &amp; clarity into your Index.
            </p>
          </div>
        </motion.div>
      )}

      {/* STAGE 4: PERSONALITY REVEAL & SHAREABLE ARCHIVAL CERTIFICATE */}
      {stage === 'reveal' && result && (
        <motion.div
          key="reveal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="relative z-10 flex-1 px-3.5 py-4 pb-10 space-y-4 overflow-y-auto"
        >
          {/* Minimalist top nav */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={onExitToLobby}
              className="inline-flex items-center gap-1.5 font-mono-hud text-[10px] font-bold text-[#52525B] px-2.5 py-1 rounded-full border border-[#D4D4D8] bg-white/80"
            >
              <ArrowLeft className="w-3 h-3" />
              <span>ALL BRANDS</span>
            </button>
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center gap-1 font-mono-hud text-[10px] font-bold text-[#0F766E] px-2.5 py-1 rounded-full border border-[#0F766E]/35 bg-white/80"
            >
              <RotateCcw className="w-3 h-3" />
              <span>RETAKE INDEX</span>
            </button>
          </div>

          {/* Card Style Switcher: Clinical 9:16 Profile Card vs Archival Lab Certificate */}
          <div className="flex items-center justify-between gap-1.5 rounded-xl bg-white border border-[#D4D4D8] p-1 shadow-sm">
            <button
              type="button"
              onClick={() => {
                audioSynth.playTabSwitch();
                setRevealCardStyle('profile');
                setExportedUrl(null);
              }}
              className={`flex-1 py-1.5 px-2 rounded-lg font-mono-hud text-[9.5px] font-bold tracking-wider uppercase transition-colors ${
                revealCardStyle === 'profile'
                  ? 'bg-[#0F766E] text-white'
                  : 'text-[#52525B] hover:text-[#141416]'
              }`}
            >
              ✦ 9:16 PROFILE CARD
            </button>
            <button
              type="button"
              onClick={() => {
                audioSynth.playTabSwitch();
                setRevealCardStyle('certificate');
                setExportedUrl(null);
              }}
              className={`flex-1 py-1.5 px-2 rounded-lg font-mono-hud text-[9.5px] font-bold tracking-wider uppercase transition-colors ${
                revealCardStyle === 'certificate'
                  ? 'bg-[#141416] text-white'
                  : 'text-[#52525B] hover:text-[#141416]'
              }`}
            >
              🔬 LAB CERTIFICATE
            </button>
          </div>

          {revealCardStyle === 'profile' && minimalistProfileCard ? (
            <TradingProfileCard data={minimalistProfileCard} />
          ) : (
            <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.36 }}
            className="relative rounded-[26px] bg-white/95 backdrop-blur-md border border-[#D4D4D8] p-5 shadow-[0_14px_34px_rgba(20,20,22,0.08)] space-y-4 text-center"
          >
            {/* Subtle corner brackets */}
            <span className="pointer-events-none absolute top-3 left-3 w-3.5 h-3.5 border-t border-l border-[#94A3B8]" />
            <span className="pointer-events-none absolute top-3 right-3 w-3.5 h-3.5 border-t border-r border-[#94A3B8]" />
            <span className="pointer-events-none absolute bottom-3 left-3 w-3.5 h-3.5 border-b border-l border-[#94A3B8]" />
            <span className="pointer-events-none absolute bottom-3 right-3 w-3.5 h-3.5 border-b border-r border-[#94A3B8]" />

            <div className="font-mono-hud text-[10px] font-bold tracking-[0.18em] text-[#52525B] uppercase">
              THE MINIMALIST INDEX · ARCHIVE NO. {result.dominant.archiveNumber}
            </div>

            {/* Phase 3: Rare Personality Word */}
            {revealStep >= 1 && (
              <motion.div
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.35 }}
                className="space-y-1.5"
              >
                <h1 className="font-editorial text-[36px] sm:text-[40px] leading-none tracking-tight text-[#141416]">
                  {result.dominant.word}
                </h1>
                <p className="font-editorial italic text-sm text-[#52525B]">
                  {result.dominant.wordMeaning}
                </p>
              </motion.div>
            )}

            {/* Phase 4: Title Pill & Personalized Narrative */}
            {revealStep >= 2 && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="space-y-3"
              >
                <div className="inline-flex items-center px-3.5 py-1 rounded-full font-mono-hud text-[10.5px] font-extrabold tracking-wider border"
                  style={{
                    backgroundColor: result.dominant.badgeTintHex,
                    borderColor: result.dominant.accentHex,
                    color: '#0F172A',
                  }}
                >
                  {result.dominant.title}
                </div>

                <p className="text-[14.5px] text-[#27272A] leading-relaxed px-1">
                  &ldquo;{result.personalization.explanation}&rdquo;
                </p>

                <p className="font-mono-hud text-[10px] text-[#71717A] uppercase tracking-wider">
                  SECONDARY UNDERTONE: {result.secondary.word} · {result.secondary.title}
                </p>
              </motion.div>
            )}

            {/* Phase 5: Signature Qualities + 6 Preference Dimensions */}
            {revealStep >= 3 && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="space-y-3 pt-1"
              >
                <div className="space-y-1.5">
                  <div className="font-mono-hud text-[9.5px] font-bold tracking-[0.16em] text-[#71717A] uppercase">
                    YOUR SIGNATURE QUALITIES
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    {result.personalization.signatureQualities.map((q) => (
                      <span
                        key={q}
                        className="px-3 py-1 rounded-lg bg-[#FAF9F6] border border-[#D4D4D8] font-mono-hud text-[11px] font-bold text-[#141416]"
                      >
                        {q}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-[#E4E4E7] space-y-2.5 text-left">
                  <div className="flex items-center justify-between font-mono-hud text-[9.5px] font-bold text-[#71717A] uppercase">
                    <span>YOUR PERSONALITY DIMENSIONS</span>
                    <span>PREFERENCE INDICATORS</span>
                  </div>
                  {result.rankedDimensions.map((dim, idx) => (
                    <div key={dim.key} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#141416]">{dim.label}</span>
                        <span
                          className="font-mono-hud font-bold tabular-nums"
                          style={{ color: result.dominant.accentHex }}
                        >
                          {dim.score}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#E4E4E7] overflow-hidden">
                        <motion.div
                          initial={{ width: '0%' }}
                          animate={{ width: `${dim.score}%` }}
                          transition={{
                            duration: 0.55,
                            delay: 0.1 + idx * 0.05,
                            ease: [0.23, 1, 0.32, 1],
                          }}
                          className="h-full rounded-full"
                          style={{ backgroundColor: result.dominant.accentHex }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-2 border-t border-[#E4E4D8] font-mono-hud text-[9.5px] tracking-[0.16em] text-[#71717A] uppercase">
                  DISCOVER THE SCIENCE OF YOU · MADE WITH JAMMIE
                </div>
              </motion.div>
            )}
          </motion.section>
          )}

          {/* Name Input + Shareable Certificate Controls */}
          <div className="space-y-2">
            <div className="rounded-xl bg-white border border-[#D4D4D8] px-3 py-2 flex items-center gap-2">
              <span className="font-mono-hud text-[10px] font-bold text-[#71717A] shrink-0">
                NAME:
              </span>
              <input
                type="text"
                maxLength={24}
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="Personalize your certificate card"
                className="w-full bg-transparent text-base font-medium outline-none placeholder:text-[#A1A1AA]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={exporting}
                onClick={() => void handleExportCard('ig-story')}
                className="py-3 px-3 rounded-xl bg-[#0F766E] text-white font-mono-hud text-[11px] font-bold tracking-wider uppercase flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98] disabled:opacity-60"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{exporting && shareFormat === 'ig-story' ? 'PREPARING...' : 'SAVE 9:16 STORY'}</span>
              </button>

              <button
                type="button"
                disabled={exporting}
                onClick={() => void handleExportCard('linkedin')}
                className="py-3 px-3 rounded-xl bg-white text-[#141416] border border-[#D4D4D8] font-mono-hud text-[11px] font-bold tracking-wider uppercase flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98] disabled:opacity-60"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{exporting && shareFormat === 'linkedin' ? 'PREPARING...' : 'SAVE LINKEDIN 4:5'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => void handleCopyChallenge()}
              className="w-full py-2.5 px-4 rounded-xl bg-white border border-[#D4D4D8] font-mono-hud text-[11px] font-bold tracking-wider uppercase text-[#141416] flex items-center justify-center gap-1.5 active:scale-[0.98]"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-[#0F766E]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedLink ? 'DISCOVERY LINK COPIED' : 'COPY CHALLENGE LINK'}</span>
            </button>
          </div>

          {exportedUrl && (
            <div className="rounded-xl bg-white border border-[#D4D4D8] p-3 text-center space-y-2">
              <div className="font-mono-hud text-[10px] font-bold text-[#0F766E] uppercase">
                LONG-PRESS CERTIFICATE TO SAVE · LINK COPIED
              </div>
              <img
                src={exportedUrl}
                alt="The Minimalist Index Certificate"
                className="w-52 mx-auto rounded-lg border border-[#D4D4D8] shadow-sm"
              />
            </div>
          )}

          {minimalistStickers.length > 0 && (
            <CompletionStickersVault
              brandName={brand.name}
              stickers={minimalistStickers}
              onStickerDownload={(stickerId) =>
                onTrackEvent({
                  eventType: 'personality_sticker_saved',
                  brandSlug: 'minimalist',
                  missedGate: stickerId,
                })
              }
            />
          )}

          {/* Preserved Jammie Waitlist Invitation */}
          {waitlistSummary && (
            <WaitlistBridge
              brand={brand}
              summary={waitlistSummary}
              onWaitlistClick={(missed) =>
                onTrackEvent({
                  eventType: 'waitlist_clicked',
                  brandSlug: 'minimalist',
                  score: 4,
                  missedGate: missed || result.dominant.id,
                })
              }
            />
          )}
        </motion.div>
      )}
    </div>
  );
}
