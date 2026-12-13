'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Home, Pause, Play, RotateCcw, Sparkles, Volume2, VolumeX } from 'lucide-react';
import type { BrandDefinition } from '@/data/iconicBrands';
import type { WallRunSummary } from '@/engine/brandWallsTypes';
import {
  mountBiryaniRun,
  type BiryaniRunController,
  type BiryaniRunResult,
  type TiltMode,
} from '@/lib/games/biryaniRunEngine';
import { buildZomatoVerdictSummary, ZOMATO_SHIFT_BANTER } from '@/data/games/zomatoBiryaniData';
import { BrandSprite } from '@/components/ui/ConsolePrimitives';
import { audioSynth } from '@/lib/audioSynth';
import { bgmManager } from '@/lib/bgmManager';
import { getJammieWaitlistUrl } from '@/lib/urlCodec';

type DeliveryScreenState = 'start' | 'playing' | 'win' | 'lose';

export interface ZomatoBiryaniGameProps {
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

export function ZomatoBiryaniGame({
  brand,
  muted,
  onToggleMute,
  onQuitToHome,
  onComplete,
  onTrackEvent,
}: ZomatoBiryaniGameProps) {
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<BiryaniRunController | null>(null);
  const completedOnceRef = useRef(false);

  const [ready, setReady] = useState(false);
  const [screen, setScreen] = useState<DeliveryScreenState>('start');
  const [paused, setPaused] = useState(false);
  const [sensorMode, setSensorMode] = useState<TiltMode | null>(null);
  const [lastResult, setLastResult] = useState<BiryaniRunResult | null>(null);
  const [animatedProg, setAnimatedProg] = useState(0);

  const onTrackRef = useRef(onTrackEvent);
  useEffect(() => {
    onTrackRef.current = onTrackEvent;
  }, [onTrackEvent]);

  // Mount Canvas engine once
  useEffect(() => {
    const el = stageContainerRef.current;
    if (!el) return;

    const controller = mountBiryaniRun(el, {
      muted,
      onReady: () => setReady(true),
      onWin: (result) => {
        bgmManager.stop();
        setLastResult(result);
        setScreen('win');
        onTrackRef.current({
          eventType: 'zomato_delivery_won',
          brandSlug: 'zomato',
          score: result.foodPercent,
          missedGate: 'finished',
        });
      },
      onLose: (result) => {
        bgmManager.stop();
        setLastResult(result);
        setAnimatedProg(0);
        setScreen('lose');
        onTrackRef.current({
          eventType: 'zomato_delivery_lost',
          brandSlug: 'zomato',
          score: result.progress,
          missedGate: result.reason,
        });
        requestAnimationFrame(() => {
          setAnimatedProg(result.progress);
        });
      },
    });

    controllerRef.current = controller;
    return () => {
      controller.destroy();
      controllerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync mute toggles from parent header/global state
  useEffect(() => {
    controllerRef.current?.setMuted(muted);
  }, [muted]);

  const beginRun = useCallback(async () => {
    const ctrl = controllerRef.current;
    if (!ctrl) return;
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    audioSynth.unlock();
    setPaused(false);
    setScreen('playing');
    const mode = await ctrl.requestTilt();
    setSensorMode(mode);
    ctrl.start();
    onTrackRef.current({
      eventType: 'zomato_delivery_started',
      brandSlug: 'zomato',
    });
  }, []);

  const handleRetry = useCallback(async () => {
    const ctrl = controllerRef.current;
    if (!ctrl) return;
    ctrl.reset();
    bgmManager.setMode('cruise');
    void bgmManager.start();
    await beginRun();
  }, [beginRun]);

  const handleTogglePause = useCallback(() => {
    setPaused((prev) => {
      const next = !prev;
      controllerRef.current?.setPaused(next);
      bgmManager.setMode(next ? 'paused' : 'cruise');
      return next;
    });
  }, []);

  const handleClaimVerdict = useCallback(() => {
    if (completedOnceRef.current || !lastResult) return;
    completedOnceRef.current = true;
    audioSynth.playClick('hard');
    onComplete(buildZomatoVerdictSummary(brand, lastResult));
  }, [brand, lastResult, onComplete]);

  const loseIsTopple = lastResult?.reason === 'toppled';

  return (
    <div
      className="relative flex-1 min-h-0 w-full h-[calc(100dvh-env(safe-area-inset-bottom,0px))] md:min-h-[820px] md:h-[min(90dvh,840px)] bg-[#0B0D22] text-[#EAF2FF] overflow-hidden select-none"
      style={{ fontFamily: 'var(--font-baloo), "Baloo 2", sans-serif' }}
    >
      {/* Live Pseudo-3D Monsoon Delivery Canvas Mount */}
      <div
        ref={stageContainerRef}
        className="relative w-full h-full"
        aria-label="Don't Spill the Biryani gameplay canvas"
        style={{ fontFamily: 'var(--font-baloo), "Baloo 2", sans-serif' }}
      />

      {/* Top Bar Exit Pill (Start screen only) + Floating Mute / Pause / Sensor Status */}
      {screen === 'start' && (
        <button
          type="button"
          onClick={onQuitToHome}
          className="absolute top-[max(1rem,env(safe-area-inset-top))] left-3.5 z-50 px-3 py-1 rounded-full bg-[#111430]/80 border border-[#EAF2FF]/20 text-[11px] font-extrabold tracking-wider text-[#EAF2FF]/85 backdrop-blur-md active:scale-95"
        >
          ← EXIT
        </button>
      )}

      <div className="absolute top-[calc(env(safe-area-inset-top,0px)+60px)] right-3.5 z-30 flex flex-col items-end gap-2 pointer-events-none">
        <div className="flex items-center gap-2 pointer-events-auto">
          {screen === 'playing' && (
            <button
              type="button"
              onClick={handleTogglePause}
              aria-label="Pause delivery"
              className="w-10 h-10 rounded-full border border-[#EAF2FF]/25 bg-[#111430]/80 backdrop-blur-md text-[#EAF2FF] grid place-items-center shadow-lg active:scale-90 transition"
            >
              <Pause className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            className={`w-10 h-10 rounded-full border backdrop-blur-md grid place-items-center shadow-lg active:scale-90 transition ${
              muted
                ? 'border-[#E23744]/75 bg-[#111430]/85 text-[#FF4F5E]'
                : 'border-[#EAF2FF]/25 bg-[#111430]/80 text-[#EAF2FF]'
            }`}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>

        {sensorMode && screen === 'playing' && (
          <div
            className="px-2.5 py-0.5 rounded-full bg-[#111430]/80 border border-[#EAF2FF]/15 text-[10.5px] font-bold tracking-wide"
            style={{ color: sensorMode === 'granted' ? '#38D399' : '#5CE1E6' }}
          >
            {sensorMode === 'granted' ? 'TILT STEER' : 'TOUCH / KEYS'}
          </div>
        )}
      </div>

      {/* Desktop/Touch Helper Hint Pill during gameplay */}
      {screen === 'playing' && sensorMode !== 'granted' && (
        <div className="pointer-events-none absolute top-[62px] left-3.5 z-20 px-2.5 py-1 rounded-full bg-[#111430]/65 border border-[#EAF2FF]/15 text-[10px] font-bold text-[#EAF2FF]/80">
          ← → / TAP SIDES · HOLD BRAKE
        </div>
      )}

      {/* START OVERLAY */}
      {screen === 'start' && (
        <section
          className="absolute inset-0 z-40 px-4 pt-[calc(env(safe-area-inset-top,0px)+20px)] pb-[calc(env(safe-area-inset-bottom,0px)+20px)] flex flex-col justify-between backdrop-blur-[5px]"
          style={{
            background:
              'linear-gradient(180deg, rgba(11,13,34,0.72) 0%, rgba(17,20,48,0.45) 45%, rgba(11,13,34,0.88) 100%)',
          }}
        >
          <header className="flex flex-col items-center text-center mt-4">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#E23744]/20 border border-[#E23744]/55 text-[#FFD1D6] text-xs font-extrabold tracking-wider uppercase shadow-[0_6px_20px_rgba(226,55,68,0.25)]">
              <span className="w-2 h-2 rounded-full bg-[#FFB547] shadow-[0_0_10px_#FFB547] animate-pulse" />
              <span>Zomato Monsoon Night Shift</span>
            </div>

            <div className="mt-3.5 mb-1.5 flex items-center justify-center gap-3">
              <div
                className="w-[74px] h-[74px] rounded-[22px] border-2 border-[#EAF2FF]/35 grid place-items-center -rotate-6 shadow-[0_14px_30px_rgba(226,55,68,0.42)]"
                style={{
                  background:
                    'linear-gradient(145deg, rgba(226,55,68,0.96), rgba(165,27,39,0.96))',
                }}
                aria-hidden="true"
              >
                <svg width="44" height="44" viewBox="0 0 48 48" fill="none">
                  <ellipse cx="24" cy="34" rx="14" ry="7" fill="#FFB547" stroke="#EAF2FF" strokeWidth="2.2" />
                  <path d="M12 31C12 25 36 25 36 31" fill="#E23744" stroke="#EAF2FF" strokeWidth="2" />
                  <rect x="14" y="18" width="20" height="7" rx="2.5" fill="#EAF2FF" stroke="#171A3A" strokeWidth="2" />
                  <rect x="17" y="11" width="14" height="6" rx="2" fill="#FF8A1F" stroke="#171A3A" strokeWidth="2" />
                  <path d="M20 7C20 4 23 4 23 2M27 8C27 5 30 5 30 3" stroke="#EAF2FF" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </div>
              <div className="w-[74px] h-[74px] rounded-[22px] border border-[#FFB547]/45 bg-[#171A3A]/85 p-1.5 grid place-items-center shadow-lg rotate-3">
                <BrandSprite
                  slug="zomato"
                  emotion="sprint"
                  accentColor="#E23744"
                  alt="Zomato Mascot"
                  className="w-14 h-14"
                />
              </div>
            </div>

            <h1 className="text-[32px] leading-[1.03] font-extrabold tracking-tight drop-shadow-[0_6px_24px_rgba(0,0,0,0.75)] mt-1">
              Don&rsquo;t Spill the{' '}
              <span
                className="bg-clip-text text-transparent"
                style={{
                  backgroundImage: 'linear-gradient(90deg, #FFB547, #FF8A1F, #FF5E6C)',
                }}
              >
                Biryani
              </span>
            </h1>
            <p className="mt-1 text-[13.5px] font-semibold text-[#EAF2FF]/80 max-w-[300px] leading-snug">
              {ZOMATO_SHIFT_BANTER.start.line}
            </p>
          </header>

          <div
            className="rounded-[26px] border border-[#EAF2FF]/15 p-4 shadow-[0_24px_60px_rgba(0,0,0,0.65)] backdrop-blur-lg"
            style={{
              background:
                'linear-gradient(180deg, rgba(27,31,68,0.88), rgba(16,19,44,0.95))',
            }}
          >
            <div className="grid grid-cols-3 gap-2 mb-3">
              <div className="bg-[#0B0D22]/60 border border-[#EAF2FF]/10 rounded-2xl py-2.5 px-2 text-center">
                <div className="text-xl font-extrabold leading-none text-[#FFB547]">48s</div>
                <div className="text-[11px] font-semibold text-[#EAF2FF]/70 mt-1">Night Route</div>
              </div>
              <div className="bg-[#0B0D22]/60 border border-[#EAF2FF]/10 rounded-2xl py-2.5 px-2 text-center">
                <div className="text-xl font-extrabold leading-none text-[#FF4F5E]">32°</div>
                <div className="text-[11px] font-semibold text-[#EAF2FF]/70 mt-1">Max Lean</div>
              </div>
              <div className="bg-[#0B0D22]/60 border border-[#EAF2FF]/10 rounded-2xl py-2.5 px-2 text-center">
                <div className="text-xl font-extrabold leading-none text-[#5CE1E6]">1.5s</div>
                <div className="text-[11px] font-semibold text-[#EAF2FF]/70 mt-1">Hold Brake</div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-[#FFB547]/10 border border-[#FFB547]/25 mb-3 text-xs leading-snug text-[#EAF2FF]/90">
              <div className="w-7 h-7 rounded-lg bg-[#FFB547]/20 grid place-items-center text-[#FFB547] font-extrabold shrink-0">
                !
              </div>
              <div>
                <strong>Pro Tip:</strong> Tilt smoothly &amp; early! Snapping whips the 5-tier tower.
                Hold center-bottom to brake (Desktop: ← → + Space).
              </div>
            </div>

            <button
              type="button"
              disabled={!ready}
              onClick={beginRun}
              className="w-full rounded-[18px] py-3.5 px-5 text-lg font-extrabold tracking-wide text-white cursor-pointer active:translate-y-1 transition disabled:opacity-60"
              style={{
                background: 'linear-gradient(180deg, #FF4F5E 0%, #E23744 60%, #A51B27 100%)',
                boxShadow:
                  '0 5px 0 #7E111B, 0 14px 30px rgba(226,55,68,0.48), inset 0 1px 1px rgba(255,255,255,0.35)',
              }}
            >
              {ready ? 'START DELIVERY' : 'WARMING UP SCOOTER...'}
            </button>
            <div className="mt-2.5 text-center text-[11px] text-[#EAF2FF]/55">
              Hold phone comfortably upright before tapping Start
            </div>
          </div>
        </section>
      )}

      {/* WIN OVERLAY */}
      {screen === 'win' && lastResult && (
        <section
          className="absolute inset-0 z-40 px-4 py-6 flex flex-col justify-center backdrop-blur-[5px]"
          style={{
            background:
              'linear-gradient(180deg, rgba(11,13,34,0.72) 0%, rgba(17,20,48,0.5) 45%, rgba(11,13,34,0.9) 100%)',
          }}
        >
          <div
            className="rounded-[26px] border border-[#EAF2FF]/15 p-5 shadow-[0_24px_60px_rgba(0,0,0,0.7)] backdrop-blur-lg"
            style={{
              background:
                'linear-gradient(180deg, rgba(27,31,68,0.92), rgba(16,19,44,0.96))',
            }}
          >
            <div className="flex flex-col items-center text-center mb-4">
              <div className="flex items-center justify-center gap-3 mb-2">
                <div className="w-24 h-24 drop-shadow-[0_12px_24px_rgba(255,138,31,0.4)]">
                  <svg viewBox="0 0 120 120" width="96" height="96">
                    <circle cx="60" cy="60" r="54" fill="#171A3A" stroke="#FFB547" strokeWidth="5" strokeDasharray="10 4" />
                    <circle cx="60" cy="60" r="46" fill="#E23744" stroke="#EAF2FF" strokeWidth="2.5" />
                    <ellipse cx="60" cy="70" rx="22" ry="11" fill="#FFB547" stroke="#EAF2FF" strokeWidth="2.2" />
                    <path d="M40 65C40 57 80 57 80 65" fill="#FF8A1F" stroke="#EAF2FF" strokeWidth="2" />
                    <path d="M46 44L52 34L60 40L68 34L74 44Z" fill="#FFB547" stroke="#171A3A" strokeWidth="2" strokeLinejoin="round" />
                    <text x="60" y="96" textAnchor="middle" fill="#EAF2FF" fontWeight="800" fontSize="11">
                      RAIN MASTER
                    </text>
                  </svg>
                </div>
                <div className="w-20 h-20 rounded-2xl border border-[#FFB547]/50 bg-[#0B0D22]/85 p-1.5 grid place-items-center">
                  <BrandSprite
                    slug="zomato"
                    emotion="hyped"
                    accentColor="#E23744"
                    alt="Zomato Hyped Mascot"
                    className="w-16 h-16"
                  />
                </div>
              </div>

              <h2 className="text-[26px] font-extrabold leading-tight text-[#FFB547]">
                Biryani Delivered Hot!
              </h2>
              <p className="mt-1 text-[13px] text-[#EAF2FF]/80 max-w-[290px] leading-snug">
                {ZOMATO_SHIFT_BANTER.win.line}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 mb-4">
              <div className="bg-[#0B0D22]/60 border border-[#EAF2FF]/10 rounded-2xl py-2.5 px-2 text-center">
                <div className="text-lg font-extrabold text-[#FFB547]">{lastResult.timeSec.toFixed(1)}s</div>
                <div className="text-[11px] font-semibold text-[#EAF2FF]/70">Run Time</div>
              </div>
              <div className="bg-[#0B0D22]/60 border border-[#EAF2FF]/10 rounded-2xl py-2.5 px-2 text-center">
                <div className="text-lg font-extrabold text-[#38D399]">{lastResult.foodPercent}%</div>
                <div className="text-[11px] font-semibold text-[#EAF2FF]/70">Food Intact</div>
              </div>
              <div className="bg-[#0B0D22]/60 border border-[#EAF2FF]/10 rounded-2xl py-2.5 px-2 text-center">
                <div className="text-lg font-extrabold text-[#5CE1E6]">{lastResult.nearMissCount}</div>
                <div className="text-[11px] font-semibold text-[#EAF2FF]/70">Close Calls</div>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleClaimVerdict}
                className="w-full rounded-[18px] py-3.5 px-4 text-base font-extrabold tracking-wide text-[#171A3A] active:translate-y-1 transition inline-flex items-center justify-center gap-2"
                style={{
                  background: 'linear-gradient(180deg, #FFC766 0%, #FF8A1F 70%, #CC6307 100%)',
                  boxShadow:
                    '0 5px 0 #8F4202, 0 14px 30px rgba(255,138,31,0.42), inset 0 1px 1px rgba(255,255,255,0.5)',
                }}
              >
                <Sparkles className="w-4 h-4" />
                <span>CLAIM BRAND VERDICT &amp; SHARE →</span>
              </button>

              <button
                type="button"
                onClick={handleRetry}
                className="w-full rounded-xl py-2.5 px-4 bg-[#EAF2FF]/10 border border-[#EAF2FF]/20 text-xs font-extrabold tracking-wider text-[#EAF2FF] uppercase active:scale-[0.98]"
              >
                DELIVER AGAIN
              </button>
            </div>
          </div>
        </section>
      )}

      {/* LOSE OVERLAY */}
      {screen === 'lose' && lastResult && (
        <section
          className="absolute inset-0 z-40 px-4 py-6 flex flex-col justify-center backdrop-blur-[5px]"
          style={{
            background:
              'linear-gradient(180deg, rgba(11,13,34,0.76) 0%, rgba(17,20,48,0.55) 45%, rgba(11,13,34,0.92) 100%)',
          }}
        >
          <div
            className="rounded-[26px] border border-[#EAF2FF]/15 p-5 shadow-[0_24px_60px_rgba(0,0,0,0.7)] backdrop-blur-lg"
            style={{
              background:
                'linear-gradient(180deg, rgba(27,31,68,0.92), rgba(16,19,44,0.96))',
            }}
          >
            <div className="flex flex-col items-center text-center mb-3.5">
              <div className="flex items-center justify-center gap-3 mb-2">
                <div className="w-[72px] h-[72px] rounded-2xl bg-[#E23744]/20 border-2 border-[#E23744]/55 grid place-items-center text-3xl">
                  {loseIsTopple ? '🍲' : '💥'}
                </div>
                <div className="w-[72px] h-[72px] rounded-2xl border border-[#E23744]/45 bg-[#0B0D22]/85 p-1.5 grid place-items-center">
                  <BrandSprite
                    slug="zomato"
                    emotion="panicked"
                    accentColor="#E23744"
                    alt="Zomato Panicked Mascot"
                    className="w-14 h-14"
                  />
                </div>
              </div>

              <h2 className="text-[26px] font-extrabold leading-tight text-[#FF4F5E]">
                {loseIsTopple ? 'Biryani Toppled!' : 'Monsoon Wipeout!'}
              </h2>
              <p className="mt-1 text-[13px] text-[#EAF2FF]/80 max-w-[295px] leading-snug">
                {loseIsTopple
                  ? ZOMATO_SHIFT_BANTER.toppled.line
                  : ZOMATO_SHIFT_BANTER.crashed.line}
              </p>
            </div>

            <div className="mb-3.5 bg-[#0B0D22]/65 border border-[#EAF2FF]/10 rounded-xl p-3">
              <div className="flex justify-between text-xs font-extrabold mb-1.5">
                <span>Route Progress</span>
                <span className="text-[#FFB547]">{lastResult.progress}%</span>
              </div>
              <div className="h-2.5 rounded-full bg-[#EAF2FF]/15 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500 ease-out"
                  style={{
                    width: `${animatedProg}%`,
                    background: 'linear-gradient(90deg, #E23744, #FF8A1F, #FFB547)',
                  }}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 mb-4">
              <div className="bg-[#0B0D22]/60 border border-[#EAF2FF]/10 rounded-2xl py-2.5 px-2 text-center">
                <div className="text-lg font-extrabold text-[#FFB547]">{lastResult.timeSec.toFixed(1)}s</div>
                <div className="text-[11px] font-semibold text-[#EAF2FF]/70">Survived</div>
              </div>
              <div className="bg-[#0B0D22]/60 border border-[#EAF2FF]/10 rounded-2xl py-2.5 px-2 text-center">
                <div className="text-sm font-extrabold text-[#FF4F5E] uppercase mt-0.5">{lastResult.reason}</div>
                <div className="text-[11px] font-semibold text-[#EAF2FF]/70">Cause</div>
              </div>
              <div className="bg-[#0B0D22]/60 border border-[#EAF2FF]/10 rounded-2xl py-2.5 px-2 text-center">
                <div className="text-lg font-extrabold text-[#5CE1E6]">{lastResult.nearMissCount}</div>
                <div className="text-[11px] font-semibold text-[#EAF2FF]/70">Close Calls</div>
              </div>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={handleRetry}
                className="w-full rounded-[18px] py-3.5 px-5 text-lg font-extrabold tracking-wide text-white active:translate-y-1 transition"
                style={{
                  background: 'linear-gradient(180deg, #FF4F5E 0%, #E23744 60%, #A51B27 100%)',
                  boxShadow:
                    '0 5px 0 #7E111B, 0 14px 30px rgba(226,55,68,0.48), inset 0 1px 1px rgba(255,255,255,0.35)',
                }}
              >
                RETRY DELIVERY
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleClaimVerdict}
                  className="rounded-xl py-2.5 px-3 bg-[#FFB547]/15 border border-[#FFB547]/45 text-[11px] font-extrabold text-[#FFB547] active:scale-[0.98]"
                >
                  VIEW VERDICT →
                </button>
                <button
                  type="button"
                  onClick={onQuitToHome}
                  className="rounded-xl py-2.5 px-3 bg-[#EAF2FF]/10 border border-[#EAF2FF]/20 text-[11px] font-extrabold text-[#EAF2FF]/85 active:scale-[0.98]"
                >
                  QUIT TO HOME
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* PAUSE MODAL */}
      {paused && (
        <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-5">
          <div className="w-full max-w-[300px] rounded-2xl bg-[#131736] border border-[#FFB547]/40 p-5 text-center space-y-3 shadow-2xl">
            <div className="text-xs font-extrabold tracking-widest text-[#FFB547] uppercase">
              DELIVERY PAUSED
            </div>
            <p className="text-xs text-[#EAF2FF]/75">
              Catch your breath — keep the 5-tier biryani stack steady under 32°.
            </p>
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={handleTogglePause}
                className="w-full py-2.5 rounded-xl bg-[#FFB547] text-[#171A3A] text-xs font-extrabold flex items-center justify-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>RESUME DELIVERY</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPaused(false);
                  void handleRetry();
                }}
                className="w-full py-2.5 rounded-xl bg-white/10 text-white border border-white/20 text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>RESTART ROUTE</span>
              </button>
              <button
                type="button"
                onClick={onQuitToHome}
                className="w-full py-2.5 rounded-xl bg-[#7F1D1D] text-white border border-[#EF4444]/60 text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Home className="w-3.5 h-3.5" />
                <span>QUIT TO HOME</span>
              </button>
              <a
                href={getJammieWaitlistUrl(0, brand.slug)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => audioSynth.playWaitlistClick()}
                className="w-full py-2.5 rounded-xl bg-[#0D7A56] text-white border border-[#10B981]/50 text-xs font-bold flex items-center justify-center gap-1.5"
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
