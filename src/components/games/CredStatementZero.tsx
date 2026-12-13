'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  Coins,
  Flag,
  HelpCircle,
  Home,
  Info,
  Layers,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Shuffle,
  Sliders,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import type { BrandDefinition } from '@/data/iconicBrands';
import { BrandSprite } from '@/components/ui/ConsolePrimitives';
import { getJammieWaitlistUrl } from '@/lib/urlCodec';
import type { SpriteEmotion } from '@/lib/caricatureSvg';
import {
  CRED_EDUCATION_CARDS,
  CRED_JARGON_EXPLAINERS,
  CRED_SCENARIOS,
  CRED_SPRITE_QUOTES,
  type AllocationBucketKey,
  type TransactionCategory,
} from '@/data/games/credStatementData';
import {
  allocateFundsToBucket,
  buildCredVerdictSummary,
  computeCredMetrics,
  createInitialCredState,
  sortTransaction,
  toggleSubscriptionAudit,
  type CredSimulationState,
} from '@/lib/games/credSimulationEngine';
import type { WallRunSummary } from '@/engine/brandWallsTypes';
import { audioSynth } from '@/lib/audioSynth';

type ControlPhase = 'intro' | 'sort' | 'allocate' | 'reconciled';

export interface CredStatementZeroProps {
  brand: BrandDefinition;
  muted: boolean;
  onToggleMute: () => void;
  onQuitToHome: () => void;
  onComplete: (summary: WallRunSummary) => void;
  onTrackEvent: (payload: {
    eventType: string;
    brandSlug?: string;
    score?: number;
    missedGate?: string | null;
  }) => void;
}

const SORT_BINS: Array<{
  key: TransactionCategory;
  label: string;
  sub: string;
  beginnerTip: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    key: 'essential',
    label: 'ESSENTIAL',
    sub: 'Must-pay bills',
    beginnerTip: 'Power, wifi, commute & core living needs.',
    icon: Zap,
  },
  {
    key: 'subscription',
    label: 'SUBSCRIPTION',
    sub: 'Monthly autopay',
    beginnerTip: 'Streaming or cloud apps billed every month.',
    icon: RefreshCw,
  },
  {
    key: 'optional',
    label: 'OPTIONAL',
    sub: 'Wants & treats',
    beginnerTip: 'Fun lifestyle buys — flexible vs urgent bills.',
    icon: Sliders,
  },
  {
    key: 'duplicate',
    label: 'FLAG DUPLICATE',
    sub: 'Double swipe!',
    beginnerTip: 'Exact same amount & time? Flag it for refund!',
    icon: Flag,
  },
];

const SESSION_DURATION_SEC = 52;

function formatInr(val: number): string {
  return `₹${Math.round(val).toLocaleString('en-IN')}`;
}

export function CredStatementZero({
  brand,
  muted,
  onToggleMute,
  onQuitToHome,
  onComplete,
  onTrackEvent,
}: CredStatementZeroProps) {
  const [phase, setPhase] = useState<ControlPhase>('intro');
  const [simState, setSimState] = useState<CredSimulationState>(() =>
    createInitialCredState(CRED_SCENARIOS[0])
  );
  const [paused, setPaused] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(SESSION_DURATION_SEC);
  const [microNote, setMicroNote] = useState('Your statement has entered the building.');
  const [activeEduTip, setActiveEduTip] = useState<string | null>(null);
  const [eduIndex, setEduIndex] = useState(0);
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [spriteReaction, setSpriteReaction] = useState<{
    emotion: SpriteEmotion;
    speaker: string;
    quote: string;
    beginnerNote?: string;
  } | null>(null);
  const [openExplainer, setOpenExplainer] = useState<keyof typeof CRED_JARGON_EXPLAINERS | null>(null);
  const [showZeroBurst, setShowZeroBurst] = useState(false);

  const reactionTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const zeroTriggeredRef = useRef(false);

  const binRefs = useRef<Partial<Record<TransactionCategory, HTMLButtonElement | null>>>({});
  const bucketRefs = useRef<Partial<Record<AllocationBucketKey, HTMLDivElement | null>>>({});
  const trackedStartRef = useRef(false);
  const finishedOnceRef = useRef(false);

  const metrics = useMemo(() => computeCredMetrics(simState), [simState]);

  const unsortedTransactions = useMemo(
    () => simState.scenario.transactions.filter((tx) => !simState.sortedMap[tx.id]),
    [simState.scenario.transactions, simState.sortedMap]
  );
  const activeCard = unsortedTransactions[0] ?? null;

  // Compute live sorted category subtotals for the visual mini chart
  const categoryTotals = useMemo(() => {
    const totals: Record<TransactionCategory, number> = {
      essential: 0,
      subscription: 0,
      optional: 0,
      duplicate: 0,
    };
    for (const tx of simState.scenario.transactions) {
      const cat = simState.sortedMap[tx.id];
      if (cat) totals[cat] += tx.amount;
    }
    return totals;
  }, [simState.scenario.transactions, simState.sortedMap]);

  const triggerSpriteReaction = useCallback(
    (emotion: SpriteEmotion, speaker: string, quote: string, beginnerNote?: string) => {
      if (reactionTimeoutRef.current) clearTimeout(reactionTimeoutRef.current);
      setSpriteReaction({ emotion, speaker, quote, beginnerNote });
      reactionTimeoutRef.current = setTimeout(() => {
        setSpriteReaction(null);
      }, 4000);
    },
    []
  );

  // Clear active reaction timer on unmount to prevent post-unmount state updates
  useEffect(() => {
    return () => {
      if (reactionTimeoutRef.current) clearTimeout(reactionTimeoutRef.current);
    };
  }, []);

  // Cycle CRED Sprite Quote Shower lines naturally while active
  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => {
      setQuoteIdx((prev) => (prev + 1) % CRED_SPRITE_QUOTES.length);
    }, 5800);
    return () => clearInterval(t);
  }, [paused]);

  // Brief celebratory confetti burst when user clears Statement Due to ₹0
  useEffect(() => {
    if (metrics.statementClearedZero && !zeroTriggeredRef.current) {
      zeroTriggeredRef.current = true;
      setShowZeroBurst(true);
      const t = setTimeout(() => setShowZeroBurst(false), 2600);
      return () => clearTimeout(t);
    }
    if (!metrics.statementClearedZero) {
      zeroTriggeredRef.current = false;
    }
  }, [metrics.statementClearedZero]);

  const activeQuoteItem = useMemo(() => {
    if (spriteReaction) return spriteReaction;
    const base = CRED_SPRITE_QUOTES[quoteIdx];
    if (timeRemaining <= 10 && phase !== 'intro' && phase !== 'reconciled') {
      return {
        emotion: 'panicked' as SpriteEmotion,
        speaker: 'CLOCK TICKING!',
        quote: '"Final 10s! Clear that Statement Due to ₹0 before closing bell."',
        beginnerNote: 'Tap FULL CLEAR on Bucket #1 to smash your card bill cleanly!',
      };
    }
    return base;
  }, [phase, quoteIdx, spriteReaction, timeRemaining]);

  const enterControlRoom = useCallback(() => {
    audioSynth.unlock();
    audioSynth.playClick('soft');
    if (!trackedStartRef.current) {
      trackedStartRef.current = true;
      onTrackEvent({ eventType: 'statement_started', brandSlug: 'cred' });
    }
    setMicroNote('Every rupee has a destination.');
    triggerSpriteReaction(
      'sprint',
      'CONTROL ROOM READY',
      '"Sort each bill into its real bucket — zero finance degree required!"',
      'Tip: Swipe or tap any of the 4 bins below the card.'
    );
    setPhase('sort');
  }, [onTrackEvent, triggerSpriteReaction]);

  // Brief cinematic opener auto-entry after 3.4s if user sits back to watch
  useEffect(() => {
    if (phase !== 'intro' || paused) return;
    const t = setTimeout(enterControlRoom, 3400);
    return () => clearTimeout(t);
  }, [enterControlRoom, paused, phase]);

  // Master 45-60s session clock + automatic reconciliation fallback if timer expires
  useEffect(() => {
    if (phase === 'intro' || phase === 'reconciled' || paused) return;
    const interval = setInterval(() => {
      if (document.hidden) return;
      setSimState((prev) => ({ ...prev, elapsedSec: prev.elapsedSec + 0.25 }));
      setTimeRemaining((prev) => {
        const next = Math.max(0, Number((prev - 0.25).toFixed(2)));
        if (next === 10) {
          audioSynth.playWallApproaching(true);
          setMicroNote("Outstanding. Let's make it outstanding no more.");
        }
        if (next <= 0) {
          setPhase('reconciled');
        }
        return next;
      });
    }, 250);
    return () => clearInterval(interval);
  }, [paused, phase]);

  // Gentle transition chime when entering final reconciled showcase
  useEffect(() => {
    if (phase !== 'reconciled') return;
    if (metrics.statementClearedZero) {
      audioSynth.playCorrect(4);
      setMicroNote('Zero is a beautiful number.');
    } else {
      audioSynth.playBriefEnter();
      setMicroNote('Your finances have been reconciled.');
    }
    onTrackEvent({
      eventType: 'statement_reconciled',
      brandSlug: 'cred',
      score: metrics.outcome.legacyScore4,
      missedGate: metrics.outcome.key,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const handleSortCard = useCallback(
    (category: TransactionCategory) => {
      if (!activeCard) return;
      const { next, isExpected } = sortTransaction(simState, activeCard.id, category);
      setSimState(next);

      if (category === 'duplicate' && isExpected) {
        audioSynth.playCoinPickup(true);
        setMicroNote(`Duplicate caught: +${formatInr(activeCard.amount)} restored to balance.`);
        setActiveEduTip(activeCard.note);
        triggerSpriteReaction(
          'hyped',
          'HAWK-EYE AUDIT · +₹480 SAVED',
          '"Caught that double latte swipe like a true deadpan legend!"',
          'Plain English: You just prevented paying twice for the exact same purchase.'
        );
      } else if (isExpected) {
        audioSynth.playPickOption(1);
        setMicroNote(
          category === 'subscription'
            ? 'Subscriptions. They never forget.'
            : 'Ledger organized.'
        );
        setActiveEduTip(activeCard.note);
        triggerSpriteReaction(
          category === 'subscription' ? 'sprint' : 'hyped',
          category === 'subscription' ? 'AUTO-RENEW SPOTTED' : 'CLEAN SORT ✓',
          category === 'subscription'
            ? '"Another monthly autopay tagged. Watch out for silent free trials!"'
            : '"Sorted cleanly. Every rupee now knows where it sits."',
          activeCard.note
        );
      } else {
        audioSynth.playPickOption(0);
        setMicroNote(activeCard.note);
        setActiveEduTip(activeCard.note);
        triggerSpriteReaction(
          'panicked',
          'RE-CHECK THAT SLIP!',
          '"Hmm, check the card badge — you can still clear the statement cleanly!"',
          activeCard.note
        );
      }

      const remainingAfter = next.scenario.transactions.filter((tx) => !next.sortedMap[tx.id]);
      if (remainingAfter.length === 0) {
        setTimeout(() => {
          audioSynth.playTabSwitch();
          setMicroNote('Priorities look good on you.');
          triggerSpriteReaction(
            'hyped',
            'PHASE 2 · TIME TO PAY',
            '"Now drop your money tokens onto the bills — aim for ₹0 Statement Due!"',
            'Beginner guide: Bucket #1 (Statement Clear) avoids card interest completely.'
          );
          setPhase('allocate');
        }, 380);
      }
    },
    [activeCard, onTrackEvent, simState, triggerSpriteReaction]
  );

  const handleCardDragEnd = useCallback(
    (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
      const px = info.point.x;
      const py = info.point.y;
      for (const bin of SORT_BINS) {
        const el = binRefs.current[bin.key];
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (px >= rect.left - 12 && px <= rect.right + 12 && py >= rect.top - 12 && py <= rect.bottom + 12) {
          handleSortCard(bin.key);
          return;
        }
      }
    },
    [handleSortCard]
  );

  const handleTokenDragEnd = useCallback(
    (amount: number) =>
      (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
        const px = info.point.x;
        const py = info.point.y;
        const keys: AllocationBucketKey[] = ['statement', 'obligations', 'recurring'];
        for (const key of keys) {
          const el = bucketRefs.current[key];
          if (!el) continue;
          const rect = el.getBoundingClientRect();
          if (px >= rect.left - 8 && px <= rect.right + 8 && py >= rect.top - 8 && py <= rect.bottom + 8) {
            setSimState((prev) => {
              const currentVal = prev.allocations[key];
              const next = allocateFundsToBucket(prev, key, currentVal + amount);
              if (next.allocations[key] !== currentVal) {
                audioSynth.playCoinPickup(false);
              }
              return next;
            });
            return;
          }
        }
      },
    []
  );

  const handleSetBucketAmount = (key: AllocationBucketKey, amount: number, customMsg?: string) => {
    audioSynth.unlock();
    setSimState((prev) => {
      const next = allocateFundsToBucket(prev, key, amount);
      const nextMetrics = computeCredMetrics(next);
      if (key === 'statement' && nextMetrics.statementClearedZero) {
        audioSynth.playCopySuccess();
        setMicroNote('Zero is a beautiful number.');
        triggerSpriteReaction(
          'hyped',
          'STATEMENT ZERO ACHIEVED ★',
          '"Indiranagar ka Gunda approves. ₹0 owed. Zero interest paid!"',
          'You cleared the full bill on time — that’s peak financial hygiene.'
        );
      } else {
        audioSynth.playCoinPickup(false);
        if (customMsg) setMicroNote(customMsg);
        if (nextMetrics.deadlinesManagedCount === 3) {
          triggerSpriteReaction(
            'hyped',
            'ALL 3 VAULTS COVERED',
            '"Zero stress. Every due date is funded with cash left to spare!"'
          );
        }
      }
      return next;
    });
  };

  const handleMinDueTrap = (minAmt: number, eduNote: string) => {
    audioSynth.playPickOption(0);
    setSimState((prev) => allocateFundsToBucket(prev, 'statement', minAmt));
    setMicroNote('Minimum due paid — balance still open.');
    setActiveEduTip(eduNote);
    triggerSpriteReaction(
      'panicked',
      'WAIT — MIN DUE TRAP!',
      '"Minimum Due only dodges a late fee — ₹16,650 is still piling up interest!"',
      'Tap FULL CLEAR instead so the remaining balance goes all the way to ₹0.'
    );
  };

  const handleToggleSubAudit = () => {
    audioSynth.playToggle(!simState.subscriptionsTrimmed);
    const willTrim = !simState.subscriptionsTrimmed;
    setSimState((prev) => toggleSubscriptionAudit(prev));
    setMicroNote(
      willTrim ? 'Paused ₹2,400 unused auto-renewals.' : 'Restored full subscription vault.'
    );
    if (willTrim) {
      triggerSpriteReaction(
        'hyped',
        'SUBSCRIPTION SLASHED · ₹2,400 SAVED',
        '"CloudVault auto-renewal cancelled before payday. Subscriptions never forget, but you just remembered!"'
      );
    }
  };

  const handleProceedToCertificate = () => {
    if (finishedOnceRef.current) return;
    finishedOnceRef.current = true;
    audioSynth.playClick('hard');
    onComplete(buildCredVerdictSummary(brand, simState));
  };

  const handleRestart = () => {
    finishedOnceRef.current = false;
    zeroTriggeredRef.current = false;
    setPaused(false);
    setSimState(createInitialCredState(CRED_SCENARIOS[0]));
    setTimeRemaining(SESSION_DURATION_SEC);
    setActiveEduTip(null);
    setSpriteReaction(null);
    setOpenExplainer(null);
    setMicroNote('Your statement has entered the building.');
    setPhase('sort');
    audioSynth.playRunStart();
  };

  const clearedPct = Math.round(
    (1 - metrics.outstandingStatementBalance / simState.scenario.initialStatementDue) * 100
  );

  return (
    <div className="relative flex flex-col justify-between min-h-[100dvh] w-full bg-[#0A0B0F] text-[#F8F7F4] overflow-hidden select-none">
      {/* Subtle Architectural Brushed Obsidian Grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-35"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 0%, rgba(229,193,88,0.12), transparent 55%), linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)',
          backgroundSize: '100% 100%, 36px 36px, 36px 36px',
        }}
        aria-hidden="true"
      />

      {/* PHASE 0: CINEMATIC INTRODUCTION */}
      {phase === 'intro' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="relative z-10 flex-1 flex flex-col justify-between px-5 pt-6 pb-8 text-center"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono-hud text-[10px] font-bold tracking-[0.22em] text-[#E5C158] uppercase">
              CRED PRESENTS
            </span>
            <button
              type="button"
              onClick={onQuitToHome}
              className="font-mono-hud text-[10px] font-bold px-2.5 py-1 rounded-full border border-white/15 bg-white/5 text-white/75"
            >
              EXIT
            </button>
          </div>

          <div className="my-auto space-y-4 max-w-[340px] mx-auto">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.45 }}
              className="flex items-center justify-center gap-3"
            >
              <motion.div
                animate={{ y: [0, -5, 0], rotate: [-2, 2, -2] }}
                transition={{ repeat: Infinity, duration: 2.8, ease: 'easeInOut' }}
                className="w-20 h-20 rounded-2xl border border-[#E5C158]/55 bg-gradient-to-br from-[#1C1D24] to-[#0B0C10] shadow-[0_0_32px_rgba(229,193,88,0.25)] flex items-center justify-center p-1.5"
              >
                <BrandSprite
                  slug="cred"
                  emotion="hyped"
                  accentColor="#D4AF37"
                  alt="CRED Mascot"
                  className="w-16 h-16"
                />
              </motion.div>
              <div className="rounded-xl bg-[#14151D] border border-[#E5C158]/35 px-3 py-2 text-left max-w-[190px]">
                <div className="font-mono-hud text-[8.5px] font-bold tracking-wider text-[#E5C158]">
                  CRED MASCOT · LIVE
                </div>
                <p className="text-[11px] text-white/90 leading-snug mt-0.5 italic">
                  &ldquo;Calm face. Sharp receipts. Let&rsquo;s wipe ₹18,500 down to zero.&rdquo;
                </p>
              </div>
            </motion.div>

            <div className="space-y-1.5">
              <h1 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight text-white">
                STATEMENT ZERO
              </h1>
              <p className="font-editorial italic text-xl text-[#E5C158]">
                &ldquo;One statement. Can you bring it to zero?&rdquo;
              </p>
              <p className="text-xs text-[#9CA3AF] leading-relaxed">
                Zero finance jargon required — sort 6 quick card slips, dodge sneaky auto-renewals,
                and clear the bill to ₹0.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 text-left">
              <div className="rounded-xl bg-[#13141B] border border-white/15 p-3">
                <div className="font-mono-hud text-[9px] text-[#9CA3AF]">BANK CASH READY</div>
                <div className="font-mono-hud text-base font-extrabold text-white tabular-nums">
                  {formatInr(simState.scenario.availableFunds)}
                </div>
                <div className="text-[9.5px] text-white/50 mt-0.5">Money in your account</div>
              </div>
              <div className="rounded-xl bg-[#13141B] border border-[#E5C158]/40 p-3">
                <div className="font-mono-hud text-[9px] text-[#E5C158]">CARD BILL TO CLEAR</div>
                <div className="font-mono-hud text-base font-extrabold text-[#E5C158] tabular-nums">
                  {formatInr(simState.scenario.initialStatementDue)}
                </div>
                <div className="text-[9.5px] text-white/50 mt-0.5">Goal: bring this to ₹0</div>
              </div>
            </div>

            <button
              type="button"
              onClick={enterControlRoom}
              className="w-full py-3.5 px-5 rounded-full bg-gradient-to-b from-[#FCE89C] via-[#E5C158] to-[#C2982E] text-[#111114] font-mono-hud text-xs font-extrabold tracking-widest uppercase shadow-[0_8px_24px_rgba(229,193,88,0.28)] active:scale-[0.98] inline-flex items-center justify-center gap-2"
            >
              <span>ENTER CONTROL ROOM</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="font-mono-hud text-[9.5px] tracking-wider text-white/45 uppercase">
            FICTIONAL SIMULATION · NO REAL ACCOUNTS OR CREDIT DATA
          </div>
        </motion.div>
      )}

      {/* ACTIVE SIMULATION HEADER (Phases 1 & 2) */}
      {(phase === 'sort' || phase === 'allocate') && (
        <header className="relative z-20 px-3 pt-2.5 pb-2 border-b border-white/10 bg-[#0D0E14]/90 backdrop-blur-md space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-5 h-5 rounded-md bg-[#E5C158]/15 border border-[#E5C158]/60 flex items-center justify-center font-mono-hud text-[10px] font-extrabold text-[#E5C158]">
                ₹
              </span>
              <span className="font-mono-hud text-[11px] font-extrabold tracking-[0.14em] text-[#E5C158] truncate">
                CRED · STATEMENT ZERO
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <span className="font-mono-hud text-[10.5px] font-bold px-2 py-0.5 rounded-full border border-white/15 bg-white/5 text-white tabular-nums inline-flex items-center gap-1">
                <Clock className="w-3 h-3 text-[#E5C158]" />
                {timeRemaining.toFixed(1)}s
              </span>
              <button
                type="button"
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                onClick={onToggleMute}
                className="w-7 h-7 rounded-lg border border-white/15 bg-white/5 flex items-center justify-center text-white/80"
              >
                {muted ? <VolumeX className="w-3.5 h-3.5 text-[#EF4444]" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                aria-label="Pause simulation"
                onClick={() => setPaused(true)}
                className="w-7 h-7 rounded-lg border border-white/15 bg-white/5 flex items-center justify-center text-white/80"
              >
                <Pause className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* 3-Step Capsule Switcher */}
          <div className="grid grid-cols-3 gap-1.5 font-mono-hud text-[9.5px] font-bold tracking-wider">
            <button
              type="button"
              onClick={() => setPhase('sort')}
              className={`py-1 rounded-lg border transition ${
                phase === 'sort'
                  ? 'border-[#E5C158] bg-[#E5C158]/15 text-[#FCE89C]'
                  : 'border-white/10 bg-white/[0.03] text-white/55'
              }`}
            >
              1. SORT ({metrics.sortedCount}/{simState.scenario.transactions.length})
            </button>
            <button
              type="button"
              onClick={() => setPhase('allocate')}
              className={`py-1 rounded-lg border transition ${
                phase === 'allocate'
                  ? 'border-[#E5C158] bg-[#E5C158]/15 text-[#FCE89C]'
                  : 'border-white/10 bg-white/[0.03] text-white/55'
              }`}
            >
              2. ALLOCATE &amp; DUE
            </button>
            <button
              type="button"
              onClick={() => setPhase('reconciled')}
              className="py-1 rounded-lg border border-white/10 bg-white/[0.03] text-white/55"
            >
              3. ZERO ({clearedPct}%)
            </button>
          </div>

          {/* Glowing Gold Ledger Summary Card with Beginner ? Explain Toggles */}
          <div className="rounded-xl bg-[#13141C] border border-[#E5C158]/35 px-3 py-2 space-y-1.5 relative overflow-hidden">
            {showZeroBurst && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: [0, 1, 1, 0], y: [-2, -10, -16] }}
                transition={{ duration: 2.2 }}
                className="pointer-events-none absolute inset-x-0 top-1 flex justify-center gap-3 text-[11px] font-mono-hud font-extrabold text-[#10B981]"
              >
                <span>✨ ₹0 CLEARED ✨</span>
                <span>★ ZERO INTEREST ★</span>
              </motion.div>
            )}
            <div className="grid grid-cols-2 divide-x divide-white/10">
              <div className="pr-2">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono-hud text-[9px] text-[#9CA3AF]">AVAILABLE FUNDS</span>
                  <button
                    type="button"
                    aria-label="Explain Available Funds"
                    onClick={() =>
                      setOpenExplainer((cur) => (cur === 'availableFunds' ? null : 'availableFunds'))
                    }
                    className="text-white/55 hover:text-[#E5C158] transition"
                  >
                    <HelpCircle className="w-3 h-3" />
                  </button>
                </div>
                <div className="font-mono-hud text-base font-extrabold text-white tabular-nums">
                  {formatInr(metrics.remainingFunds)}
                </div>
              </div>
              <div className="pl-3">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono-hud text-[9px] text-[#E5C158]">STATEMENT DUE</span>
                  <button
                    type="button"
                    aria-label="Explain Statement Due"
                    onClick={() =>
                      setOpenExplainer((cur) => (cur === 'statementDue' ? null : 'statementDue'))
                    }
                    className="text-[#E5C158]/70 hover:text-[#FCE89C] transition"
                  >
                    <HelpCircle className="w-3 h-3" />
                  </button>
                </div>
                <div
                  className="font-mono-hud text-base font-extrabold tabular-nums transition-colors"
                  style={{ color: metrics.statementClearedZero ? '#10B981' : '#E5C158' }}
                >
                  {formatInr(metrics.outstandingStatementBalance)}
                </div>
              </div>
            </div>
            <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden">
              <motion.div
                className="h-full rounded-full"
                animate={{ width: `${Math.max(4, clearedPct)}%` }}
                style={{
                  backgroundColor: metrics.statementClearedZero ? '#10B981' : '#E5C158',
                }}
              />
            </div>

            <AnimatePresence>
              {openExplainer && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="mt-1 rounded-lg bg-[#0A0B0F] border border-[#E5C158]/40 px-2.5 py-1.5 flex items-start justify-between gap-2 text-left">
                    <p className="text-[10px] text-[#FCE89C] leading-snug">
                      <strong className="font-mono-hud uppercase mr-1">
                        {CRED_JARGON_EXPLAINERS[openExplainer].term}:
                      </strong>
                      {CRED_JARGON_EXPLAINERS[openExplainer].simple}
                    </p>
                    <button
                      type="button"
                      onClick={() => setOpenExplainer(null)}
                      className="font-mono-hud text-[9px] text-white/60 shrink-0 underline"
                    >
                      OK
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </header>
      )}

      {/* PHASE 1: TRANSACTION SORTING (DRAG CARD OR TAP BIN) */}
      {phase === 'sort' && (
        <main className="relative z-10 flex-1 flex flex-col justify-between px-3.5 py-2.5 gap-2">
          {/* Mini Live Category Flow Bar Chart */}
          <div className="rounded-xl bg-[#111218] border border-white/10 px-3 py-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 font-mono-hud text-[9px] text-white/70">
              <Layers className="w-3.5 h-3.5 text-[#E5C158]" />
              <span>INCOMING LEDGER</span>
            </div>
            <div className="flex items-center gap-1.5 font-mono-hud text-[9px] font-bold">
              <span className="text-[#10B981]">ESS {formatInr(categoryTotals.essential)}</span>
              <span className="text-white/25">·</span>
              <span className="text-[#60A5FA]">SUB {formatInr(categoryTotals.subscription)}</span>
              <span className="text-white/25">·</span>
              <span className="text-[#E5C158]">DUP {metrics.duplicateCaught ? 'CAUGHT' : '0'}</span>
            </div>
          </div>

          {/* Draggable Active Metallic Transaction Card */}
          <div className="flex-1 flex flex-col items-center justify-center min-h-[168px]">
            <AnimatePresence mode="wait">
              {activeCard ? (
                <motion.div
                  key={activeCard.id}
                  drag
                  dragSnapToOrigin
                  dragElastic={0.45}
                  whileDrag={{ scale: 1.04, rotate: 1.5, zIndex: 40 }}
                  onDragEnd={handleCardDragEnd}
                  initial={{ opacity: 0, y: 16, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -14, scale: 0.94 }}
                  transition={{ duration: 0.22 }}
                  className="w-full rounded-2xl bg-gradient-to-br from-[#1C1E28] via-[#13141B] to-[#0D0E13] border border-[#E5C158]/45 p-4 shadow-[0_14px_30px_rgba(0,0,0,0.45)] cursor-grab active:cursor-grabbing space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 font-mono-hud text-[9.5px]">
                    <span className="px-2 py-0.5 rounded-md bg-white/10 border border-white/15 font-bold text-white/85">
                      {activeCard.tag}
                    </span>
                    {activeCard.hintBadge && (
                      <span className="px-2 py-0.5 rounded-md bg-[#E5C158]/15 border border-[#E5C158]/60 text-[#FCE89C] font-bold inline-flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        {activeCard.hintBadge}
                      </span>
                    )}
                  </div>

                  <div>
                    <div className="font-display font-bold text-base sm:text-lg text-white leading-tight">
                      {activeCard.merchant}
                    </div>
                    <div className="font-mono-hud text-2xl font-extrabold text-[#E5C158] tabular-nums mt-0.5">
                      {formatInr(activeCard.amount)}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-white/10 flex items-center justify-between font-mono-hud text-[9.5px] text-white/60">
                    <span>
                      {activeCard.timestamp} · ··{activeCard.cardLast4}
                    </span>
                    <span className="text-[#E5C158] font-bold">DRAG OR TAP BIN ↓</span>
                  </div>
                </motion.div>
              ) : (
                <div className="text-center space-y-2">
                  <div className="font-mono-hud text-xs font-bold text-[#10B981]">
                    ALL TRANSACTIONS SORTED
                  </div>
                  <button
                    type="button"
                    onClick={() => setPhase('allocate')}
                    className="px-4 py-2 rounded-full bg-[#E5C158] text-[#111114] font-mono-hud text-xs font-extrabold"
                  >
                    MOVE TO FUND ALLOCATION →
                  </button>
                </div>
              )}
            </AnimatePresence>
          </div>

          {/* 4 Tactile Drop-Zone Bins */}
          <div className="grid grid-cols-2 gap-2">
            {SORT_BINS.map((bin) => {
              const Icon = bin.icon;
              const isDupBin = bin.key === 'duplicate';
              return (
                <button
                  key={bin.key}
                  ref={(el) => {
                    binRefs.current[bin.key] = el;
                  }}
                  type="button"
                  onClick={() => handleSortCard(bin.key)}
                  className={`rounded-xl border p-2.5 text-left transition active:scale-95 ${
                    isDupBin
                      ? 'bg-[#17150E] border-[#E5C158]/60 hover:bg-[#1F1B10]'
                      : 'bg-[#12131A] border-white/20 hover:border-white/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`font-mono-hud text-[10px] font-extrabold ${
                        isDupBin ? 'text-[#FCE89C]' : 'text-white'
                      }`}
                    >
                      {bin.label}
                    </span>
                    <Icon
                      className={`w-3.5 h-3.5 ${isDupBin ? 'text-[#E5C158]' : 'text-white/60'}`}
                    />
                  </div>
                  <div className="flex items-center justify-between mt-1 font-mono-hud text-[10px] text-white/55">
                    <span>{bin.sub}</span>
                    <span className="font-bold text-white tabular-nums">
                      {formatInr(categoryTotals[bin.key])}
                    </span>
                  </div>
                  <p className="text-[9.5px] text-white/45 leading-tight mt-0.5 truncate">
                    {bin.beginnerTip}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="font-mono-hud text-[9.5px] text-white/60 truncate">{microNote}</span>
            <button
              type="button"
              onClick={() => {
                audioSynth.playTabSwitch();
                setPhase('allocate');
              }}
              className="font-mono-hud text-[9.5px] font-bold text-[#E5C158] underline shrink-0"
            >
              ALLOCATE NOW →
            </button>
          </div>
        </main>
      )}

      {/* PHASE 2: FUND ALLOCATION & DEADLINE MANAGEMENT */}
      {phase === 'allocate' && (
        <main className="relative z-10 flex-1 flex flex-col justify-between px-3.5 py-2.5 gap-2 overflow-y-auto">
          {/* Draggable Rupee Tokens Strip */}
          <div className="rounded-xl bg-[#12131A] border border-white/15 px-3 py-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 font-mono-hud text-[9.5px] text-white/75">
              <Coins className="w-3.5 h-3.5 text-[#E5C158]" />
              <span>DRAG TOKEN TO VAULT:</span>
            </div>
            <div className="flex items-center gap-1.5">
              {[2000, 5000].map((tok) => (
                <motion.div
                  key={tok}
                  drag
                  dragSnapToOrigin
                  whileDrag={{ scale: 1.12, zIndex: 40 }}
                  onDragEnd={handleTokenDragEnd(tok)}
                  className="px-2.5 py-1 rounded-full bg-gradient-to-b from-[#FCE89C] to-[#D4AF37] text-[#111114] font-mono-hud text-[10px] font-extrabold cursor-grab active:cursor-grabbing shadow"
                >
                  +{formatInr(tok)}
                </motion.div>
              ))}
            </div>
          </div>

          {/* 3 Interactive Deadline & Obligation Vaults */}
          <div className="space-y-2">
            {simState.scenario.buckets.map((bucket) => {
              const target =
                bucket.key === 'recurring'
                  ? metrics.effectiveRecurringTarget
                  : bucket.targetAmount;
              const allocated = simState.allocations[bucket.key];
              const pct = Math.min(100, Math.round((allocated / Math.max(1, target)) * 100));
              const fulfilled = allocated >= target;

              return (
                <div
                  key={bucket.key}
                  ref={(el) => {
                    bucketRefs.current[bucket.key] = el;
                  }}
                  className={`rounded-xl border p-2.5 space-y-2 transition ${
                    fulfilled
                      ? 'bg-[#0C1914] border-[#10B981]/60'
                      : 'bg-[#13141C] border-white/15'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono-hud text-[10.5px] font-extrabold text-white truncate">
                          {bucket.title}
                        </span>
                        <span
                          className={`font-mono-hud text-[8.5px] font-bold px-1.5 py-0.5 rounded ${
                            bucket.key === 'statement'
                              ? 'bg-[#E5C158]/20 text-[#FCE89C]'
                              : 'bg-white/10 text-white/70'
                          }`}
                        >
                          {bucket.deadlineLabel}
                        </span>
                        {bucket.key === 'statement' && (
                          <button
                            type="button"
                            aria-label="Explain Minimum Due vs Full Clear"
                            onClick={() =>
                              setOpenExplainer((cur) =>
                                cur === 'minDueTrap' ? null : 'minDueTrap'
                              )
                            }
                            className="text-[#E5C158]/75 hover:text-[#FCE89C]"
                          >
                            <HelpCircle className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                      <p className="text-[10px] text-white/60 truncate">{bucket.hintText}</p>
                    </div>
                    <div className="text-right font-mono-hud shrink-0">
                      <div
                        className="text-sm font-extrabold tabular-nums"
                        style={{ color: fulfilled ? '#10B981' : '#E5C158' }}
                      >
                        {formatInr(allocated)}
                      </div>
                      <div className="text-[9px] text-white/50">of {formatInr(target)}</div>
                    </div>
                  </div>

                  <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-200"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: fulfilled ? '#10B981' : '#E5C158',
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-1.5 flex-wrap">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleSetBucketAmount(bucket.key, Math.max(0, allocated - 2000))}
                        className="px-2 py-1 rounded-lg bg-white/10 font-mono-hud text-[10px] font-bold active:scale-95"
                      >
                        -₹2K
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSetBucketAmount(bucket.key, allocated + 2000)}
                        className="px-2 py-1 rounded-lg bg-white/10 font-mono-hud text-[10px] font-bold active:scale-95"
                      >
                        +₹2K
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {bucket.key === 'statement' && bucket.minTrapAmount && !fulfilled && (
                        <button
                          type="button"
                          onClick={() => handleMinDueTrap(bucket.minTrapAmount!, bucket.eduNote)}
                          className="px-2 py-1 rounded-lg border border-white/25 bg-white/5 font-mono-hud text-[9.5px] font-bold text-white/80 active:scale-95"
                        >
                          MIN DUE ₹1,850
                        </button>
                      )}
                      {bucket.key === 'recurring' && (
                        <button
                          type="button"
                          onClick={handleToggleSubAudit}
                          className={`px-2 py-1 rounded-lg font-mono-hud text-[9.5px] font-bold border active:scale-95 ${
                            simState.subscriptionsTrimmed
                              ? 'border-[#10B981] bg-[#10B981]/20 text-[#6EE7B7]'
                              : 'border-[#E5C158]/50 bg-[#E5C158]/10 text-[#FCE89C]'
                          }`}
                        >
                          {simState.subscriptionsTrimmed ? '✓ SAVED ₹2,400' : 'PAUSE UNUSED (-₹2.4K)'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          handleSetBucketAmount(
                            bucket.key,
                            target,
                            bucket.key === 'statement'
                              ? 'Statement cleared to ₹0.'
                              : 'Obligation covered.'
                          )
                        }
                        className={`px-2.5 py-1 rounded-lg font-mono-hud text-[9.5px] font-extrabold active:scale-95 ${
                          fulfilled
                            ? 'bg-[#10B981] text-[#111114]'
                            : 'bg-[#E5C158] text-[#111114]'
                        }`}
                      >
                        {fulfilled ? '✓ FUNDED' : bucket.key === 'statement' ? 'FULL CLEAR' : 'COVER'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Inline Micro-Education Strip */}
          <div className="rounded-xl bg-[#101218] border border-white/10 px-3 py-2 flex items-start gap-2">
            <Info className="w-3.5 h-3.5 text-[#E5C158] shrink-0 mt-0.5" />
            <p className="text-[10.5px] text-white/75 leading-snug flex-1">
              {activeEduTip || CRED_EDUCATION_CARDS[eduIndex].summary}
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveEduTip(null);
                setEduIndex((i) => (i + 1) % CRED_EDUCATION_CARDS.length);
              }}
              className="font-mono-hud text-[9px] font-bold text-[#E5C158] shrink-0 underline"
            >
              TIP
            </button>
          </div>

          <button
            type="button"
            onClick={() => setPhase('reconciled')}
            className="w-full py-3 px-5 rounded-full bg-gradient-to-b from-[#FCE89C] via-[#E5C158] to-[#C2982E] text-[#111114] font-mono-hud text-xs font-extrabold tracking-widest uppercase shadow-[0_8px_22px_rgba(229,193,88,0.28)] active:scale-[0.98]"
          >
            {metrics.statementClearedZero
              ? 'RECONCILE STATEMENT AT ₹0 →'
              : `RECONCILE (${formatInr(metrics.outstandingStatementBalance)} LEFT) →`}
          </button>
        </main>
      )}

      {/* LIVE CRED SPRITE QUOTE SHOWER DOCK (Phases 1 & 2) */}
      {(phase === 'sort' || phase === 'allocate') && (
        <aside className="relative z-20 mx-3 mb-2.5 rounded-2xl bg-gradient-to-r from-[#151722] via-[#12131B] to-[#17150F] border border-[#E5C158]/40 px-2.5 py-2 shadow-[0_10px_24px_rgba(0,0,0,0.45)] flex items-center gap-2.5">
          <motion.div
            key={`${activeQuoteItem.emotion}-${activeQuoteItem.speaker}`}
            initial={{ scale: 0.85, rotate: -6 }}
            animate={{ scale: 1, rotate: [0, -3, 3, 0] }}
            transition={{ duration: 0.45 }}
            className="w-12 h-12 rounded-xl bg-[#0B0C10] border border-[#E5C158]/45 flex items-center justify-center shrink-0 p-1 shadow-inner"
          >
            <BrandSprite
              slug="cred"
              emotion={activeQuoteItem.emotion}
              accentColor="#D4AF37"
              alt={`CRED Mascot ${activeQuoteItem.emotion}`}
              className="w-10 h-10"
            />
          </motion.div>

          <div className="min-w-0 flex-1">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeQuoteItem.quote}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                transition={{ duration: 0.2 }}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="font-mono-hud text-[8.5px] font-extrabold tracking-wider text-[#E5C158] truncate">
                    {activeQuoteItem.speaker}
                  </span>
                  <button
                    type="button"
                    aria-label="Next CRED quote"
                    onClick={() => {
                      audioSynth.playClick('soft');
                      setSpriteReaction(null);
                      setQuoteIdx((i) => (i + 1) % CRED_SPRITE_QUOTES.length);
                    }}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 font-mono-hud text-[8px] font-bold text-white/80 shrink-0"
                  >
                    <Shuffle className="w-2.5 h-2.5 text-[#E5C158]" />
                    QUIP
                  </button>
                </div>
                <p className="text-[11px] font-medium text-white leading-snug line-clamp-2 mt-0.5">
                  {activeQuoteItem.quote}
                </p>
                {activeQuoteItem.beginnerNote && (
                  <p className="text-[9.5px] text-[#9CA3AF] leading-tight mt-0.5 line-clamp-1">
                    {activeQuoteItem.beginnerNote}
                  </p>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </aside>
      )}

      {/* PHASE 3: STATEMENT RECONCILED SHOWCASE -> PRESERVED SHARE CERTIFICATE */}
      {phase === 'reconciled' && (
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative z-10 flex-1 flex flex-col justify-between px-5 pt-6 pb-8 text-center"
        >
          <div className="font-mono-hud text-[10px] font-bold tracking-[0.2em] text-[#E5C158] uppercase">
            CONTROL ROOM RECONCILIATION
          </div>

          <div className="my-auto space-y-4 max-w-[330px] mx-auto">
            <motion.div
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 280, damping: 20 }}
              className="flex items-center justify-center gap-3"
            >
              <div className="w-32 h-32 rounded-3xl border border-[#10B981]/50 bg-gradient-to-br from-[#161922] to-[#0B0C10] shadow-[0_0_40px_rgba(16,185,129,0.22)] flex flex-col items-center justify-center">
                <span className="font-mono-hud text-[9px] tracking-[0.18em] text-white/60">
                  NET STATEMENT DUE
                </span>
                <span className="font-display font-extrabold text-2xl text-white tabular-nums mt-1">
                  {formatInr(metrics.outstandingStatementBalance)}
                </span>
              </div>
              <motion.div
                animate={{ y: [0, -6, 0] }}
                transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
                className="w-24 h-24 rounded-2xl border border-[#E5C158]/50 bg-[#12131A] p-2 flex items-center justify-center shadow-[0_0_24px_rgba(229,193,88,0.2)]"
              >
                <BrandSprite
                  slug="cred"
                  emotion={metrics.statementClearedZero ? 'hyped' : 'sprint'}
                  accentColor="#D4AF37"
                  alt="CRED Reconciled Mascot"
                  className="w-20 h-20"
                />
              </motion.div>
            </motion.div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#10B981]/15 border border-[#10B981]/50 font-mono-hud text-[10px] font-bold text-[#6EE7B7]">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>
                {metrics.statementClearedZero ? 'STATEMENT RECONCILED' : 'SIMULATION COMPLETE'}
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="font-mono-hud text-[10px] font-bold tracking-[0.18em] text-[#E5C158]">
                {metrics.outcome.title}
              </div>
              <p className="font-editorial italic text-xl text-white leading-snug">
                &ldquo;{metrics.outcome.tagline}&rdquo;
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 text-left">
              <div className="rounded-xl bg-[#13141C] border border-white/15 p-3">
                <div className="font-mono-hud text-[9px] text-white/55">TX SORTED</div>
                <div className="font-mono-hud text-sm font-extrabold text-white">
                  {metrics.sortAccuracyCount}/{simState.scenario.transactions.length}
                </div>
              </div>
              <div className="rounded-xl bg-[#13141C] border border-white/15 p-3">
                <div className="font-mono-hud text-[9px] text-white/55">DUPLICATE CAUGHT</div>
                <div className="font-mono-hud text-sm font-extrabold text-[#10B981]">
                  {metrics.duplicateCaught ? 'YES (+₹480)' : 'MISSED'}
                </div>
              </div>
              <div className="rounded-xl bg-[#13141C] border border-white/15 p-3">
                <div className="font-mono-hud text-[9px] text-white/55">DEADLINES MET</div>
                <div className="font-mono-hud text-sm font-extrabold text-white">
                  {metrics.deadlinesManagedCount}/3
                </div>
              </div>
              <div className="rounded-xl bg-[#13141C] border border-white/15 p-3">
                <div className="font-mono-hud text-[9px] text-white/55">RESERVE KEPT</div>
                <div className="font-mono-hud text-sm font-extrabold text-[#E5C158] tabular-nums">
                  {formatInr(metrics.remainingFunds)}
                </div>
              </div>
            </div>

            <div className="inline-block px-3 py-1 rounded-full bg-white/5 border border-white/15 font-mono-hud text-[10px] text-white/75">
              {microNote}
            </div>

            <button
              type="button"
              onClick={handleProceedToCertificate}
              className="w-full py-3.5 px-5 rounded-full bg-gradient-to-b from-[#FCE89C] via-[#E5C158] to-[#C2982E] text-[#111114] font-mono-hud text-xs font-extrabold tracking-widest uppercase shadow-[0_8px_24px_rgba(229,193,88,0.3)] active:scale-[0.98] inline-flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>VIEW PERFORMANCE CERTIFICATE</span>
            </button>
          </div>

          <div className="font-mono-hud text-[9px] text-white/45 uppercase">
            ENTERTAINMENT SIMULATION · NOT A CREDIT ASSESSMENT
          </div>
        </motion.div>
      )}

      {/* PAUSE MODAL */}
      {paused && (
        <div className="absolute inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-5">
          <div className="w-full max-w-[300px] rounded-2xl bg-[#13141C] border border-[#E5C158]/40 p-5 text-center space-y-3 shadow-2xl">
            <div className="font-mono-hud text-xs font-extrabold tracking-widest text-[#E5C158]">
              STATEMENT ZERO PAUSED
            </div>
            <p className="text-xs text-white/70">
              One statement. Bring obligations and allocations into harmony.
            </p>
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => setPaused(false)}
                className="w-full py-2.5 rounded-xl bg-[#E5C158] text-[#111114] font-mono-hud text-xs font-extrabold flex items-center justify-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>RESUME CONTROL ROOM</span>
              </button>
              <button
                type="button"
                onClick={handleRestart}
                className="w-full py-2.5 rounded-xl bg-white/10 text-white border border-white/20 font-mono-hud text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>RESTART STATEMENT</span>
              </button>
              <button
                type="button"
                onClick={onQuitToHome}
                className="w-full py-2.5 rounded-xl bg-[#7F1D1D] text-white border border-[#EF4444]/60 font-mono-hud text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Home className="w-3.5 h-3.5" />
                <span>QUIT TO HOME</span>
              </button>
              <a
                href={getJammieWaitlistUrl(0, brand.slug)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => audioSynth.playWaitlistClick()}
                className="w-full py-2.5 rounded-xl bg-[#0D7A56] text-white border border-[#10B981]/50 font-mono-hud text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <span>JOIN JAMMIE WAITLIST ↗</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
