'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import type { BrandDefinition, LaneIndex, PreparedGate } from '@/data/iconicBrands';
import type { SpriteEmotion } from '@/lib/caricatureSvg';
import type { GatePlayResult } from '@/lib/canvasExporter';
import { audioSynth } from '@/lib/audioSynth';
import { voiceManager } from '@/lib/voiceManager';
import { RunnerCanvas } from './RunnerCanvas';
import { CrtScreen } from './ui/ConsolePrimitives';

const BULLET_TIME_SEC = 6.0;
const CRUISE_TIME_SEC = 1.45;
const LANE_LABELS = ['LEFT', 'CENTER', 'RIGHT'] as const;

export function BulletTimeHUD({
  brand,
  gates,
  onComplete,
}: {
  brand: BrandDefinition;
  gates: PreparedGate[];
  onComplete: (results: GatePlayResult[]) => void;
}) {
  const [gateIndex, setGateIndex] = useState(0);
  const [phase, setPhase] = useState<'cruise' | 'bullet' | 'resolve'>('cruise');
  const [activeLane, setActiveLane] = useState<LaneIndex>(1);
  const [emotion, setEmotion] = useState<SpriteEmotion>('sprint');
  const [timeLeft, setTimeLeft] = useState(BULLET_TIME_SEC);
  const [gateProgress, setGateProgress] = useState(-1);
  const [slopProximity, setSlopProximity] = useState(0.18);
  const [score, setScore] = useState(0);
  const [results, setResults] = useState<GatePlayResult[]>([]);
  const [streak, setStreak] = useState(0);
  const [crtPulse, setCrtPulse] = useState<'pass' | 'hit' | null>(null);
  const [launchBanner, setLaunchBanner] = useState(true);
  const [feedbackBurst, setFeedbackBurst] = useState<{
    id: number;
    ok: boolean;
    label: string;
  } | null>(null);

  const touchStartX = useRef<number | null>(null);
  const lockedRef = useRef(false);
  const activeLaneRef = useRef<LaneIndex>(1);
  const lastTickStepRef = useRef<number>(-1);
  const currentGate = gates[gateIndex];

  useEffect(() => {
    const t = setTimeout(() => setLaunchBanner(false), 850);
    return () => clearTimeout(t);
  }, []);

  const switchLane = useCallback((nextLane: LaneIndex) => {
    if (activeLaneRef.current === nextLane) return;
    activeLaneRef.current = nextLane;
    setActiveLane(nextLane);
    audioSynth.playSwitchLane(nextLane);
  }, []);

  // Preload verdict callout voices lazily by Gate 3 so reveal has zero delay
  useEffect(() => {
    if (gateIndex >= 2) {
      voiceManager.preloadVerdict();
    }
  }, [gateIndex]);

  // Synchronize mascot running footsteps cleanly with gameplay phase (never inside rAF/render)
  useEffect(() => {
    if (phase === 'cruise') {
      audioSynth.setRunnerCadence('sprint');
    } else if (phase === 'bullet') {
      audioSynth.setRunnerCadence('bullet');
    } else {
      audioSynth.stopFootsteps();
    }
    return () => {
      audioSynth.stopFootsteps();
    };
  }, [phase]);

  const resolveGate = useCallback(
    (chosenLane: LaneIndex) => {
      if (lockedRef.current || !currentGate) return;
      lockedRef.current = true;
      setPhase('resolve');

      const picked = currentGate.options[chosenLane];
      const isCorrect = picked.kind === 'correct';
      const nextResults = [...results, { gate: currentGate, pickedIndex: chosenLane, isCorrect }];
      setResults(nextResults);

      if (isCorrect) {
        const nextStreak = streak + 1;
        setScore((s) => s + 1);
        setStreak(nextStreak);
        setEmotion('hyped');
        setCrtPulse('pass');
        setSlopProximity((p) => Math.max(0.08, p - 0.28));
        setFeedbackBurst({ id: Date.now(), ok: true, label: '+1 · ON-BRAND!' });
        audioSynth.playCorrect(nextStreak);
        if (gateIndex + 1 >= gates.length) {
          voiceManager.play('finished', {
            delayMs: 200,
            dedupeToken: `finish-${gateIndex}`,
          });
        } else if (nextStreak >= 2) {
          voiceManager.play('wow', {
            delayMs: 170,
            dedupeToken: `gate-${gateIndex}-ok`,
          });
        } else {
          voiceManager.play('great', {
            delayMs: 170,
            dedupeToken: `gate-${gateIndex}-ok`,
          });
        }
      } else {
        setStreak(0);
        setEmotion('panicked');
        setCrtPulse('hit');
        setSlopProximity((p) => Math.min(0.85, p + 0.34));
        setFeedbackBurst({ id: Date.now(), ok: false, label: '0 · AI SLOP SURGE!' });
        audioSynth.playWrong();
        audioSynth.playFounderTip();
        if (gateIndex + 1 >= gates.length) {
          voiceManager.play('finished', {
            delayMs: 200,
            dedupeToken: `finish-${gateIndex}`,
          });
        } else {
          voiceManager.play(gateIndex % 2 === 0 ? 'nope' : 'no-way', {
            delayMs: 180,
            dedupeToken: `gate-${gateIndex}-err`,
          });
        }

        // 1.5s Sonner Founder Tip Toast explaining why that call hurt the brand
        toast.custom(
          () => (
            <div className="w-[340px] max-w-[92vw] rounded-[14px] bg-[#111114] text-[#F6F3EC] border-[2.5px] border-[var(--jam-signal)] p-3 shadow-[0_6px_0_#111114]">
              <div className="font-mono-hud text-[10px] font-bold text-[var(--jam-signal)] uppercase">
                FOUNDER TIP · {currentGate.dimensionLabel}
              </div>
              <div className="font-editorial italic text-sm leading-snug mt-1">
                {currentGate.founderTip}
              </div>
            </div>
          ),
          { duration: 1500, position: 'top-center' }
        );
      }
      setTimeout(() => setCrtPulse(null), 420);

      setTimeout(() => {
        if (gateIndex + 1 >= gates.length) {
          audioSynth.playFinish(isCorrect ? score + 1 : score);
          onComplete(nextResults);
          return;
        }
        lockedRef.current = false;
        setEmotion('sprint');
        setGateIndex((i) => i + 1);
        setPhase('cruise');
        setGateProgress(-1);
        setTimeLeft(BULLET_TIME_SEC);
        audioSynth.playGateAdvance();
      }, 950);
    },
    [currentGate, gateIndex, gates.length, onComplete, results, score, streak]
  );

  // Cruise -> Bullet-Time -> Auto-Lock Timer
  useEffect(() => {
    if (phase === 'cruise') {
      const timer = setTimeout(() => {
        lockedRef.current = false;
        setTimeLeft(BULLET_TIME_SEC);
        setGateProgress(0);
        setPhase('bullet');
        audioSynth.playBulletTimeEnter();
      }, CRUISE_TIME_SEC * 1000);
      return () => clearTimeout(timer);
    }

    if (phase === 'bullet') {
      lastTickStepRef.current = -1;
      const started = performance.now();
      let raf = 0;
      const tick = (now: number) => {
        const elapsed = Math.max(0, (now - started) / 1000);
        const remaining = Math.max(0, BULLET_TIME_SEC - elapsed);
        setTimeLeft(remaining);
        setGateProgress(Math.min(1, elapsed / BULLET_TIME_SEC));

        // Soft urgency tick at 1.5s, 1.0s, and 0.5s remaining
        if (remaining > 0 && remaining <= 1.5) {
          const step = Math.ceil(remaining * 2); // 3 -> 2 -> 1
          if (step !== lastTickStepRef.current) {
            lastTickStepRef.current = step;
            audioSynth.playCountdownTick(step);
          }
        }

        if (remaining <= 0) {
          resolveGate(activeLaneRef.current);
          return;
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    }
  }, [phase, resolveGate]);

  // Keyboard support: ArrowLeft/Right/Up or A/D/W + Enter/Space to lock during Bullet-Time
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        switchLane(Math.max(0, activeLaneRef.current - 1) as LaneIndex);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        switchLane(Math.min(2, activeLaneRef.current + 1) as LaneIndex);
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        switchLane(1);
      } else if ((e.key === 'Enter' || e.key === ' ') && phase === 'bullet') {
        e.preventDefault();
        resolveGate(activeLaneRef.current);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, resolveGate, switchLane]);

  const handleLaneCardTap = (lane: LaneIndex) => {
    if (phase !== 'bullet') {
      switchLane(lane);
      return;
    }
    if (activeLaneRef.current === lane) {
      resolveGate(lane);
    } else {
      switchLane(lane);
    }
  };

  const soulPercent = Math.max(15, Math.round((1 - slopProximity) * 100));

  return (
    <div
      className="px-3 py-2.5 flex-1 flex flex-col justify-between gap-2 select-none"
      style={{ touchAction: 'pan-y' }}
      onPointerDown={(e) => {
        touchStartX.current = e.clientX;
      }}
      onPointerMove={(e) => {
        if (touchStartX.current === null) return;
        const delta = e.clientX - touchStartX.current;
        if (Math.abs(delta) >= 24) {
          if (delta < 0) {
            switchLane(Math.max(0, activeLaneRef.current - 1) as LaneIndex);
          } else {
            switchLane(Math.min(2, activeLaneRef.current + 1) as LaneIndex);
          }
          touchStartX.current = e.clientX;
        }
      }}
      onPointerUp={() => {
        touchStartX.current = null;
      }}
      onPointerCancel={() => {
        touchStartX.current = null;
      }}
    >
      {/* Slim 42px Dot-Matrix Console HUD Strip with 4-Pip Stepper & Streak */}
      <div className="rounded-xl bg-[#111114] text-[#F6F3EC] px-3 py-2 border-[2px] border-[var(--console-ink)] flex items-center gap-2">
        <span className="flex items-center gap-1.5 font-mono-hud text-[11px] font-bold text-[var(--mint)] shrink-0">
          <span className="w-2 h-2 rounded-full bg-[var(--mint)] animate-pulse" />
          <span className="max-w-[78px] truncate">{brand.name.toUpperCase()}</span>
        </span>

        {/* 4-Gate Mini Pip Indicators */}
        <div className="flex items-center gap-1 shrink-0" aria-label={`Gate ${gateIndex + 1} of 4`}>
          {[0, 1, 2, 3].map((idx) => {
            const done = results[idx];
            const isCurrent = idx === gateIndex;
            return (
              <span
                key={idx}
                className={`w-2 h-2 rounded-full transition-colors ${
                  done
                    ? done.isCorrect
                      ? 'bg-[#10B981]'
                      : 'bg-[#E63946]'
                    : isCurrent
                      ? 'bg-[#F59E0B] ring-2 ring-[#F59E0B]/40'
                      : 'bg-[#333844]'
                }`}
              />
            );
          })}
        </div>

        <div className="flex-1 flex items-center gap-1.5 min-w-0 font-mono-hud text-[10px]">
          <div className="flex-1 h-2 rounded-full bg-[#23262F] overflow-hidden">
            <div
              className="h-full transition-none"
              style={{
                width: `${phase === 'bullet' ? (timeLeft / BULLET_TIME_SEC) * 100 : soulPercent}%`,
                backgroundColor:
                  phase === 'bullet'
                    ? timeLeft < 2.0
                      ? '#E63946'
                      : '#F59E0B'
                    : '#10B981',
              }}
            />
          </div>
          <span className="w-8 text-right font-bold shrink-0">
            {phase === 'bullet' ? `${timeLeft.toFixed(1)}s` : `${soulPercent}%`}
          </span>
        </div>

        {streak >= 2 && (
          <span className="font-mono-hud text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-[#F59E0B] text-[#111114] shrink-0">
            🔥{streak}x
          </span>
        )}

        <span className="font-mono-hud text-[10px] font-extrabold px-2 py-0.5 rounded bg-[var(--jam)] text-white shrink-0">
          {score}/4
        </span>
      </div>

      {/* Expanded Vertical CRT 2D Runner Stage + Overlaid Floating Crisis Brief */}
      <motion.div
        animate={crtPulse === 'hit' ? { x: [-4, 4, -3, 3, 0] } : { x: 0 }}
        transition={{ duration: 0.28 }}
        className="flex-1 flex flex-col min-h-[360px] sm:min-h-[420px]"
      >
        <CrtScreen
          className={`flex-1 flex flex-col min-h-[360px] sm:min-h-[420px] transition-shadow duration-200 ${
            crtPulse === 'pass'
              ? 'ring-4 ring-[#10B981]/60'
              : crtPulse === 'hit'
                ? 'ring-4 ring-[#E63946]/70'
                : ''
          }`}
          innerClassName="relative flex-1 flex flex-col min-h-[360px] sm:min-h-[420px]"
        >
          <motion.div
            key={`${gateIndex}-${phase}`}
            initial={{ opacity: 0.72, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            className="pointer-events-none absolute top-2.5 left-2.5 right-2.5 z-30 rounded-xl px-2.5 py-2 border-[2px] border-[#111114] shadow-[0_3px_0_#111114] space-y-1"
            style={{
              backgroundColor: phase === 'bullet' ? 'rgba(246, 243, 236, 0.96)' : 'rgba(22, 24, 31, 0.92)',
              color: phase === 'bullet' ? '#111114' : '#E2E8F0',
            }}
          >
            <div className="flex items-center justify-between gap-2 font-mono-hud text-[9px] font-bold">
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--jam)] text-white">
                <span className="w-1.5 h-1.5 rounded-full bg-white" />
                {currentGate?.dimensionLabel.toUpperCase()}
              </span>
              <span className="opacity-75">
                {phase === 'cruise'
                  ? 'INCOMING WAVE'
                  : phase === 'bullet'
                    ? `WAVE 0${gateIndex + 1} · BULLET-TIME`
                    : `WAVE 0${gateIndex + 1} · RESOLVED`}
              </span>
            </div>
            <p className="text-xs font-bold leading-snug">
              {phase === 'cruise'
                ? `Approaching Gate ${gateIndex + 1} (${currentGate?.dimensionLabel}) — get ready to dodge...`
                : currentGate?.crisis}
            </p>
          </motion.div>

          {/* Brief Opening CRT Launch Overlay */}
          {launchBanner && gateIndex === 0 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.88 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
            >
              <div className="rounded-2xl bg-[#111114]/92 text-[#F6F3EC] border-[2.5px] border-[var(--amber)] px-5 py-2.5 shadow-[0_6px_0_#000] text-center">
                <div className="font-mono-hud text-[10px] font-bold text-[var(--amber)] tracking-widest">
                  4 GATES · 25 SECONDS
                </div>
                <div className="font-display font-extrabold text-xl tracking-tight">
                  OUTRUN AI SLOP!
                </div>
              </div>
            </motion.div>
          )}

          <div className="flex-1 relative min-h-[360px] sm:min-h-[420px]">
            <RunnerCanvas
              mascotSlug={brand.mascotSlug}
              accentColor={brand.accentColor}
              activeLane={activeLane}
              emotion={emotion}
              isBulletTime={phase === 'bullet'}
              gateProgress={gateProgress}
              slopProximity={slopProximity}
              feedbackBurst={feedbackBurst}
            />
          </div>
        </CrtScreen>
      </motion.div>

      {/* Compact Thumb-Zone Cartridge Deck + Aligned Lane Connector Strips */}
      <div className="rounded-[18px] bg-[var(--console-surface)] border-[2.5px] border-[var(--console-ink)] p-2 shadow-[0_4px_0_#111114] space-y-1.5">
        <div className="grid grid-cols-3 gap-1.5 px-1">
          {([0, 1, 2] as LaneIndex[]).map((lane) => (
            <div
              key={lane}
              className="h-1.5 rounded-full transition-all duration-150"
              style={{
                backgroundColor: activeLane === lane ? brand.accentColor : 'rgba(128,128,128,0.22)',
                boxShadow: activeLane === lane ? `0 0 8px ${brand.accentColor}` : 'none',
              }}
            />
          ))}
        </div>

        <div className="flex items-center justify-between font-mono-hud text-[10px] text-[var(--console-muted)] px-1">
          <span>SELECT_RESPONSE_CART // G0{gateIndex + 1}</span>
          <span className="text-[var(--jam)] font-bold">
            {phase === 'bullet' ? 'TAP ACTIVE CARD TO LOCK ✓' : 'SWIPE OR TAP LANE'}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {([0, 1, 2] as LaneIndex[]).map((lane) => {
            const opt = currentGate?.options[lane];
            const isSelected = activeLane === lane;
            return (
              <button
                key={lane}
                type="button"
                onClick={() => handleLaneCardTap(lane)}
                className={`console-bevel rounded-xl p-2 min-h-[76px] flex flex-col justify-between text-left transition-transform duration-150 ${
                  isSelected
                    ? 'bg-[var(--jam)] text-white scale-[1.01]'
                    : 'bg-[var(--console-bg)] text-[var(--console-ink)]'
                }`}
                style={
                  isSelected
                    ? { borderColor: '#111114', boxShadow: '0 4px 0 #111114' }
                    : undefined
                }
              >
                <div className="flex items-center justify-between gap-1 w-full">
                  <span
                    className={`font-mono-hud text-[9px] font-bold px-1.5 py-0.5 rounded self-start ${
                      isSelected
                        ? 'bg-white text-[#111114]'
                        : 'bg-[#111114] text-[#F6F3EC]'
                    }`}
                  >
                    {LANE_LABELS[lane]}
                  </span>
                  {isSelected && phase === 'bullet' && (
                    <span className="font-mono-hud text-[8px] font-extrabold text-[#FDE047]">
                      LOCK ✓
                    </span>
                  )}
                </div>
                <span className="text-[11px] sm:text-xs font-bold leading-tight mt-1">
                  {phase === 'cruise' ? '...' : opt?.label}
                </span>
              </button>
            );
          })}
        </div>

        <div className="rounded-lg bg-[var(--console-bg)] border border-[var(--console-ink)]/20 py-1 text-center font-mono-hud text-[9px] font-bold text-[var(--console-muted)]">
          ‹ SWIPE LEFT / RIGHT · OR PRESS ← ↑ → ›
        </div>
      </div>
    </div>
  );
}
