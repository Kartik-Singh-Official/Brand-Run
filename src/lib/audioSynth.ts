// PlinkFX-powered procedural SFX + synchronized runner cadence & tactile haptics

import { muted, play, preload, stopAll, unlockAudio, volume } from 'plinkfx/core';
import {
  accessGranted,
  achievement,
  bonk,
  buzzerWrong,
  cancel,
  cardDeal,
  cardFlip,
  cardPlace,
  checkpoint,
  clickHard,
  clickSoft,
  coinDouble,
  comboChain,
  computerBeep,
  countdown,
  countdownGo,
  crateBreak,
  dash,
  diceRoll,
  dingCorrect,
  error,
  explosionSmall,
  firework,
  gameOver,
  glassBreak,
  glitch,
  highscore,
  hop,
  hurt,
  jumpSoft,
  land,
  levelComplete,
  lose,
  menuClose,
  menuOpen,
  notify,
  pieceLock,
  plink,
  pop,
  powerup,
  radarPing,
  rockCrumble,
  roundStart,
  scan,
  select,
  selectSoft,
  sparkle,
  speedUp,
  spring,
  staticBurst,
  stepRetro,
  success,
  swipe,
  tap,
  thud,
  tick,
  toggleOff,
  toggleOn,
  victory,
  whoosh,
  zap,
} from 'plinkfx/sounds';
import type { Sound } from 'plinkfx/core';
import type { WallType } from '@/engine/brandWallsTypes';

const STORAGE_MUTED_KEY = 'rmb_audio_muted';
const STORAGE_VOLUME_KEY = 'rmb_audio_volume';

class PlinkSoundEngine {
  private initialized = false;
  private preloaded = false;
  private currentMuted = false;
  private currentVolume = 0.75;
  private stepTimer: ReturnType<typeof setInterval> | null = null;
  private stepAlt = false;

  private ensureInit(): void {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;

    try {
      const savedMuted = window.localStorage.getItem(STORAGE_MUTED_KEY);
      const savedVol = window.localStorage.getItem(STORAGE_VOLUME_KEY);
      if (savedMuted === '1') {
        this.currentMuted = true;
      }
      if (savedVol !== null) {
        const parsed = Number(savedVol);
        if (Number.isFinite(parsed)) {
          this.currentVolume = Math.max(0, Math.min(1, parsed));
        }
      }
    } catch {
      // Ignore storage failures in restricted mobile webviews
    }

    muted(this.currentMuted);
    volume(this.currentVolume);
    unlockAudio();
  }

  unlock(): void {
    this.ensureInit();
    if (typeof window === 'undefined') return;
    unlockAudio();

    if (!this.preloaded) {
      this.preloaded = true;
      void preload(
        [
          tap,
          clickHard,
          cardFlip,
          stepRetro,
          whoosh,
          dash,
          dingCorrect,
          comboChain,
          buzzerWrong,
          bonk,
          glitch,
          countdown,
          countdownGo,
          roundStart,
          victory,
          pieceLock,
        ],
        2
      );
    }
  }

  setMuted(nextMuted: boolean): void {
    this.ensureInit();
    this.currentMuted = nextMuted;
    muted(nextMuted);
    if (nextMuted) {
      this.stopFootsteps();
      stopAll();
    } else {
      this.unlock();
      this.fire(toggleOn, { volume: 0.45 });
    }
    try {
      window.localStorage.setItem(STORAGE_MUTED_KEY, nextMuted ? '1' : '0');
    } catch {
      // ignore
    }
  }

  isMuted(): boolean {
    this.ensureInit();
    return this.currentMuted;
  }

  setVolume(nextVol: number): void {
    this.ensureInit();
    const clamped = Math.max(0, Math.min(1, nextVol));
    this.currentVolume = clamped;
    volume(clamped);

    try {
      window.localStorage.setItem(STORAGE_VOLUME_KEY, clamped.toFixed(2));
    } catch {
      // ignore
    }
  }

  getVolume(): number {
    this.ensureInit();
    return this.currentVolume;
  }

  private fire(
    sound: Sound,
    opts?: { volume?: number; rate?: number; pan?: number; delay?: number; cooldown?: number; voices?: number }
  ): void {
    if (typeof window === 'undefined') return;
    this.ensureInit();
    if (this.currentMuted || this.currentVolume <= 0) return;
    play(sound, opts);
  }

  vibrate(pattern: number | number[]): void {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore on unsupported iOS browsers
      }
    }
  }

  // --- UI & Navigation Sounds ---

  playClick(kind: 'soft' | 'hard' | 'tap' = 'tap'): void {
    const s = kind === 'hard' ? clickHard : kind === 'soft' ? clickSoft : tap;
    this.fire(s, { volume: 0.42, cooldown: 0.04 });
    this.vibrate(6);
  }

  playVolumeTick(): void {
    this.fire(tick, { volume: 0.35, cooldown: 0.06, voices: 2 });
  }

  playToggle(on: boolean): void {
    this.fire(on ? toggleOn : toggleOff, { volume: 0.45, cooldown: 0.06 });
    this.vibrate(6);
  }

  playMenu(open: boolean): void {
    this.fire(open ? menuOpen : menuClose, { volume: 0.45, cooldown: 0.08 });
  }

  playTabSwitch(): void {
    this.fire(swipe, { volume: 0.38, rate: 1.1, cooldown: 0.05 });
    this.fire(clickSoft, { volume: 0.3, delay: 0.03 });
  }

  playSelectCard(isIconic = true): void {
    if (isIconic) {
      this.fire(cardFlip, { volume: 0.58, cooldown: 0.06 });
      this.fire(pop, { volume: 0.32, delay: 0.04 });
    } else {
      this.fire(select, { volume: 0.45, cooldown: 0.06 });
    }
    this.vibrate(8);
  }

  playPickOption(pitchOffset = 0): void {
    this.fire(selectSoft, { volume: 0.42, rate: 1 + pitchOffset * 0.05, cooldown: 0.04 });
    this.vibrate(6);
  }

  playPickColor(index: number): void {
    this.fire(plink, { volume: 0.45, rate: 0.88 + index * 0.07, cooldown: 0.04 });
    this.vibrate(6);
  }

  playDiceRoll(): void {
    this.fire(diceRoll, { volume: 0.5, cooldown: 0.1 });
    this.vibrate(10);
  }

  playBack(): void {
    this.fire(cancel, { volume: 0.4, cooldown: 0.06 });
  }

  playError(): void {
    this.fire(error, { volume: 0.45, cooldown: 0.1 });
  }

  playCopySuccess(): void {
    this.fire(success, { volume: 0.52, cooldown: 0.08 });
    this.vibrate(10);
  }

  playStudioScanStart(): void {
    this.fire(scan, { volume: 0.48, cooldown: 0.2 });
  }

  playStudioStep(): void {
    this.fire(computerBeep, { volume: 0.25, cooldown: 0.12 });
  }

  playStudioReady(): void {
    this.fire(accessGranted, { volume: 0.58, cooldown: 0.15 });
    this.fire(sparkle, { volume: 0.35, delay: 0.08 });
  }

  playBriefEnter(): void {
    this.fire(spring, { volume: 0.42, rate: 1.05, cooldown: 0.15 });
    this.fire(hop, { volume: 0.32, delay: 0.09 });
  }

  // --- Character & Runner Sounds ---

  setRunnerCadence(mode: 'sprint' | 'bullet' | 'idle'): void {
    this.stopFootsteps();
    if (mode === 'idle' || typeof window === 'undefined' || this.currentMuted) return;

    const intervalMs = mode === 'bullet' ? 360 : 195;
    const stepVol = mode === 'bullet' ? 0.14 : 0.21;

    this.stepTimer = setInterval(() => {
      if (this.currentMuted || document.hidden) return;
      this.stepAlt = !this.stepAlt;
      this.fire(stepRetro, {
        volume: stepVol,
        pan: this.stepAlt ? -0.25 : 0.25,
        rate: mode === 'bullet' ? 0.82 : 1.05,
        cooldown: 0.12,
        voices: 2,
      });
    }, intervalMs);
  }

  stopFootsteps(): void {
    if (this.stepTimer !== null) {
      clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
  }

  playRunStart(): void {
    this.fire(roundStart, { volume: 0.55, cooldown: 0.2 });
    this.fire(countdownGo, { volume: 0.42, delay: 0.14 });
    this.vibrate([12, 20, 14]);
  }

  playSwitchLane(lane: 0 | 1 | 2 = 1): void {
    const pan = lane === 0 ? -0.45 : lane === 2 ? 0.45 : 0;
    this.fire(whoosh, { volume: 0.42, rate: 1.28, pan, cooldown: 0.04, voices: 2 });
    this.fire(dash, { volume: 0.24, pan, cooldown: 0.04, voices: 2 });
    this.fire(land, { volume: 0.2, rate: 1.2, delay: 0.05, pan, cooldown: 0.05 });
    this.vibrate(7);
  }

  playCoinPickup(isBolt = false): void {
    this.fire(isBolt ? sparkle : coinDouble, {
      volume: 0.26,
      rate: isBolt ? 1.18 : 1.05,
      cooldown: 0.14,
      voices: 2,
    });
    this.vibrate(4);
  }

  playBulletTimeEnter(): void {
    this.fire(checkpoint, { volume: 0.42, rate: 0.92, cooldown: 0.1 });
    this.fire(swipe, { volume: 0.28, rate: 0.75, delay: 0.04 });
  }

  playCountdownTick(step = 3): void {
    this.fire(countdown, { volume: 0.36, rate: 1 + (3 - step) * 0.1, cooldown: 0.08 });
    this.vibrate(5);
  }

  playCorrect(streak = 1): void {
    const clampedStreak = Math.min(4, Math.max(1, streak));
    this.fire(dingCorrect, { volume: 0.55, cooldown: 0.08 });
    this.fire(comboChain, {
      volume: 0.45,
      rate: Math.pow(2, (clampedStreak - 1) / 12),
      delay: 0.06,
    });
    this.fire(jumpSoft, { volume: 0.3, delay: 0.08 });
    this.fire(explosionSmall, { volume: 0.24, rate: 1.35, delay: 0.1 });
    this.fire(speedUp, { volume: 0.26, delay: 0.14 });
    this.vibrate([12, 24, 16]);
  }

  playWrong(): void {
    this.fire(bonk, { volume: 0.5, cooldown: 0.08 });
    this.fire(glitch, { volume: 0.26, delay: 0.04, voices: 2 });
    this.fire(staticBurst, { volume: 0.2, delay: 0.06 });
    this.fire(buzzerWrong, { volume: 0.32, rate: 0.96, delay: 0.08 });
    this.fire(hurt, { volume: 0.24, delay: 0.12 });
    this.vibrate([26, 18, 36]);
  }

  playFounderTip(): void {
    this.fire(notify, { volume: 0.32, delay: 0.16, cooldown: 0.15 });
  }

  playGateAdvance(): void {
    this.fire(pop, { volume: 0.3, rate: 1.15, cooldown: 0.1 });
  }

  playWallApproaching(isBoss = false): void {
    this.fire(radarPing, {
      volume: isBoss ? 0.38 : 0.22,
      rate: isBoss ? 0.72 : 1.0,
      cooldown: 0.25,
    });
  }

  playDashLock(): void {
    this.fire(pieceLock, { volume: 0.35, rate: 1.15, cooldown: 0.08 });
    this.fire(speedUp, { volume: 0.28, delay: 0.02, cooldown: 0.08 });
    this.vibrate(10);
  }

  playWallBreak(wallType: WallType, combo: number, recoveredLife = false): void {
    // Material-specific cracking / destruction sound
    if (wallType === 'glass' || wallType === 'opportunity') {
      this.fire(glassBreak, { volume: 0.45, cooldown: 0.08 });
    } else if (wallType === 'concrete' || wallType === 'boss') {
      this.fire(rockCrumble, { volume: 0.48, cooldown: 0.08 });
      this.fire(explosionSmall, { volume: 0.32, rate: 0.9, delay: 0.04 });
    } else if (wallType === 'neon') {
      this.fire(zap, { volume: 0.36, cooldown: 0.08 });
      this.fire(glassBreak, { volume: 0.34, delay: 0.03 });
    } else {
      this.fire(crateBreak, { volume: 0.44, cooldown: 0.08 });
    }

    const clampedCombo = Math.min(8, Math.max(1, combo));
    this.fire(dingCorrect, { volume: 0.48, delay: 0.04 });
    this.fire(comboChain, {
      volume: 0.42,
      rate: Math.pow(2, (clampedCombo - 1) / 12),
      delay: 0.08,
    });

    if (combo === 3 || combo === 5 || combo >= 6 || recoveredLife) {
      this.fire(powerup, { volume: 0.36, delay: 0.14 });
    }
    this.vibrate([12, 22, 14]);
  }

  playWallCollision(): void {
    this.fire(thud, { volume: 0.52, cooldown: 0.08 });
    this.fire(bonk, { volume: 0.44, delay: 0.03 });
    this.fire(glitch, { volume: 0.26, delay: 0.06, voices: 2 });
    this.fire(hurt, { volume: 0.25, delay: 0.11 });
    this.vibrate([26, 20, 34]);
  }

  // --- Finish Line & Result Verdict Sounds ---

  playFinish(score: number): void {
    this.stopFootsteps();
    if (score === 4) {
      this.fire(highscore, { volume: 0.6 });
      this.fire(victory, { volume: 0.52, delay: 0.12 });
      this.fire(firework, { volume: 0.4, delay: 0.24 });
      this.fire(achievement, { volume: 0.45, delay: 0.34 });
    } else if (score >= 3) {
      this.fire(levelComplete, { volume: 0.56 });
      this.fire(sparkle, { volume: 0.38, delay: 0.18 });
    } else {
      this.fire(lose, { volume: 0.42 });
      this.fire(gameOver, { volume: 0.32, delay: 0.18 });
    }
  }

  playVerdictStamp(): void {
    this.fire(pieceLock, { volume: 0.5, delay: 0.18, cooldown: 0.15 });
    this.fire(cardPlace, { volume: 0.35, delay: 0.22 });
  }

  playShareExportStart(): void {
    this.fire(cardDeal, { volume: 0.45, cooldown: 0.1 });
  }

  playShareExportReady(): void {
    this.fire(success, { volume: 0.55, cooldown: 0.1 });
    this.fire(sparkle, { volume: 0.38, delay: 0.07 });
    this.vibrate([10, 18, 12]);
  }

  playWaitlistClick(): void {
    this.fire(coinDouble, { volume: 0.55, cooldown: 0.1 });
    this.fire(sparkle, { volume: 0.36, delay: 0.08 });
    this.vibrate([10, 15, 14]);
  }
}

export const audioSynth = new PlinkSoundEngine();
