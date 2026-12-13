'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Clapperboard,
  Home,
  Music,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { BrandDefinition } from '@/data/iconicBrands';
import type { MazeDirection, MazeGameConfig, RivalConfig } from '@/data/games/mazeConfig';
import { pickBrandLexiconEntry } from '@/data/games/viralLexicon';
import type { WallRunSummary } from '@/engine/brandWallsTypes';
import {
  buildMazeVerdictSummary,
  MazeChaseController,
  type MazeChaseState,
} from '@/lib/games/mazeChaseEngine';
import { audioSynth } from '@/lib/audioSynth';
import { getJammieWaitlistUrl } from '@/lib/urlCodec';
import { bgmManager } from '@/lib/bgmManager';
import { voiceManager } from '@/lib/voiceManager';
import { MazeRenderer2D } from './MazeRenderer2D';

export interface MazeChaseGameProps {
  brand: BrandDefinition;
  config: MazeGameConfig;
  muted: boolean;
  musicEnabled: boolean;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onQuitToHome: () => void;
  onComplete: (summary: WallRunSummary) => void;
  onIdeologyTelemetry?: (ideologyId: string, collectedCount: number) => void;
  onCaughtTelemetry?: (rivalId: string, collectedCount: number) => void;
}

interface HudSnapshot {
  status: MazeChaseState['status'];
  collectedIds: string[];
  score: number;
  elapsedSec: number;
  surgeTimerSec: number;
  readyTimerSec: number;
  rivals: Array<{
    def: RivalConfig;
    distanceTiles: number;
    frightened: boolean;
  }>;
  lastBanner: { id: number; text: string; tone: 'good' | 'warn' | 'bad' } | null;
  capturedBy: RivalConfig | null;
}

export function MazeChaseGame({
  brand,
  config,
  muted,
  musicEnabled,
  onToggleMute,
  onToggleMusic,
  onQuitToHome,
  onComplete,
  onIdeologyTelemetry,
  onCaughtTelemetry,
}: MazeChaseGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<MazeChaseController | null>(null);
  const rendererRef = useRef<MazeRenderer2D | null>(null);
  const swipeOriginRef = useRef<{ x: number; y: number } | null>(null);
  const completionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finishedOnceRef = useRef(false);
  const bannerNonceRef = useRef(0);

  if (!controllerRef.current) {
    controllerRef.current = new MazeChaseController(config);
  }
  if (!rendererRef.current) {
    rendererRef.current = new MazeRenderer2D();
  }

  const [paused, setPaused] = useState(false);
  const [hud, setHud] = useState<HudSnapshot>(() => ({
    status: 'ready',
    collectedIds: [],
    score: 0,
    elapsedSec: 0,
    surgeTimerSec: 0,
    readyTimerSec: 1.15,
    rivals: config.rivals.map((def) => ({
      def,
      distanceTiles: 9,
      frightened: false,
    })),
    lastBanner: null,
    capturedBy: null,
  }));

  const pushBanner = useCallback((text: string, tone: 'good' | 'warn' | 'bad') => {
    const id = ++bannerNonceRef.current;
    setHud((prev) => ({ ...prev, lastBanner: { id, text, tone } }));
    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = setTimeout(() => {
      setHud((prev) => (prev.lastBanner?.id === id ? { ...prev, lastBanner: null } : prev));
    }, 1800);
  }, []);

  const finalizeRun = useCallback(() => {
    if (finishedOnceRef.current || !controllerRef.current) return;
    finishedOnceRef.current = true;
    const summary = buildMazeVerdictSummary(brand, config, controllerRef.current.state);
    bgmManager.stop();
    onComplete(summary);
  }, [brand, config, onComplete]);

  // Wire engine callbacks -> PlinkFX, Coqui voice, telemetry, and completion handoff
  useEffect(() => {
    const ctrl = controllerRef.current;
    if (!ctrl) return;

    ctrl.setCallbacks({
      onPelletEat: () => {
        audioSynth.playCoinPickup(false);
      },
      onSurgeActivate: () => {
        audioSynth.playBulletTimeEnter();
        audioSynth.playCoinPickup(true);
        voiceManager.play('get-ready', { delayMs: 80, priority: 2, cooldownMs: 1800 });
        pushBanner(`${config.powerUpName} ACTIVE — RIVALS STUNNED!`, 'good');
      },
      onRivalTagged: (rival) => {
        audioSynth.playWallBreak('neon', 2);
        pushBanner(`${rival.shortTag} KNOCKED BACK TO HQ +200`, 'good');
      },
      onIdeologyCollect: (ideology, totalCollected) => {
        audioSynth.playCorrect(totalCollected);
        onIdeologyTelemetry?.(ideology.id, totalCollected);
        if (totalCollected < 4) {
          const lineKey = totalCollected === 1 ? 'you-got-it' : totalCollected === 2 ? 'great' : 'wow';
          voiceManager.play(lineKey, { delayMs: 110, priority: 3, cooldownMs: 700 });
          pushBanner(`+${totalCollected}/4 ${ideology.title}`, 'good');
        }
      },
      onCloseCallWarning: (rival) => {
        audioSynth.playWallApproaching(true);
        audioSynth.vibrate(14);
        pushBanner(rival.proximityVoiceHint.toUpperCase(), 'warn');
      },
      onVictory: () => {
        audioSynth.playFinish(4);
        voiceManager.play('new-high-score', { delayMs: 140, priority: 4 });
        pushBanner(config.victoryHeadline, 'good');
        if (completionTimerRef.current) clearTimeout(completionTimerRef.current);
        completionTimerRef.current = setTimeout(finalizeRun, 1750);
      },
      onCaught: (rival, stateSnapshot) => {
        audioSynth.playWrong();
        audioSynth.playFinish(stateSnapshot.collectedIds.length);
        voiceManager.play('nope', { delayMs: 140, priority: 3 });
        onCaughtTelemetry?.(rival.id, stateSnapshot.collectedIds.length);
        pushBanner(`CAUGHT BY ${rival.name}`, 'bad');
        if (completionTimerRef.current) clearTimeout(completionTimerRef.current);
        completionTimerRef.current = setTimeout(finalizeRun, 1950);
      },
    });
  }, [config, finalizeRun, onCaughtTelemetry, onIdeologyTelemetry, pushBanner]);

  // Keep engine started cleanly when switching brands or remounting
  useEffect(() => {
    const ctrl = controllerRef.current;
    if (!ctrl) return;
    finishedOnceRef.current = false;
    ctrl.startFreshRun(false);
    voiceManager.play('get-ready', { delayMs: 120, priority: 2, cooldownMs: 800 });

    return () => {
      if (completionTimerRef.current) clearTimeout(completionTimerRef.current);
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
      rendererRef.current?.dispose();
    };
  }, [config.brandSlug]);

  // Fixed-rate Canvas 2D render + HUD snapshot sync loop
  useEffect(() => {
    const ctrl = controllerRef.current;
    const renderer = rendererRef.current;
    const canvas = canvasRef.current;
    if (!ctrl || !renderer || !canvas) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const logicalW = ctrl.state.cols * ctrl.state.tileSize;
    const logicalH = ctrl.state.rows * ctrl.state.tileSize;
    canvas.width = Math.round(logicalW * dpr);
    canvas.height = Math.round(logicalH * dpr);

    let rafId = 0;
    let lastMs = performance.now();
    let hudAccum = 0;

    const frame = (nowMs: number) => {
      const dt = Math.min((nowMs - lastMs) / 1000, 0.08);
      lastMs = nowMs;

      if (!document.hidden) {
        ctrl.tick(dt);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.save();
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          renderer.render(ctx, config, ctrl.state, nowMs / 1000, dpr);
          ctx.restore();
        }
      }

      hudAccum += dt;
      if (hudAccum >= 0.08 || ctrl.state.status === 'victory' || ctrl.state.status === 'caught') {
        hudAccum = 0;
        const s = ctrl.state;
        setHud((prev) => ({
          status: s.status,
          collectedIds: [...s.collectedIds],
          score: s.score,
          elapsedSec: s.elapsedSec,
          surgeTimerSec: s.surgeTimerSec,
          readyTimerSec: s.readyTimerSec,
          rivals: s.rivals.map((r) => ({
            def: r.def,
            distanceTiles: r.distanceTiles,
            frightened: r.frightened,
          })),
          lastBanner: prev.lastBanner,
          capturedBy: s.capturedBy,
        }));
      }

      rafId = requestAnimationFrame(frame);
    };

    const onVisibility = () => {
      if (document.hidden && ctrl.state.status === 'playing') {
        ctrl.setPaused(true);
        setPaused(true);
        bgmManager.setMode('paused');
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [config]);

  const steerInput = useCallback((dir: MazeDirection) => {
    audioSynth.unlock();
    const ctrl = controllerRef.current;
    if (!ctrl || dir === 'NONE') return;
    if (ctrl.state.player.nextDir !== dir) {
      audioSynth.playPickOption(0);
    }
    ctrl.steer(dir);
  }, []);

  const handleTogglePause = useCallback(() => {
    const ctrl = controllerRef.current;
    if (!ctrl || ctrl.state.status === 'victory' || ctrl.state.status === 'caught') return;
    const nextPaused = !paused;
    audioSynth.playMenu(nextPaused);
    ctrl.setPaused(nextPaused);
    setPaused(nextPaused);
    bgmManager.setMode(nextPaused ? 'paused' : 'cruise');
  }, [paused]);

  const handleRestart = useCallback(() => {
    if (completionTimerRef.current) clearTimeout(completionTimerRef.current);
    finishedOnceRef.current = false;
    setPaused(false);
    audioSynth.playRunStart();
    voiceManager.resetDedupeSession();
    voiceManager.play('lets-go', { delayMs: 120, priority: 3 });
    controllerRef.current?.startFreshRun(false);
    bgmManager.setMode('cruise');
  }, []);

  // Desktop Arrow & WASD keyboard support + Space/Escape pause
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        handleTogglePause();
        return;
      }
      if (paused) return;
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          e.preventDefault();
          steerInput('UP');
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          e.preventDefault();
          steerInput('DOWN');
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          e.preventDefault();
          steerInput('LEFT');
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          e.preventDefault();
          steerInput('RIGHT');
          break;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTogglePause, paused, steerInput]);

  // Continuous live-anchor touch swipe on the maze viewport
  const onMazeTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const touch = e.changedTouches[0];
    if (!touch) return;
    swipeOriginRef.current = { x: touch.clientX, y: touch.clientY };
    audioSynth.unlock();
  };

  const onMazeTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const origin = swipeOriginRef.current;
    const touch = e.changedTouches[0];
    if (!origin || !touch) return;

    const dx = touch.clientX - origin.x;
    const dy = touch.clientY - origin.y;
    const threshold = 18;
    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;

    if (Math.abs(dx) > Math.abs(dy)) {
      steerInput(dx > 0 ? 'RIGHT' : 'LEFT');
    } else {
      steerInput(dy > 0 ? 'DOWN' : 'UP');
    }
    // Reset anchor so continuous L-turns feel instant without lifting finger
    swipeOriginRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const onMazeTouchEnd = () => {
    swipeOriginRef.current = null;
  };

  const isNothing = config.brandSlug === 'nothing';
  const surgePct =
    hud.surgeTimerSec > 0
      ? Math.max(0, Math.min(100, Math.round((hud.surgeTimerSec / config.surgeDurationSec) * 100)))
      : 0;

  const endLexicon = useMemo(() => {
    if (hud.status !== 'victory' && hud.status !== 'caught') return null;
    return pickBrandLexiconEntry(config.brandSlug, hud.collectedIds.length, 0);
  }, [config.brandSlug, hud.collectedIds.length, hud.status]);

  return (
    <div
      className="relative flex flex-col justify-between h-[100dvh] w-full overflow-hidden select-none"
      style={{ backgroundColor: config.theme.bgHex, color: isNothing ? '#F4F4F5' : '#F1DDE4' }}
    >
      {/* 1. STITCH COMPACT ARCADE HUD BAR */}
      <header
        className={`w-full shrink-0 px-3 pt-2.5 pb-2 border-b backdrop-blur-md space-y-1.5 z-20 ${config.theme.hudSurfaceClass}`}
      >
        {/* Row 1: Title Emblem, Timer, Audio & Pause Controls */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {isNothing ? (
              <span className="w-2.5 h-2.5 rounded-full bg-[#E63946] shadow-[0_0_8px_#E63946] shrink-0 animate-pulse" />
            ) : (
              <Clapperboard className="w-4 h-4 text-[#E50914] shrink-0" />
            )}
            <span
              className="font-mono-hud text-[11px] sm:text-[12.5px] font-extrabold tracking-[0.08em] uppercase leading-tight"
              style={{ color: isNothing ? '#FFFFFF' : '#E50914' }}
            >
              {config.gameTitle}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="font-mono-hud text-[11px] font-bold px-2 py-0.5 rounded-full bg-white/10 tabular-nums">
              {hud.elapsedSec.toFixed(1)}s
            </span>
            <button
              type="button"
              aria-label={musicEnabled ? 'Mute background music' : 'Unmute background music'}
              onClick={onToggleMusic}
              className="w-7 h-7 rounded-full border border-white/20 bg-white/5 flex items-center justify-center active:scale-95"
            >
              <Music
                className="w-3.5 h-3.5"
                style={{ opacity: musicEnabled && !muted ? 1 : 0.35 }}
              />
            </button>
            <button
              type="button"
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              onClick={onToggleMute}
              className="w-7 h-7 rounded-full border border-white/20 bg-white/5 flex items-center justify-center active:scale-95"
            >
              {muted ? <VolumeX className="w-3.5 h-3.5 text-[#E63946]" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              aria-label="Pause game"
              onClick={handleTogglePause}
              className="w-7 h-7 rounded-full border border-white/20 bg-white/10 flex items-center justify-center active:scale-95"
            >
              <Pause className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Row 2: 0/4 Collectibles Count + Live Rival Proximity Radar Pills */}
        <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
          <div className="flex items-center gap-1.5">
            <span className="font-mono-hud text-[10px] font-extrabold tracking-wider tabular-nums">
              {hud.collectedIds.length}/4 {config.collectibleNoun}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {hud.rivals.map((r) => {
              const danger = !r.frightened && r.distanceTiles <= 4;
              return (
                <div
                  key={r.def.id}
                  className="px-2 py-0.5 rounded-full border flex items-center gap-1 font-mono-hud text-[9px] font-bold tracking-wide tabular-nums transition-colors"
                  style={{
                    borderColor: danger
                      ? '#EF4444'
                      : r.frightened
                        ? '#64748B'
                        : r.def.colorHex,
                    backgroundColor: danger
                      ? 'rgba(239,68,68,0.22)'
                      : 'rgba(255,255,255,0.06)',
                    color: r.frightened ? '#94A3B8' : r.def.accentHex,
                  }}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${danger ? 'animate-ping' : ''}`}
                    style={{ backgroundColor: r.frightened ? '#64748B' : r.def.colorHex }}
                  />
                  <span>
                    {r.def.shortTag} {r.frightened ? 'STUN' : `${r.distanceTiles}T`}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Row 3: 4 Named Ideology Collectible Slots */}
        <div className="grid grid-cols-4 gap-1">
          {config.ideologies.map((idDef) => {
            const collected = hud.collectedIds.includes(idDef.id);
            return (
              <div
                key={idDef.id}
                className="px-1 py-1 rounded-lg border text-center font-mono-hud text-[7.5px] sm:text-[8px] font-bold uppercase tracking-tight leading-[1.1] transition-all"
                style={{
                  borderColor: collected ? idDef.ringHex : 'rgba(255,255,255,0.16)',
                  backgroundColor: collected
                    ? isNothing
                      ? 'rgba(230,57,70,0.24)'
                      : 'rgba(229,9,20,0.28)'
                    : 'rgba(255,255,255,0.03)',
                  color: collected ? '#FFFFFF' : 'rgba(255,255,255,0.45)',
                  boxShadow: collected ? `0 0 8px ${idDef.ringHex}55` : 'none',
                }}
              >
                {collected ? '✓ ' : ''}
                {idDef.shortLabel}
              </div>
            );
          })}
        </div>

        {/* Row 4: Power-Up Surge Bar or Live Status Toast */}
        <div className="flex items-center gap-2 pt-0.5">
          <span
            className="font-mono-hud text-[9px] font-extrabold tracking-wider shrink-0"
            style={{ color: hud.surgeTimerSec > 0 ? config.theme.surgeColorHex : config.theme.hudAccentHex }}
          >
            {hud.surgeTimerSec > 0 ? config.powerUpName : `${config.playerTitle} RUN`}
          </span>
          <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-100"
              style={{
                width:
                  hud.surgeTimerSec > 0
                    ? `${surgePct}%`
                    : `${Math.max(12, hud.collectedIds.length * 25)}%`,
                background:
                  hud.surgeTimerSec > 0
                    ? `linear-gradient(90deg, ${config.theme.surgeColorHex}, #FFFFFF)`
                    : `linear-gradient(90deg, ${config.theme.hudAccentHex}, ${
                        isNothing ? '#FFFFFF' : '#FACC15'
                      })`,
              }}
            />
          </div>
          <span className="font-mono-hud text-[9px] font-bold text-white/75 tabular-nums shrink-0">
            {hud.score} PTS
          </span>
        </div>
      </header>

      {/* 2. DOMINANT CENTER 2D MAZE CANVAS VIEWPORT */}
      <main
        className="relative flex-1 min-h-0 w-full flex items-center justify-center p-2 touch-none"
        onTouchStart={onMazeTouchStart}
        onTouchMove={onMazeTouchMove}
        onTouchEnd={onMazeTouchEnd}
        onTouchCancel={onMazeTouchEnd}
      >
        <div
          className="relative h-full max-h-full aspect-[19/21] max-w-full rounded-xl overflow-hidden border-2 flex items-center justify-center shadow-2xl"
          style={{
            borderColor: isNothing ? 'rgba(255,255,255,0.65)' : 'rgba(229,9,20,0.75)',
            boxShadow: isNothing
              ? '0 0 22px rgba(255,255,255,0.14)'
              : '0 0 26px rgba(229,9,20,0.3)',
          }}
        >
          <canvas ref={canvasRef} className="w-full h-full block" />

          {/* Floating Non-Blocking Status Banner (Never covers maze center) */}
          <AnimatePresence>
            {hud.lastBanner && (
              <motion.div
                key={hud.lastBanner.id}
                initial={{ opacity: 0, y: -8, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6 }}
                className={`pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full font-mono-hud text-[10px] font-extrabold uppercase tracking-wider whitespace-nowrap border shadow-lg ${
                  hud.lastBanner.tone === 'good'
                    ? 'bg-[#065F46]/95 border-[#34D399] text-white'
                    : hud.lastBanner.tone === 'warn'
                      ? 'bg-[#78350F]/95 border-[#FACC15] text-[#FEF3C7]'
                      : 'bg-[#7F1D1D]/95 border-[#EF4444] text-white'
                }`}
              >
                {hud.lastBanner.text}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Brief Ready Countdown Pill before first chase movement */}
          {hud.status === 'ready' && (
            <div className="pointer-events-none absolute inset-x-0 top-[44%] flex justify-center">
              <div className="px-4 py-1.5 rounded-full bg-black/85 border border-white/40 font-mono-hud text-xs font-extrabold tracking-widest text-[#FACC15] animate-pulse">
                GET READY · GRAB 4 {config.collectibleNoun}
              </div>
            </div>
          )}

          {/* Expressive Victory / Caught Finale Overlay inside Viewport */}
          {(hud.status === 'victory' || hud.status === 'caught') && (
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center p-5 text-center space-y-3 z-30"
            >
              <div
                className="px-3 py-1 rounded-full font-mono-hud text-[10px] font-extrabold tracking-widest uppercase border"
                style={{
                  borderColor: hud.status === 'victory' ? '#10B981' : '#EF4444',
                  backgroundColor:
                    hud.status === 'victory' ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.22)',
                  color: hud.status === 'victory' ? '#6EE7B7' : '#FCA5A5',
                }}
              >
                {hud.status === 'victory'
                  ? `4/4 ${config.collectibleNoun} SECURED`
                  : `${hud.collectedIds.length}/4 · CAUGHT BY ${hud.capturedBy?.name || 'RIVAL'}`}
              </div>

              <h2 className="font-display font-extrabold text-xl sm:text-2xl leading-tight text-white">
                {hud.status === 'victory' ? config.victoryHeadline : config.caughtHeadline}
              </h2>

              {endLexicon && (
                <div className="rounded-xl bg-white/10 border border-white/20 p-3 max-w-[290px] space-y-1">
                  <div className="font-mono-hud text-[10px] font-extrabold text-[#FACC15]">
                    {endLexicon.personalityWord}
                  </div>
                  <p className="font-editorial italic text-sm text-white leading-snug">
                    &ldquo;{endLexicon.tagline}&rdquo;
                  </p>
                </div>
              )}

              <button
                type="button"
                onClick={finalizeRun}
                className="px-4 py-2 rounded-xl font-mono-hud text-xs font-extrabold text-[#111114] bg-[#FACC15] border-2 border-black shadow-lg active:scale-95"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  OPEN VERDICT CARD
                </span>
              </button>
            </motion.div>
          )}
        </div>
      </main>

      {/* 3. BOTTOM ERGONOMIC STITCH MOBILE D-PAD & SWIPE FOOTER */}
      <footer
        className={`w-full shrink-0 px-3 pt-1.5 pb-2.5 border-t backdrop-blur-md space-y-1.5 z-20 ${config.theme.hudSurfaceClass}`}
      >
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            aria-label="Steer Left"
            onPointerDown={(e) => {
              e.preventDefault();
              steerInput('LEFT');
            }}
            className="w-12 h-10 rounded-xl border border-white/25 bg-white/10 flex items-center justify-center active:scale-90 active:bg-white/25 touch-manipulation"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex flex-col gap-1">
            <button
              type="button"
              aria-label="Steer Up"
              onPointerDown={(e) => {
                e.preventDefault();
                steerInput('UP');
              }}
              className="w-12 h-8 rounded-xl border border-white/25 bg-white/10 flex items-center justify-center active:scale-90 active:bg-white/25 touch-manipulation"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Steer Down"
              onPointerDown={(e) => {
                e.preventDefault();
                steerInput('DOWN');
              }}
              className="w-12 h-8 rounded-xl border border-white/25 bg-white/10 flex items-center justify-center active:scale-90 active:bg-white/25 touch-manipulation"
            >
              <ArrowDown className="w-4 h-4" />
            </button>
          </div>
          <button
            type="button"
            aria-label="Steer Right"
            onPointerDown={(e) => {
              e.preventDefault();
              steerInput('RIGHT');
            }}
            className="w-12 h-10 rounded-xl border border-white/25 bg-white/10 flex items-center justify-center active:scale-90 active:bg-white/25 touch-manipulation"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center justify-center gap-1.5 font-mono-hud text-[9px] font-bold tracking-wider text-white/60 uppercase">
          <Radio className="w-3 h-3 text-[#E63946]" />
          <span>SWIPE MAZE OR D-PAD · GRAB ALL 4 {config.collectibleNoun}</span>
        </div>
      </footer>

      {/* PAUSE MODAL WITH RESUME, RESTART, AND QUIT TO HOME */}
      {paused && (
        <div className="absolute inset-0 z-40 bg-black/82 backdrop-blur-md flex items-center justify-center p-5">
          <div className="w-full max-w-[300px] rounded-2xl bg-[#131316] border-2 border-white/25 p-5 text-center space-y-3 shadow-2xl">
            <div className="font-mono-hud text-xs font-extrabold tracking-widest text-[#E63946]">
              {config.gameTitle} PAUSED
            </div>
            <p className="text-xs text-white/75 leading-relaxed">{config.subtitle}</p>
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={handleTogglePause}
                className="w-full py-2.5 rounded-xl bg-[#10B981] text-[#111114] font-mono-hud text-xs font-extrabold flex items-center justify-center gap-1.5 active:scale-95"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>RESUME CHASE</span>
              </button>
              <button
                type="button"
                onClick={handleRestart}
                className="w-full py-2.5 rounded-xl bg-white/10 text-white border border-white/20 font-mono-hud text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>RESTART MAZE</span>
              </button>
              <button
                type="button"
                onClick={onQuitToHome}
                className="w-full py-2.5 rounded-xl bg-[#7F1D1D] text-white border border-[#EF4444]/60 font-mono-hud text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95"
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
