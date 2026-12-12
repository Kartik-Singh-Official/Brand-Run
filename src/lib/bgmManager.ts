// Procedural Retro Synth-Arcade Background Music via @zzfx-studio/zzfxm (keithclark/ZzFXM, MIT)
// SSR-safe: lazy-imports zzfx / zzfxm strictly on client interaction so SSR never instantiates AudioContext.

type BgmMode = 'cruise' | 'bullet' | 'streak' | 'resolve' | 'paused';

const STORAGE_BGM_ENABLED = 'rmb_bgm_enabled';

type ZzfxSourceNode = AudioBufferSourceNode & { gainNode?: GainNode };

interface ZzfxRuntime {
  ZZFX: {
    volume: number;
    audioContext: AudioContext;
  };
  ZZFXM: {
    build: (
      instruments: number[][],
      patterns: number[][][],
      sequence: number[],
      BPM?: number
    ) => [number[], number[]];
    play: (
      sampleChannels: number[][],
      volumeScale?: number,
      rate?: number,
      pan?: number,
      loop?: boolean
    ) => ZzfxSourceNode;
  };
}

// 132 BPM retro synth-arcade loop (A minor -> F -> C -> G groove)
// Parameter shapes: 0=sine, 1=triangle, 2=saw, 3=tan, filter <0=LPF, >0=HPF
const INSTRUMENTS: number[][] = [
  // 0: Warm triangle synth bass (110Hz = A2 root)
  [0.52, 0, 110, 0.01, 0.08, 0.14, 1, 1.1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.72, 0.02, 0, -950],
  // 1: Velvety sine/triangle arcade pluck lead (220Hz = A3 root)
  [0.30, 0, 220, 0.005, 0.05, 0.18, 0, 1.0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.65, 0.02, 0, -1800],
  // 2: Soft punchy kick (92Hz down-sweep)
  [0.48, 0, 92, 0.004, 0.015, 0.08, 0, 1.5, -5.5, 0, 0, 0, 0, 0.05, 0, 0, 0, 0.8],
  // 3: Light crisp closed hi-hat tick (high-passed noise)
  [0.14, 0, 520, 0.002, 0.005, 0.028, 3, 1.0, 0, 0, 0, 0, 0, 1.6, 0, 0, 0, 0.5, 0, 0, 2200],
];

// 32-step patterns (16th notes at 132 BPM)
const PATTERNS: number[][][] = [
  [
    // Pattern 0: A minor -> F major driving groove
    [0, -0.15, 12, 0, 12, 0, 24, 0, 12, 0, 19, 0, 12, 0, 15, 0, 8, 0, 8, 0, 20, 0, 8, 0, 15, 0, 12, 0, 15, 0, 19, 0],
    [1, 0.2, 24, 0, 27, 0, 31, 0, 24, 0, 0.5, 0, 27, 0, 24, 0, 20, 0, 24, 0, 27, 0, 24, 0, 20, 0, 19, 0, 0.5, 0],
    [2, 0, 12, 0, 0, 0, 12, 0, 12, 0, 0, 0, 12, 0, 0, 0, 12, 0, 0, 0, 12, 0, 0, 0, 12, 0, 0, 0, 12, 0, 12, 0],
    [3, 0.35, 0, 0, 12, 0, 0, 0, 12, 0, 0, 0, 12, 0, 12, 0, 0, 0, 12, 0, 0, 0, 12, 0, 0, 0, 12, 0, 12, 0],
  ],
  [
    // Pattern 1: C major -> G major upbeat lift
    [0, -0.15, 15, 0, 15, 0, 27, 0, 15, 0, 22, 0, 15, 0, 19, 0, 10, 0, 10, 0, 22, 0, 10, 0, 17, 0, 14, 0, 17, 0, 19, 0],
    [1, 0.2, 27, 0, 31, 0, 34, 0, 31, 0, 27, 0, 0.5, 0, 24, 0, 22, 0, 26, 0, 29, 0, 26, 0, 22, 0, 19, 0, 22, 0],
    [2, 0, 12, 0, 0, 0, 12, 0, 12, 0, 0, 0, 12, 0, 0, 0, 12, 0, 0, 0, 12, 0, 0, 0, 12, 0, 0, 0, 12, 0, 12, 0],
    [3, 0.35, 0, 0, 12, 0, 0, 0, 12, 0, 0, 0, 12, 0, 12, 0, 0, 0, 12, 0, 0, 0, 12, 0, 0, 0, 12, 0, 12, 0],
  ],
];

const SEQUENCE = [0, 1];

class ZzfxBgmManager {
  private runtime: ZzfxRuntime | null = null;
  private loadingPromise: Promise<ZzfxRuntime | null> | null = null;
  private renderedSamples: [number[], number[]] | null = null;
  private activeSource: ZzfxSourceNode | null = null;

  private initialized = false;
  private enabled = true;
  private masterMuted = false;
  private masterVolume = 0.75;
  private mode: BgmMode = 'cruise';
  private ducked = false;
  private duckTimer: ReturnType<typeof setTimeout> | null = null;
  private wantingPlay = false;

  private ensurePrefs(): void {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;
    try {
      const saved = window.localStorage.getItem(STORAGE_BGM_ENABLED);
      if (saved !== null) this.enabled = saved !== '0';
    } catch {
      // ignore storage failure
    }
  }

  isEnabled(): boolean {
    this.ensurePrefs();
    return this.enabled;
  }

  setEnabled(next: boolean): void {
    this.ensurePrefs();
    this.enabled = next;
    try {
      window.localStorage.setItem(STORAGE_BGM_ENABLED, next ? '1' : '0');
    } catch {
      // ignore
    }
    if (!next) {
      this.stopSourceOnly();
    } else if (this.wantingPlay) {
      void this.start();
    }
  }

  syncMasterAudio(muted: boolean, masterVol: number): void {
    this.masterMuted = muted;
    this.masterVolume = Math.max(0, Math.min(1, masterVol));
    if (this.masterMuted || this.masterVolume <= 0) {
      this.stopSourceOnly();
      return;
    }
    this.applyDynamics();
    if (this.enabled && this.wantingPlay && !this.activeSource) {
      void this.start();
    }
  }

  setMode(mode: BgmMode): void {
    this.mode = mode;
    this.applyDynamics();
  }

  duck(durationMs = 950): void {
    if (!this.activeSource) return;
    this.ducked = true;
    this.applyDynamics();
    if (this.duckTimer) clearTimeout(this.duckTimer);
    this.duckTimer = setTimeout(() => {
      this.ducked = false;
      this.duckTimer = null;
      this.applyDynamics();
    }, Math.max(300, durationMs));
  }

  private targetGain(): number {
    if (!this.enabled || this.masterMuted || this.mode === 'paused') return 0;
    const base = 0.24 * this.masterVolume;
    if (this.ducked) return base * 0.26;
    if (this.mode === 'bullet') return base * 0.72;
    return base;
  }

  private targetRate(): number {
    if (this.mode === 'paused') return 0.5;
    if (this.mode === 'bullet') return 0.82; // Bullet-Time tempo warp!
    if (this.mode === 'streak') return 1.09; // Overdrive rush!
    return 1.0;
  }

  private applyDynamics(): void {
    if (!this.activeSource || !this.runtime) return;
    try {
      const ctx = this.runtime.ZZFX.audioContext;
      const t = ctx.currentTime;
      this.activeSource.playbackRate.setTargetAtTime(this.targetRate(), t, 0.14);
      if (this.activeSource.gainNode) {
        this.activeSource.gainNode.gain.setTargetAtTime(this.targetGain(), t, 0.08);
      }
    } catch {
      // ignore if node stopped
    }
  }

  private async ensureRuntime(): Promise<ZzfxRuntime | null> {
    if (typeof window === 'undefined') return null;
    if (this.runtime) return this.runtime;
    if (this.loadingPromise) return this.loadingPromise;

    this.loadingPromise = Promise.all([import('@zzfx-studio/zzfxm'), import('zzfx')])
      .then(([mMod, zMod]) => {
        const rt: ZzfxRuntime = {
          ZZFX: zMod.ZZFX as unknown as ZzfxRuntime['ZZFX'],
          ZZFXM: mMod.ZZFXM as unknown as ZzfxRuntime['ZZFXM'],
        };
        this.runtime = rt;
        return rt;
      })
      .catch(() => null)
      .finally(() => {
        this.loadingPromise = null;
      });

    return this.loadingPromise;
  }

  warmup(): void {
    if (typeof window === 'undefined') return;
    void this.ensureRuntime().then((rt) => {
      if (rt && !this.renderedSamples) {
        this.renderedSamples = rt.ZZFXM.build(INSTRUMENTS, PATTERNS, SEQUENCE, 132);
      }
    });
  }

  async start(): Promise<void> {
    if (typeof window === 'undefined') return;
    this.ensurePrefs();
    this.wantingPlay = true;
    if (!this.enabled || this.masterMuted || this.masterVolume <= 0) return;

    const rt = await this.ensureRuntime();
    if (!rt || !this.wantingPlay || !this.enabled || this.masterMuted) return;

    try {
      const ctx = rt.ZZFX.audioContext;
      if (ctx.state === 'suspended' || (ctx.state as string) === 'interrupted') {
        await ctx.resume().catch(() => undefined);
      }
      if (!this.renderedSamples) {
        this.renderedSamples = rt.ZZFXM.build(INSTRUMENTS, PATTERNS, SEQUENCE, 132);
      }
      if (this.activeSource) {
        this.applyDynamics();
        return;
      }

      rt.ZZFX.volume = 1;
      const src = rt.ZZFXM.play(this.renderedSamples, this.targetGain(), this.targetRate(), 0, true);
      src.onended = () => {
        if (this.activeSource === src) {
          this.activeSource = null;
        }
      };
      this.activeSource = src;
    } catch {
      this.activeSource = null;
    }
  }

  private stopSourceOnly(): void {
    if (this.duckTimer) {
      clearTimeout(this.duckTimer);
      this.duckTimer = null;
    }
    this.ducked = false;
    if (this.activeSource) {
      try {
        this.activeSource.onended = null;
        this.activeSource.stop();
        this.activeSource.disconnect();
      } catch {
        // already stopped
      }
      this.activeSource = null;
    }
  }

  stop(): void {
    this.wantingPlay = false;
    this.stopSourceOnly();
  }
}

export const bgmManager = new ZzfxBgmManager();
