'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import type { BrandDefinition, LaneIndex, PreparedGate } from '@/data/iconicBrands';
import type { SpriteEmotion } from '@/lib/caricatureSvg';
import type { GatePlayResult } from '@/lib/canvasExporter';
import { Volume2 } from 'pixelarticons/react/Volume2.js';
import { VolumeX } from 'pixelarticons/react/VolumeX.js';
import { Music } from 'pixelarticons/react/Music.js';
import { Pause } from 'pixelarticons/react/Pause.js';
import { Play } from 'pixelarticons/react/Play.js';
import { Zap } from 'pixelarticons/react/Zap.js';
import { Check } from 'pixelarticons/react/Check.js';
import { ChevronLeft } from 'pixelarticons/react/ChevronLeft.js';
import { ChevronRight } from 'pixelarticons/react/ChevronRight.js';
import { audioSynth } from '@/lib/audioSynth';
import { bgmManager } from '@/lib/bgmManager';
import { voiceManager } from '@/lib/voiceManager';
import { resolveBrandWorldTheme } from '@/engine/jammieWorldScene';
import { RunnerCanvas } from './RunnerCanvas';
import { getJammieWaitlistUrl } from '@/lib/urlCodec';

const BULLET_TIME_SEC = 10.0;
const CRUISE_TIME_SEC = 0.95;
const LANE_LABELS = ['LEFT', 'CENTER', 'RIGHT'] as const;

export interface BulletTimeHUDProps {
  brand: BrandDefinition;
  gates: PreparedGate[];
  muted?: boolean;
  musicEnabled?: boolean;
  onToggleMute?: () => void;
  onToggleMusic?: () => void;
  onQuitToHome?: () => void;
  onComplete: (results: GatePlayResult[]) => void;
}

export function BulletTimeHUD({
  brand,
  gates,
  muted = false,
  musicEnabled = true,
  onToggleMute,
  onToggleMusic,
  onQuitToHome,
  onComplete,
}: BulletTimeHUDProps) {
  const brandTheme = resolveBrandWorldTheme(brand.mascotSlug, brand.accentColor, brand.name);
  const [gateIndex, setGateIndex] = useState(0);
  const [phase, setPhase] = useState<'cruise' | 'bullet' | 'resolve'>('cruise');
  const [paused, setPaused] = useState(false);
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
  const cruiseElapsedMsRef = useRef(0);
  const bulletElapsedSecRef = useRef(0);
  const currentGate = gates[gateIndex];

  useEffect(() => {
    const t = setTimeout(() => setLaunchBanner(false), 850);
    return () => clearTimeout(t);
  }, []);

  const switchLane = useCallback(
    (nextLane: LaneIndex) => {
      if (paused || lockedRef.current) return;
      if (activeLaneRef.current === nextLane) return;
      activeLaneRef.current = nextLane;
      setActiveLane(nextLane);
      audioSynth.playSwitchLane(nextLane);
    },
    [paused]
  );

  // Preload verdict callout voices lazily by Gate 3 so reveal has zero delay
  useEffect(() => {
    if (gateIndex >= 2) {
      voiceManager.preloadVerdict();
    }
  }, [gateIndex]);

  // Synchronize footsteps & procedural ZzFXM BGM tempo warp cleanly with gameplay & pause state
  useEffect(() => {
    if (paused) {
      audioSynth.stopFootsteps();
      bgmManager.setMode('paused');
      return;
    }
    if (phase === 'cruise') {
      audioSynth.setRunnerCadence('sprint');
      bgmManager.setMode(streak >= 2 ? 'streak' : 'cruise');
    } else if (phase === 'bullet') {
      audioSynth.setRunnerCadence('bullet');
      bgmManager.setMode('bullet');
    } else {
      audioSynth.stopFootsteps();
      bgmManager.setMode(streak >= 2 ? 'streak' : 'resolve');
    }
    return () => {
      audioSynth.stopFootsteps();
    };
  }, [paused, phase, streak]);

  useEffect(() => {
    return () => {
      bgmManager.stop();
    };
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
        const nextStreak = streak + 1;
        setScore((s) => s + 1);
        setStreak(nextStreak);
        setEmotion('hyped');
        setCrtPulse('pass');
        setSlopProximity((p) => Math.max(0.08, p - 0.28));
        const passMeme = brandTheme.passMemes[gateIndex % brandTheme.passMemes.length];
        setFeedbackBurst({ id: Date.now(), ok: true, label: passMeme });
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
        const hitMeme = brandTheme.hitMemes[gateIndex % brandTheme.hitMemes.length];
        setFeedbackBurst({ id: Date.now(), ok: false, label: hitMeme });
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
        const nextScore = isCorrect ? score + 1 : score;
        const nextGateIdx = gateIndex + 1;
        const baseMood: SpriteEmotion =
          nextScore >= 2 || (nextScore > 0 && nextScore >= nextGateIdx)
            ? 'hyped'
            : nextScore < nextGateIdx
              ? 'panicked'
              : 'sprint';
        lockedRef.current = false;
        cruiseElapsedMsRef.current = 0;
        bulletElapsedSecRef.current = 0;
        setEmotion(baseMood);
        setGateIndex(nextGateIdx);
        setPhase('cruise');
        setGateProgress(-1);
        setTimeLeft(BULLET_TIME_SEC);
        audioSynth.playGateAdvance();
      }, 780);
    },
    [currentGate, gateIndex, gates.length, onComplete, results, score, streak]
  );

  // Reset per-gate elapsed counters on gateIndex change
  useEffect(() => {
    cruiseElapsedMsRef.current = 0;
    bulletElapsedSecRef.current = 0;
  }, [gateIndex]);

  // Cruise -> Bullet-Time -> Auto-Lock Timer (pause-aware)
  useEffect(() => {
    if (paused) return;

    if (phase === 'cruise') {
      const startedAt = performance.now();
      const baseElapsed = cruiseElapsedMsRef.current;
      const remainingMs = Math.max(0, CRUISE_TIME_SEC * 1000 - baseElapsed);

      const timer = setTimeout(() => {
        cruiseElapsedMsRef.current = 0;
        bulletElapsedSecRef.current = 0;
        lockedRef.current = false;
        setTimeLeft(BULLET_TIME_SEC);
        setGateProgress(0);
        setPhase('bullet');
        audioSynth.playBulletTimeEnter();
      }, remainingMs);

      return () => {
        clearTimeout(timer);
        cruiseElapsedMsRef.current = baseElapsed + (performance.now() - startedAt);
      };
    }

    if (phase === 'bullet') {
      lastTickStepRef.current = -1;
      const started = performance.now();
      const baseElapsedSec = bulletElapsedSecRef.current;
      let raf = 0;
      const tick = (now: number) => {
        const elapsed = baseElapsedSec + Math.max(0, (now - started) / 1000);
        bulletElapsedSecRef.current = elapsed;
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
      return () => {
        cancelAnimationFrame(raf);
        bulletElapsedSecRef.current = baseElapsedSec + Math.max(0, (performance.now() - started) / 1000);
      };
    }
  }, [paused, phase, resolveGate]);

  // Keyboard support: ArrowLeft/Right/Up or A/D/W + Enter/Space to lock + P/Esc to pause
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        setPaused((v) => !v);
        return;
      }
      if (paused) return;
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
  }, [paused, phase, resolveGate, switchLane]);

  const handleLaneCardTap = (lane: LaneIndex) => {
    if (paused) return;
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
    <motion.div
      animate={crtPulse === 'hit' ? { x: [-5, 5, -3, 3, 0] } : { x: 0 }}
      transition={{ duration: 0.28 }}
      className={`relative flex-1 min-h-[100dvh] md:min-h-[780px] w-full overflow-hidden flex flex-col justify-between select-none transition-shadow duration-200 ${
        crtPulse === 'pass'
          ? 'ring-4 ring-inset ring-[#10B981]/80'
          : crtPulse === 'hit'
            ? 'ring-4 ring-inset ring-[#E63946]/80'
            : ''
      }`}
      style={{ touchAction: 'pan-y' }}
      onPointerDown={(e) => {
        if (paused) return;
        touchStartX.current = e.clientX;
      }}
      onPointerMove={(e) => {
        if (paused || touchStartX.current === null) return;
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
      {/* Full-Viewport Edge-to-Edge 5-Layer 2.5D Jammie Brand City World */}
      <div className="absolute inset-0 z-0">
        <RunnerCanvas
          mascotSlug={brand.mascotSlug}
          brandName={brand.name}
          accentColor={brand.accentColor}
          gateIndex={gateIndex}
          score={score}
          streak={streak}
          activeLane={activeLane}
          emotion={emotion}
          isBulletTime={phase === 'bullet'}
          paused={paused}
          gateProgress={gateProgress}
          slopProximity={slopProximity}
          feedbackBurst={feedbackBurst}
        />
      </div>

      {/* Floating Top Gameplay HUD + Horizon Question Card (Never Covers Center 3D Track) */}
      <div className="relative z-30 px-2.5 pt-2.5 space-y-2 pointer-events-none">
        {/* Compact Dimensional Top Status Strip */}
        <div className="pointer-events-auto rounded-2xl bg-[#111114]/88 backdrop-blur-md text-[#F6F3EC] px-2.5 py-2 border-[2px] border-white/15 shadow-[0_6px_18px_rgba(0,0,0,0.45)] flex items-center gap-2">
          <span className="flex items-center gap-1.5 font-mono-hud text-[10px] font-bold text-[var(--mint)] shrink-0">
            <span className="w-2 h-2 rounded-full bg-[var(--mint)] animate-pulse" />
            <span className="max-w-[104px] truncate">{brand.name.toUpperCase()}</span>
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

          {/* Soul / Countdown Meter */}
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
            <span className="inline-flex items-center gap-0.5 font-mono-hud text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-[#F59E0B] text-[#111114] shrink-0">
              <Zap className="w-3 h-3" />
              {streak}x
            </span>
          )}

          <span className="font-mono-hud text-[10px] font-extrabold px-2 py-0.5 rounded bg-[var(--jam)] text-white shrink-0">
            {score}/4
          </span>

          {/* Crisp High-Contrast Pixelarticons Audio & Pause Controls */}
          <div className="flex items-center gap-1 shrink-0">
            {onToggleMute && (
              <button
                type="button"
                aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
                onClick={() => onToggleMute()}
                className={`w-7 h-7 rounded-lg border flex items-center justify-center transition ${
                  muted
                    ? 'bg-white/5 border-white/15 text-white/40 hover:text-white/75'
                    : 'bg-white/15 border-white/30 text-white hover:bg-white/25'
                }`}
              >
                {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
            )}
            {onToggleMusic && (
              <button
                type="button"
                aria-label={musicEnabled ? 'Mute background music' : 'Unmute background music'}
                onClick={() => onToggleMusic()}
                className={`w-7 h-7 rounded-lg border flex items-center justify-center transition ${
                  !musicEnabled || muted
                    ? 'bg-white/5 border-white/15 text-white/40 hover:text-white/75'
                    : 'bg-[#F59E0B]/25 border-[#F59E0B]/60 text-[#FDE047] hover:bg-[#F59E0B]/35'
                }`}
              >
                <Music className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              aria-label={paused ? 'Resume game' : 'Pause game'}
              onClick={() => {
                audioSynth.playClick();
                setPaused((v) => !v);
              }}
              className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 text-white border border-white/30 flex items-center justify-center transition"
            >
              {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Unified Upper Command Module: Question + Docked 3-Lane Options Together */}
        <motion.div
          key={`${gateIndex}-${phase === 'resolve' ? 'resolve' : 'play'}`}
          initial={{ opacity: 0.85, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
          className="pointer-events-auto rounded-2xl overflow-hidden border-[2.5px] border-[#111114] shadow-[0_6px_0_#111114] bg-[#F6F3EC] text-[#111114]"
        >
          {/* Question Header — expanded into freed skyline space for instant mobile legibility */}
          <div className="px-3.5 pt-2.5 pb-2.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2 font-mono-hud text-[9.5px] font-bold">
              <span
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-white"
                style={{ backgroundColor: brand.accentColor || 'var(--jam)' }}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                GATE 0{gateIndex + 1}/04 · {currentGate?.dimensionLabel.toUpperCase()}
              </span>
              <span className="text-[#111114]/70">
                {phase === 'cruise'
                  ? 'GET READY...'
                  : phase === 'bullet'
                    ? 'TAP OR SWIPE LANE'
                    : 'RESOLVED'}
              </span>
            </div>
            <p className="text-[15px] sm:text-base font-extrabold leading-snug text-[#111114]">
              {phase === 'cruise'
                ? `Entering ${currentGate?.dimensionLabel} Zone — ready your swipe...`
                : currentGate?.crisis}
            </p>
          </div>

          {/* Fuse Progress Bar bridging Question -> Docked Options */}
          <div className="h-1.5 w-full bg-[#111114]/10 overflow-hidden">
            <div
              className="h-full transition-none"
              style={{
                width: `${phase === 'bullet' ? (timeLeft / BULLET_TIME_SEC) * 100 : 100}%`,
                backgroundColor:
                  phase === 'bullet'
                    ? timeLeft < 2.0
                      ? '#E63946'
                      : brand.accentColor || '#F59E0B'
                    : '#111114',
              }}
            />
          </div>

          {/* 3 Docked Option Panels directly under the Question */}
          <div className="grid grid-cols-3 divide-x-[2px] divide-[#111114]/15 bg-[#EFEAE0]">
            {([0, 1, 2] as LaneIndex[]).map((lane) => {
              const opt = currentGate?.options[lane];
              const isSelected = activeLane === lane;
              const isUrgent = phase === 'bullet' && timeLeft < 2.0 && isSelected;
              return (
                <button
                  key={lane}
                  type="button"
                  onClick={() => handleLaneCardTap(lane)}
                  className={`relative px-2.5 py-2.5 min-h-[76px] flex flex-col justify-start text-left transition-colors duration-150 ${
                    isSelected
                      ? 'bg-white text-[#111114]'
                      : 'bg-[#E7E1D5]/90 text-[#111114]/80 hover:bg-white/65'
                  }`}
                  style={
                    isSelected
                      ? { boxShadow: `inset 0 4px 0 0 ${brand.accentColor || '#D7192F'}` }
                      : undefined
                  }
                >
                  <div className="flex items-center justify-between gap-1 w-full shrink-0">
                    <span
                      className={`font-mono-hud text-[8.5px] font-extrabold px-1.5 py-0.5 rounded ${
                        isSelected ? 'text-white' : 'bg-[#111114]/10 text-[#111114]/75'
                      }`}
                      style={isSelected ? { backgroundColor: brand.accentColor || '#111114' } : undefined}
                    >
                      {LANE_LABELS[lane]}
                    </span>
                    {isSelected && phase === 'bullet' && (
                      <span
                        className={`inline-flex items-center gap-0.5 font-mono-hud text-[8px] font-extrabold px-1 py-0.5 rounded ${
                          isUrgent ? 'bg-[#E63946] text-white' : 'bg-[#FDE047] text-[#111114]'
                        }`}
                      >
                        LOCK
                        <Check className="w-2.5 h-2.5" />
                      </span>
                    )}
                  </div>

                  <div className="flex-1 flex items-center pt-1.5 pb-0.5">
                    <span
                      className={`text-[12px] sm:text-[13px] font-bold leading-snug ${
                        isSelected ? 'text-[#111114]' : 'text-[#111114]/85'
                      }`}
                    >
                      {phase === 'cruise' ? '...' : opt?.label}
                    </span>
                  </div>

                  {/* Active bottom pointer strip pointing straight onto track */}
                  {isSelected && (
                    <span
                      className="absolute bottom-0 inset-x-0 h-[3px]"
                      style={{ backgroundColor: brand.accentColor || '#D7192F' }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </motion.div>
      </div>

      {/* Brief Opening Launch Banner */}
      {launchBanner && gateIndex === 0 && !paused && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          className="pointer-events-none relative z-30 mx-auto my-auto rounded-2xl bg-[#111114]/92 text-[#F6F3EC] border-[2.5px] border-[var(--amber)] px-5 py-2.5 shadow-[0_6px_0_#000] text-center"
        >
          <div className="font-mono-hud text-[10px] font-bold text-[var(--amber)] tracking-widest">
            4 GATES · 25 SECONDS
          </div>
          <div className="font-display font-extrabold text-xl tracking-tight">OUTRUN AI SLOP!</div>
        </motion.div>
      )}

      {/* Snappy Founder Gut-Check Resolve Stamp */}
      {phase === 'resolve' && feedbackBurst && !paused && (
        <motion.div
          key={feedbackBurst.id}
          initial={{ opacity: 0, scale: 0.78, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 420, damping: 24 }}
          className={`pointer-events-none relative z-30 mx-auto my-auto rounded-2xl px-4 py-2 border-[2.5px] shadow-[0_6px_0_#000] text-center ${
            feedbackBurst.ok
              ? 'bg-[#064E3B]/95 text-[#A7F3D0] border-[#10B981]'
              : 'bg-[#7F1D1D]/95 text-[#FECACA] border-[#E63946]'
          }`}
        >
          <div className="font-mono-hud text-[9px] font-bold tracking-widest opacity-85">
            {currentGate?.dimensionLabel.toUpperCase()} CHECK
          </div>
          <div className="font-display font-extrabold text-base sm:text-lg tracking-tight">
            {feedbackBurst.label}
          </div>
        </motion.div>
      )}

      {/* Slim One-Handed Bottom Thumb Action Rail (Leaves Open 2.5D Track Clear) */}
      <div className="relative z-30 px-2.5 pb-2.5 pt-1">
        <div className="rounded-2xl bg-[#111114]/88 backdrop-blur-md border-[2px] border-white/15 p-1.5 shadow-[0_8px_20px_rgba(0,0,0,0.5)] flex items-center gap-2">
          {/* Quick Lane Stepper Controls */}
          <div className="flex items-center rounded-xl bg-white/10 border border-white/15 overflow-hidden shrink-0">
            <button
              type="button"
              aria-label="Move lane left"
              onClick={() => switchLane(Math.max(0, activeLaneRef.current - 1) as LaneIndex)}
              disabled={activeLane === 0 || paused}
              className="w-9 h-9 flex items-center justify-center text-white hover:bg-white/15 disabled:opacity-35 active:scale-95 transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="px-2 font-mono-hud text-[10px] font-extrabold text-[#FDE047] tracking-wider min-w-[54px] text-center">
              {LANE_LABELS[activeLane]}
            </div>
            <button
              type="button"
              aria-label="Move lane right"
              onClick={() => switchLane(Math.min(2, activeLaneRef.current + 1) as LaneIndex)}
              disabled={activeLane === 2 || paused}
              className="w-9 h-9 flex items-center justify-center text-white hover:bg-white/15 disabled:opacity-35 active:scale-95 transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Primary Instant Lock / Execute CTA */}
          <button
            type="button"
            disabled={phase !== 'bullet' || paused}
            onClick={() => resolveGate(activeLaneRef.current)}
            className={`flex-1 h-9 rounded-xl inline-flex items-center justify-center gap-1.5 font-mono-hud text-[11px] font-extrabold tracking-wide uppercase border-[2px] border-[#111114] shadow-[0_3px_0_#000] active:translate-y-[2px] active:shadow-none transition ${
              phase === 'bullet'
                ? 'text-white'
                : 'bg-[#23262F] text-white/55 border-white/10 shadow-none'
            }`}
            style={
              phase === 'bullet'
                ? { backgroundColor: brand.accentColor || '#D7192F' }
                : undefined
            }
          >
            {phase === 'bullet' ? (
              <>
                LOCK {LANE_LABELS[activeLane]}
                <Check className="w-3.5 h-3.5" />
              </>
            ) : phase === 'cruise' ? (
              '‹ SWIPE TRACK ›'
            ) : (
              'LOCKED!'
            )}
          </button>
        </div>
      </div>

      {/* Pause Overlay */}
      {paused && (
        <div className="absolute inset-0 z-40 bg-[#111114]/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-[300px] rounded-2xl bg-[#F6F3EC] text-[#111114] border-[3px] border-[#111114] shadow-[0_8px_0_#111114] p-4 text-center space-y-3">
            <div className="font-mono-hud text-[10px] font-bold uppercase text-[#111114]/65 tracking-widest">
              GAME PAUSED · GATE 0{gateIndex + 1}/04
            </div>
            <div className="font-display font-extrabold text-xl">Catch Your Breath</div>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  audioSynth.playClick();
                  setPaused(false);
                }}
                className="w-full rounded-xl py-2.5 font-mono-hud text-xs font-extrabold uppercase text-white border-[2px] border-[#111114] shadow-[0_3px_0_#111114] active:translate-y-0.5 cursor-pointer"
                style={{ backgroundColor: brand.accentColor || 'var(--jam)' }}
              >
                RESUME RUN ▶
              </button>
              {onQuitToHome && (
                <button
                  type="button"
                  onClick={() => {
                    audioSynth.stopFootsteps();
                    bgmManager.stop();
                    voiceManager.stopAll();
                    onQuitToHome();
                  }}
                  className="w-full rounded-xl py-2.5 font-mono-hud text-xs font-extrabold uppercase bg-white text-[#111114] border-[2px] border-[#111114] shadow-[0_3px_0_#111114] active:translate-y-0.5 hover:bg-[#EFEAE0] cursor-pointer"
                >
                  QUIT TO HOME ⌂
                </button>
              )}
              <a
                href={getJammieWaitlistUrl(0, brand.slug)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => audioSynth.playWaitlistClick()}
                className="w-full rounded-xl py-2 font-mono-hud text-[11px] font-extrabold uppercase bg-[#0D7A56] text-white border-[2px] border-[#111114] shadow-[0_3px_0_#111114] text-center block"
              >
                JOIN JAMMIE WAITLIST ↗
              </a>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}
