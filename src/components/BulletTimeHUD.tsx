'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import type { BrandDefinition, LaneIndex, PreparedGate } from '@/data/iconicBrands';
import type { SpriteEmotion } from '@/lib/caricatureSvg';
import type { GatePlayResult } from '@/lib/canvasExporter';
import { audioSynth } from '@/lib/audioSynth';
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

  const switchLane = useCallback((nextLane: LaneIndex) => {
    if (activeLaneRef.current === nextLane) return;
    activeLaneRef.current = nextLane;
    setActiveLane(nextLane);
    audioSynth.playSwitchLane();
  }, []);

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
        setScore((s) => s + 1);
        setEmotion('hyped');
        setSlopProximity((p) => Math.max(0.08, p - 0.28));
        setFeedbackBurst({ id: Date.now(), ok: true, label: '+1 · ON-BRAND!' });
        audioSynth.playCorrect();
      } else {
        setEmotion('panicked');
        setSlopProximity((p) => Math.min(0.85, p + 0.34));
        setFeedbackBurst({ id: Date.now(), ok: false, label: '0 · AI SLOP SURGE!' });
        audioSynth.playWrong();

        // 1.5s Sonner Founder Tip Toast explaining why that call hurt the brand
        toast.custom(
          () => (
            <div className="w-[340px] max-w-[92vw] rounded-[14px] bg-[var(--console-ink)] text-[#F6F3EC] border-[2.5px] border-[var(--jam-signal)] p-3 shadow-[0_6px_0_#111114]">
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
      }, 950);
    },
    [currentGate, gateIndex, gates.length, onComplete, results, score]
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
        const elapsed = (now - started) / 1000;
        const remaining = Math.max(0, BULLET_TIME_SEC - elapsed);
        setTimeLeft(remaining);
        setGateProgress(Math.min(1, elapsed / BULLET_TIME_SEC));

        // Soft urgency tick at 1.5s, 1.0s, and 0.5s remaining
        if (remaining > 0 && remaining <= 1.5) {
          const step = Math.ceil(remaining * 2); // 3 -> 2 -> 1
          if (step !== lastTickStepRef.current) {
            lastTickStepRef.current = step;
            audioSynth.playCountdownTick();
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
      className="px-3.5 py-3 flex-1 flex flex-col justify-between gap-2.5 select-none"
      style={{ touchAction: 'pan-y' }}
      onPointerDown={(e) => {
        touchStartX.current = e.clientX;
      }}
      onPointerUp={(e) => {
        if (touchStartX.current === null) return;
        const delta = e.clientX - touchStartX.current;
        touchStartX.current = null;
        if (Math.abs(delta) > 30) {
          if (delta < 0) {
            switchLane(Math.max(0, activeLaneRef.current - 1) as LaneIndex);
          } else {
            switchLane(Math.min(2, activeLaneRef.current + 1) as LaneIndex);
          }
        }
      }}
    >
      {/* Dot-Matrix Console HUD Strip */}
      <div className="rounded-xl bg-[var(--console-ink)] text-[#F6F3EC] px-3 py-2 border-[2px] border-[var(--console-ink)] space-y-1.5">
        <div className="flex items-center justify-between font-mono-hud text-[11px]">
          <span className="flex items-center gap-1.5 font-bold text-[var(--mint)]">
            <span className="w-2 h-2 rounded-full bg-[var(--mint)]" />
            {brand.name.toUpperCase()} · GATE {gateIndex + 1}/4
          </span>
          <span className="font-bold text-[var(--amber)]">
            SCORE {score}/4
          </span>
        </div>

        <div className="flex items-center gap-2 font-mono-hud text-[10px]">
          <span className="text-[#9CA3AF] shrink-0">
            {phase === 'bullet' ? 'BULLET-TIME' : phase === 'cruise' ? 'SPRINTING' : 'GATE HIT'}
          </span>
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
          <span className="w-11 text-right font-bold">
            {phase === 'bullet' ? `${timeLeft.toFixed(1)}s` : `${soulPercent}%`}
          </span>
        </div>
      </div>

      {/* Recessed CRT 2D Runner Box + Pinned 1-Line Crisis Prompt */}
      <CrtScreen className="p-2 space-y-2">
        <div
          className="rounded-xl px-2.5 py-2 border-[2px] border-[var(--console-ink)] text-xs font-bold leading-snug min-h-[44px] flex items-center justify-between gap-2"
          style={{
            backgroundColor: phase === 'bullet' ? '#F6F3EC' : '#16181F',
            color: phase === 'bullet' ? '#111114' : '#CBD5E1',
          }}
        >
          <span>
            {phase === 'cruise'
              ? `Approaching Gate ${gateIndex + 1} (${currentGate?.dimensionLabel})...`
              : currentGate?.crisis}
          </span>
          <span className="font-mono-hud text-[10px] px-1.5 py-0.5 rounded bg-[var(--console-ink)] text-[#F6F3EC] shrink-0">
            {currentGate?.dimensionLabel.toUpperCase()}
          </span>
        </div>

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
      </CrtScreen>

      {/* Stationary Thumb-Zone Cartridge Controls (Zero Tiny Moving Text) */}
      <div className="rounded-[18px] bg-[var(--console-surface)] border-[2.5px] border-[var(--console-ink)] p-2.5 shadow-[0_4px_0_#111114] space-y-2">
        <div className="flex items-center justify-between font-mono-hud text-[10px] text-[var(--console-muted)] px-0.5">
          <span>DECK-0{gateIndex + 1} // CHOOSE CALL</span>
          <span className="text-[var(--jam)] font-bold">
            {phase === 'bullet' ? 'TAP ACTIVE CARD TO LOCK' : 'SWIPE OR TAP LANE'}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {([0, 1, 2] as LaneIndex[]).map((lane) => {
            const opt = currentGate?.options[lane];
            const isSelected = activeLane === lane;
            return (
              <button
                key={lane}
                type="button"
                onClick={() => handleLaneCardTap(lane)}
                className={`console-bevel rounded-xl p-2 min-h-[82px] flex flex-col justify-between text-left ${
                  isSelected
                    ? 'bg-[var(--console-ink)] text-[#F6F3EC]'
                    : 'bg-[var(--console-bg)] text-[var(--console-ink)]'
                }`}
                style={
                  isSelected
                    ? { borderColor: brand.accentColor, boxShadow: `0 4px 0 ${brand.accentColor}` }
                    : undefined
                }
              >
                <div className="flex items-center justify-between gap-1 w-full">
                  <span
                    className={`font-mono-hud text-[9px] font-bold px-1.5 py-0.5 rounded self-start ${
                      isSelected
                        ? 'bg-white text-[var(--console-ink)]'
                        : 'bg-[var(--console-ink)] text-[#F6F3EC]'
                    }`}
                  >
                    {LANE_LABELS[lane]}
                  </span>
                  {isSelected && phase === 'bullet' && (
                    <span className="font-mono-hud text-[8px] font-bold text-[var(--amber)]">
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

        <div className="rounded-lg bg-[var(--console-bg)] border border-[var(--console-ink)]/20 py-1.5 text-center font-mono-hud text-[10px] font-bold text-[var(--console-muted)]">
          ‹ SWIPE LEFT / RIGHT · OR PRESS ← ↑ → ›
        </div>
      </div>
    </div>
  );
}
