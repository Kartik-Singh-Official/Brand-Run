'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Flame, Heart, ShieldAlert, Zap } from 'lucide-react';
import type { BrandDefinition, LaneIndex } from '@/data/iconicBrands';
import { buildWallRunForBrand, computeWallVerdict } from '@/data/wallScenarios';
import { BrandWallsEngine, type EngineSnapshot } from '@/engine/brandWallsEngine';
import { WALL_STYLES, type WallRunSummary } from '@/engine/brandWallsTypes';
import { resolveWorldZone } from '@/engine/brandCityWorld';
import { audioSynth } from '@/lib/audioSynth';
import { voiceManager } from '@/lib/voiceManager';
import { recordPersonalBest } from '@/lib/localBestStorage';
import { BrandWallCanvas, type CanvasImpactBurst } from './BrandWallCanvas';
import { CrtScreen } from './ui/ConsolePrimitives';

const LANE_TAG = ['LANE L', 'LANE C', 'LANE R'] as const;

export function BreakThroughGame({
  brand,
  challengeSeed,
  onComplete,
}: {
  brand: BrandDefinition;
  challengeSeed?: number;
  onComplete: (summary: WallRunSummary) => void;
}) {
  const { scenarios, seed } = useMemo(
    () => buildWallRunForBrand(brand, challengeSeed),
    [brand, challengeSeed]
  );

  const engineRef = useRef<BrandWallsEngine | null>(null);
  if (!engineRef.current) {
    engineRef.current = new BrandWallsEngine(scenarios);
  }
  const engine = engineRef.current;

  const [snap, setSnap] = useState<EngineSnapshot>(() => engine.getSnapshot());
  const [impactBurst, setImpactBurst] = useState<CanvasImpactBurst | null>(null);
  const [hurtFlash, setHurtFlash] = useState(false);

  // Hot 60fps DOM refs so wall approach & fuse bar never cause per-frame React re-renders
  const approachRef = useRef(0);
  const wallStageRef = useRef<HTMLDivElement | null>(null);
  const fuseBarRef = useRef<HTMLDivElement | null>(null);
  const finishedRef = useRef(false);

  const gestureRef = useRef({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    swiped: false,
    axisLock: null as 'h' | 'v' | null,
  });

  // Reset engine cleanly if brand or challengeSeed changes
  useEffect(() => {
    const nextEngine = new BrandWallsEngine(scenarios);
    engineRef.current = nextEngine;
    finishedRef.current = false;
    approachRef.current = 0;
    setSnap(nextEngine.getSnapshot());

    const unsub = nextEngine.subscribe((event, nextSnap) => {
      setSnap(nextSnap);

      if (event.type === 'COUNTDOWN_STEP') {
        audioSynth.playCountdownTick(event.value);
      } else if (event.type === 'LANE_CHANGED') {
        audioSynth.playSwitchLane(event.lane);
      } else if (event.type === 'DECISION_LOCKED') {
        audioSynth.playDashLock();
      } else if (event.type === 'STATE_CHANGED') {
        if (event.next === 'WALL_APPROACHING' || event.next === 'FINAL_CHALLENGE') {
          audioSynth.setRunnerCadence('sprint');
          audioSynth.playWallApproaching(event.next === 'FINAL_CHALLENGE');
          if (nextSnap.wallIndex >= nextSnap.totalWalls - 3) {
            voiceManager.preloadVerdict();
          }
        } else if (event.next === 'RUNNING') {
          audioSynth.setRunnerCadence('sprint');
        } else if (
          event.next === 'WALL_COLLISION' ||
          event.next === 'FEEDBACK' ||
          event.next === 'GAME_OVER' ||
          event.next === 'RESULT'
        ) {
          audioSynth.stopFootsteps();
        }
      } else if (event.type === 'WALL_BROKEN') {
        const rec = event.record;
        setImpactBurst({
          id: Date.now() + rec.wallIndex,
          kind: 'break',
          lane: rec.chosenLane,
          wallType: rec.scenario.wallType,
          label: `+${rec.pointsEarned} PTS`,
          subLabel:
            event.recoveredLife
              ? '+1 ♥ RECOVERED!'
              : event.milestone !== 'NONE'
                ? `${rec.comboAtResolution}x ${event.milestone}!`
                : undefined,
        });
        audioSynth.playWallBreak(
          rec.scenario.wallType,
          rec.comboAtResolution,
          event.recoveredLife
        );

        const isLastWall = rec.wallIndex + 1 >= nextSnap.totalWalls;
        if (isLastWall) {
          voiceManager.play('finished', {
            delayMs: 200,
            dedupeToken: `finish-${seed}-${rec.wallIndex}`,
          });
        } else if (rec.comboAtResolution >= 2) {
          voiceManager.play('wow', {
            delayMs: 170,
            dedupeToken: `ok-${seed}-${rec.wallIndex}`,
          });
        } else {
          voiceManager.play('great', {
            delayMs: 170,
            dedupeToken: `ok-${seed}-${rec.wallIndex}`,
          });
        }
      } else if (event.type === 'WALL_COLLISION') {
        const rec = event.record;
        setHurtFlash(true);
        setTimeout(() => setHurtFlash(false), 380);
        setImpactBurst({
          id: Date.now() + rec.wallIndex,
          kind: 'crash',
          lane: rec.chosenLane,
          wallType: rec.scenario.wallType,
          label: 'WALL HELD! -1 ♥',
        });
        audioSynth.playWallCollision();
        audioSynth.playFounderTip();
        voiceManager.play(rec.wallIndex % 2 === 0 ? 'nope' : 'no-way', {
          delayMs: 180,
          dedupeToken: `err-${seed}-${rec.wallIndex}`,
        });
      } else if (event.type === 'RUN_FINISHED' && !finishedRef.current) {
        finishedRef.current = true;
        audioSynth.stopFootsteps();
        const summary = computeWallVerdict(nextSnap, brand, seed);
        recordPersonalBest(summary);
        audioSynth.playFinish(summary.legacyScore4);
        onComplete(summary);
      }
    });

    nextEngine.start();

    let raf = 0;
    let last = performance.now();
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      nextEngine.step(dt);

      const s = nextEngine.getSnapshot();
      approachRef.current = s.approachProgress;

      if (wallStageRef.current) {
        if (
          s.state === 'WALL_APPROACHING' ||
          s.state === 'FINAL_CHALLENGE'
        ) {
          wallStageRef.current.style.transform = 'translate3d(0, 0px, 0) scale(1)';
          wallStageRef.current.style.opacity = '1';
        } else if (s.state === 'DECISION_LOCKED') {
          const rush = Math.max(0, Math.min(1, s.approachProgress));
          const rushY = reducedMotion ? 0 : rush * 14;
          const rushScale = reducedMotion ? 1 : 1 + rush * 0.035;
          wallStageRef.current.style.transform = `translate3d(0, ${rushY.toFixed(1)}px, 0) scale(${rushScale.toFixed(3)})`;
          wallStageRef.current.style.opacity = '1';
        } else if (s.state === 'WALL_BREAKING') {
          wallStageRef.current.style.transform = 'translate3d(0, 18px, 0) scale(1.04)';
          wallStageRef.current.style.opacity = '0.96';
        } else if (s.state === 'WALL_COLLISION' || s.state === 'FEEDBACK') {
          wallStageRef.current.style.transform = 'translate3d(0, 8px, 0) scale(1)';
          wallStageRef.current.style.opacity = '1';
        } else {
          wallStageRef.current.style.transform = 'translate3d(0, -18px, 0) scale(0.96)';
          wallStageRef.current.style.opacity = '0';
        }
      }

      if (fuseBarRef.current) {
        const remainingFrac = Math.max(0, 1 - s.approachProgress);
        fuseBarRef.current.style.transform = `scaleX(${remainingFrac.toFixed(3)})`;
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      unsub();
      audioSynth.stopFootsteps();
    };
  }, [brand, onComplete, scenarios, seed]);

  // Keyboard navigation + fast lock
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const eng = engineRef.current;
      if (!eng) return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        eng.shiftLane(-1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        eng.shiftLane(1);
      } else if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowUp' || e.key === 'w') {
        e.preventDefault();
        const cur = eng.getSnapshot().state;
        if (cur === 'FEEDBACK') {
          eng.skipFeedback();
        } else {
          eng.lockDecisionAndDash();
        }
      }
    };

    const onBlur = () => {
      gestureRef.current.active = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  const handlePanelTap = (lane: LaneIndex, e: React.MouseEvent) => {
    e.stopPropagation();
    const eng = engineRef.current;
    if (!eng) return;
    if (snap.state === 'FEEDBACK') {
      eng.skipFeedback();
      return;
    }
    if (snap.decisionLocked) return;
    if (snap.selectedLane === lane) {
      eng.lockDecisionAndDash();
    } else {
      eng.setLane(lane);
    }
  };

  const currentWall = snap.currentWall;
  const wallStyle = currentWall ? WALL_STYLES[currentWall.wallType] : WALL_STYLES.standard;
  const currentZone = resolveWorldZone(
    snap.wallIndex,
    currentWall?.dimension ?? 'buyer',
    currentWall?.wallType ?? 'standard'
  );
  const wallVisible =
    snap.state === 'WALL_APPROACHING' ||
    snap.state === 'FINAL_CHALLENGE' ||
    snap.state === 'DECISION_LOCKED' ||
    snap.state === 'WALL_BREAKING' ||
    snap.state === 'WALL_COLLISION' ||
    snap.state === 'FEEDBACK';

  return (
    <div
      className="px-2.5 py-2 flex-1 flex flex-col justify-between gap-2 select-none"
      style={{ touchAction: 'pan-y' }}
      onPointerDown={(e) => {
        gestureRef.current = {
          active: true,
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          swiped: false,
          axisLock: null,
        };
      }}
      onPointerMove={(e) => {
        const g = gestureRef.current;
        if (!g.active || g.pointerId !== e.pointerId || g.swiped) return;
        const dx = e.clientX - g.startX;
        const dy = e.clientY - g.startY;
        const absX = Math.abs(dx);
        const absY = Math.abs(dy);

        if (!g.axisLock) {
          if (absY > 16 && absY > absX + 6) {
            g.axisLock = 'v';
            return;
          }
          if (absX >= 14 && absX > absY) {
            g.axisLock = 'h';
          }
        }

        if (g.axisLock === 'h' && absX >= 22) {
          g.swiped = true;
          engineRef.current?.shiftLane(dx < 0 ? -1 : 1);
        }
      }}
      onPointerUp={(e) => {
        const g = gestureRef.current;
        if (g.active && !g.swiped && g.axisLock !== 'v') {
          const dx = e.clientX - g.startX;
          if (Math.abs(dx) >= 24) {
            engineRef.current?.shiftLane(dx < 0 ? -1 : 1);
          }
        }
        gestureRef.current.active = false;
      }}
      onPointerCancel={() => {
        gestureRef.current.active = false;
      }}
    >
      {/* Top Arcade HUD Strip: Brand + Lives + Combo Milestone + Score */}
      <div className="rounded-xl bg-[#111114] text-[#F6F3EC] px-2.5 py-1.5 border-[2px] border-[var(--console-ink)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="w-2 h-2 rounded-full bg-[var(--mint)] animate-pulse shrink-0" />
          <span className="font-mono-hud text-[10px] font-bold truncate max-w-[82px]">
            {brand.name.toUpperCase()}
          </span>
          <span className="font-mono-hud text-[10px] text-[#9CA3AF] font-bold shrink-0">
            W{Math.min(snap.totalWalls, snap.wallIndex + 1)}/{snap.totalWalls}
          </span>
        </div>

        {/* 3 Life Hearts */}
        <div className="flex items-center gap-1 shrink-0" aria-label={`${snap.lives} lives left`}>
          {Array.from({ length: snap.maxLives }).map((_, i) => {
            const alive = i < snap.lives;
            return (
              <Heart
                key={i}
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  alive
                    ? 'text-[#E63946] fill-[#E63946] scale-100'
                    : 'text-[#374151] fill-[#1F2937] scale-75'
                }`}
              />
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {snap.combo >= 2 && (
            <motion.span
              key={snap.combo}
              initial={{ scale: 1.25 }}
              animate={{ scale: 1 }}
              className="inline-flex items-center gap-0.5 rounded-full bg-[#F59E0B] text-[#111114] px-1.5 py-0.5 font-mono-hud text-[9px] font-extrabold"
            >
              <Flame className="w-2.5 h-2.5 fill-current" />
              {snap.combo}x
            </motion.span>
          )}
          <span className="font-mono-hud text-[11px] font-extrabold px-2 py-0.5 rounded bg-[var(--jam)] text-white">
            {snap.score.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Main Full-Viewport 3D Perspective Wall-Breaking World */}
      <CrtScreen
        className={`flex-1 flex flex-col min-h-[465px] sm:min-h-[520px] transition-shadow duration-150 ${
          hurtFlash ? 'ring-4 ring-[#E63946]' : ''
        }`}
        innerClassName="relative flex-1 flex flex-col min-h-[465px] sm:min-h-[520px]"
      >
        <div className="flex-1 relative min-h-[465px] sm:min-h-[520px]">
          <BrandWallCanvas
            mascotSlug={brand.mascotSlug}
            accentColor={brand.accentColor}
            gameState={snap.state}
            activeLane={snap.selectedLane}
            wallType={currentWall?.wallType ?? 'standard'}
            dimension={currentWall?.dimension ?? 'buyer'}
            wallIndex={snap.wallIndex}
            combo={snap.combo}
            approachProgressRef={approachRef}
            impactBurst={impactBurst}
          />
        </div>

        {/* Sleek Zone Badge Pill at Bottom-Left of Runway (never overlaps Question or Wall Panels) */}
        <motion.div
          key={currentZone.id}
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.22 }}
          className="pointer-events-none absolute bottom-2 left-2 z-20 rounded-full bg-[#111114]/88 border px-2.5 py-0.5 font-mono-hud text-[9px] font-bold flex items-center gap-1.5 backdrop-blur-xs"
          style={{ borderColor: currentZone.curbAccent, color: '#F6F3EC' }}
        >
          <span
            className="w-1.5 h-1.5 rounded-full"
            style={{ backgroundColor: currentZone.curbAccent }}
          />
          <span>{currentZone.code}: {currentZone.name}</span>
        </motion.div>

        {/* Countdown Overlay (3 · 2 · 1) */}
        {snap.state === 'COUNTDOWN' && (
          <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
            <motion.div
              key={snap.countdownValue}
              initial={{ scale: 1.45, opacity: 0.4 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.25 }}
              className="rounded-2xl bg-[#111114]/92 text-[#F6F3EC] border-[3px] border-[var(--amber)] px-6 py-3 shadow-[0_8px_0_#000] text-center"
            >
              <div className="font-mono-hud text-[10px] font-bold text-[var(--amber)] tracking-widest">
                BREAK THROUGH THE WALLS
              </div>
              <div className="font-display font-extrabold text-4xl">
                {snap.countdownValue > 0 ? snap.countdownValue : 'RUN!'}
              </div>
            </motion.div>
          </div>
        )}

        {/* UNIFIED PHYSICAL APPROACHING WALL (Snaps down in 160ms at crisp 100% scale) */}
        {currentWall && (
          <div
            className="absolute top-3 left-2 right-2 z-30 origin-center will-change-transform"
            ref={wallStageRef}
            style={{
              opacity: wallVisible ? 1 : 0,
              pointerEvents: wallVisible ? 'auto' : 'none',
              transform: 'translate3d(0, 0px, 0) scale(1)',
            }}
          >
            <motion.div
              key={`${snap.wallIndex}-${currentWall.id}`}
              initial={{ opacity: 0, y: -22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
              className="rounded-2xl overflow-hidden border-[3px] shadow-[0_14px_28px_rgba(0,0,0,0.72)]"
              style={{
                borderColor: wallStyle.borderHex,
                backgroundColor: '#0D0F14',
              }}
            >
              {/* TOP CROWN OF THE WALL: Category + Main Question */}
              <div className="bg-[#F6F3EC] text-[#111114] px-3 py-2 border-b-[2.5px] border-[#111114] space-y-1">
                <div className="flex items-center justify-between gap-2 font-mono-hud text-[9px] font-extrabold">
                  <span
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[#111114] border border-[#111114]"
                    style={{ backgroundColor: wallStyle.accentHex }}
                  >
                    <Zap className="w-2.5 h-2.5" />
                    {wallStyle.badgeLabel}
                  </span>
                  <span className="text-[#474C55] truncate">{currentWall.category}</span>
                </div>

                <p className="text-[13px] sm:text-sm font-extrabold leading-snug tracking-tight">
                  {currentWall.question}
                </p>

                {/* Hardware Fuse Timer Bar Welded Into Wall Crown */}
                <div className="h-1.5 w-full rounded-full bg-[#111114]/15 overflow-hidden">
                  <div
                    ref={fuseBarRef}
                    className="h-full origin-left"
                    style={{
                      backgroundColor: wallStyle.borderHex,
                      transform: 'scaleX(1)',
                    }}
                  />
                </div>
              </div>

              {/* THREE PHYSICAL WALL PANELS (Integrated directly into wall body!) */}
              <div className="grid grid-cols-3 gap-1 p-1.5 bg-[#090B10]">
                {([0, 1, 2] as LaneIndex[]).map((lane) => {
                  const choice = currentWall.choices[lane];
                  const isSelected = snap.selectedLane === lane;
                  const isBrokenTarget = snap.state === 'WALL_BREAKING' && isSelected;
                  const isCrashedTarget = snap.state === 'WALL_COLLISION' && isSelected;

                  return (
                    <button
                      key={choice.id}
                      type="button"
                      onClick={(e) => handlePanelTap(lane, e)}
                      className={`relative rounded-xl p-2 min-h-[92px] flex flex-col justify-between text-left border-[2px] transition-[transform,opacity,background-color,border-color] duration-150 ${
                        isBrokenTarget
                          ? 'opacity-0 scale-125'
                          : snap.state === 'WALL_BREAKING'
                            ? 'opacity-45'
                            : isCrashedTarget
                              ? 'bg-[#7F1D1D] text-white border-[#FCA5A5] ring-2 ring-[#E63946]'
                              : isSelected
                                ? 'text-white scale-[1.02] ring-2'
                                : 'text-[#E2E8F0] opacity-90'
                      }`}
                      style={
                        !isBrokenTarget && !isCrashedTarget
                          ? {
                              backgroundColor: isSelected ? '#192231' : wallStyle.panelBgHex,
                              borderColor: isSelected ? wallStyle.accentHex : 'rgba(255,255,255,0.14)',
                              boxShadow: isSelected ? `0 0 14px ${wallStyle.accentHex}55` : 'none',
                            }
                          : undefined
                      }
                    >
                      <div className="flex items-center justify-between gap-1 w-full">
                        <span
                          className={`font-mono-hud text-[8px] font-extrabold px-1.5 py-0.5 rounded ${
                            isSelected
                              ? 'bg-white text-[#111114]'
                              : 'bg-black/45 text-[#CBD5E1]'
                          }`}
                        >
                          {LANE_TAG[lane]}
                        </span>
                        <span className="text-xs leading-none" aria-hidden="true">
                          {choice.icon}
                        </span>
                      </div>

                      <span className="text-[11px] sm:text-xs font-bold leading-tight my-1">
                        {choice.label}
                      </span>

                      <div
                        className="font-mono-hud text-[8px] font-bold tracking-wide text-center rounded py-0.5"
                        style={{
                          backgroundColor: isSelected ? wallStyle.accentHex : 'rgba(255,255,255,0.08)',
                          color: isSelected ? '#111114' : '#94A3B8',
                        }}
                      >
                        {isSelected
                          ? snap.decisionLocked
                            ? 'LOCKED ✓'
                            : 'TAP TO BREAK'
                          : 'SELECT'}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Strategic Collision Debrief Overlay when Incorrect Choice Crashes */}
              {(snap.state === 'WALL_COLLISION' || snap.state === 'FEEDBACK') &&
                snap.lastRecord &&
                !snap.lastRecord.isCorrect && (
                  <button
                    type="button"
                    onClick={() => engineRef.current?.skipFeedback()}
                    className="w-full bg-[#111114] text-[#F6F3EC] border-t-[2px] border-[#E63946] px-3 py-2 text-left space-y-0.5"
                  >
                    <div className="flex items-center justify-between font-mono-hud text-[9px] font-bold text-[#F87171]">
                      <span className="inline-flex items-center gap-1">
                        <ShieldAlert className="w-3 h-3" />
                        WALL HELD · -1 LIFE · COMBO RESET
                      </span>
                      <span className="text-[#CBD5E1]">TAP TO CONTINUE →</span>
                    </div>
                    <p className="font-editorial italic text-xs leading-snug text-[#F6F3EC]">
                      {snap.lastRecord.scenario.explanation}
                    </p>
                  </button>
                )}
            </motion.div>
          </div>
        )}
      </CrtScreen>

      {/* Bottom Compact One-Hand Gesture + Dash Through Rail */}
      <div className="flex items-center gap-2">
        <div className="flex-1 rounded-xl bg-[#111114] text-[#9CA3AF] border-[2px] border-[var(--console-ink)] px-3 py-2 font-mono-hud text-[10px] font-bold text-center truncate">
          ◀ SWIPE · TAP WALL PANEL ▶
        </div>
        <button
          type="button"
          disabled={snap.decisionLocked || (snap.state !== 'WALL_APPROACHING' && snap.state !== 'FINAL_CHALLENGE')}
          onClick={() => engineRef.current?.lockDecisionAndDash()}
          className="console-bevel shrink-0 rounded-xl bg-[var(--jam)] text-white px-4 py-2 font-mono-hud text-[11px] font-extrabold disabled:opacity-45"
        >
          DASH THROUGH!
        </button>
      </div>
    </div>
  );
}
