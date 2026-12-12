// Centralized Coqui Voice Pack v2 (MIT) announcer playback manager
// Speaker: andrew_chipper — energetic, playful arcade announcer personality

import { context, unlockAudio } from 'plinkfx/core';
import { bgmManager } from './bgmManager';

export type VoiceKey =
  | 'lets-go'
  | 'get-ready'
  | 'great'
  | 'wow'
  | 'nope'
  | 'no-way'
  | 'finished'
  | 'new-high-score'
  | 'you-got-it'
  | 'alright'
  | 'good-luck'
  | 'all-done';

export const VOICE_ASSETS: Record<VoiceKey, { src: string; gain: number; priority: number }> = {
  'lets-go': { src: '/voices/lets-go.m4a', gain: 0.95, priority: 3 },
  'get-ready': { src: '/voices/get-ready.m4a', gain: 0.9, priority: 1 },
  great: { src: '/voices/great.m4a', gain: 0.92, priority: 2 },
  wow: { src: '/voices/wow.m4a', gain: 0.95, priority: 3 },
  nope: { src: '/voices/nope.m4a', gain: 0.92, priority: 2 },
  'no-way': { src: '/voices/no-way.m4a', gain: 0.92, priority: 2 },
  finished: { src: '/voices/finished.m4a', gain: 0.95, priority: 3 },
  'new-high-score': { src: '/voices/new-high-score.m4a', gain: 1.0, priority: 4 },
  'you-got-it': { src: '/voices/you-got-it.m4a', gain: 0.95, priority: 4 },
  alright: { src: '/voices/alright.m4a', gain: 0.92, priority: 4 },
  'good-luck': { src: '/voices/good-luck.m4a', gain: 0.92, priority: 4 },
  'all-done': { src: '/voices/all-done.m4a', gain: 0.9, priority: 2 },
};

const ESSENTIAL_PRELOAD_KEYS: VoiceKey[] = [
  'lets-go',
  'great',
  'wow',
  'nope',
  'no-way',
  'finished',
];

const STORAGE_VOICE_ENABLED = 'rmb_voice_enabled';
const STORAGE_VOICE_VOLUME = 'rmb_voice_volume';

export interface PlayVoiceOptions {
  delayMs?: number;
  priority?: number;
  cooldownMs?: number;
  dedupeToken?: string;
}

class CoquiVoiceManager {
  private initialized = false;
  private unlocked = false;
  private enabled = true;
  private voiceVolume = 0.85;
  private masterVolume = 0.75;
  private essentialPreloaded = false;

  private bufferCache = new Map<VoiceKey, AudioBuffer>();
  private loadingPromises = new Map<VoiceKey, Promise<AudioBuffer | null>>();
  private lastPlayedAt = new Map<string, number>();
  private dedupeTokens = new Set<string>();

  private activeSource: AudioBufferSourceNode | null = null;
  private activeHtmlAudio: HTMLAudioElement | null = null;
  private activePriority = 0;
  private pendingTimer: ReturnType<typeof setTimeout> | null = null;

  private ensureInit(): void {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;

    try {
      const savedEnabled = window.localStorage.getItem(STORAGE_VOICE_ENABLED);
      const savedVol = window.localStorage.getItem(STORAGE_VOICE_VOLUME);
      if (savedEnabled === '0') {
        this.enabled = false;
      }
      if (savedVol !== null) {
        const parsed = Number(savedVol);
        if (Number.isFinite(parsed)) {
          this.voiceVolume = Math.max(0, Math.min(1, parsed));
        }
      }
    } catch {
      // Ignore storage failures in restricted webviews
    }

    const markUnlocked = () => {
      this.unlocked = true;
      unlockAudio();
      const ctx = context();
      if (ctx.state === 'suspended' || (ctx.state as string) === 'interrupted') {
        void ctx.resume().catch(() => undefined);
      }
      this.preloadEssential();
    };

    window.addEventListener('pointerdown', markUnlocked, { once: true, passive: true });
    window.addEventListener('touchstart', markUnlocked, { once: true, passive: true });
    window.addEventListener('keydown', markUnlocked, { once: true, passive: true });
  }

  /** Attaches passive first-gesture unlock listeners without bypassing autoplay before user interaction. */
  bindAutoUnlock(): void {
    this.ensureInit();
    if (typeof window === 'undefined') return;
    unlockAudio();
  }

  /** Must be called synchronously inside or after a user gesture. */
  unlock(): void {
    this.ensureInit();
    if (typeof window === 'undefined') return;
    this.unlocked = true;
    unlockAudio();
    const ctx = context();
    if (ctx.state === 'suspended' || (ctx.state as string) === 'interrupted') {
      void ctx.resume().catch(() => undefined);
    }
    this.preloadEssential();
  }

  isEnabled(): boolean {
    this.ensureInit();
    return this.enabled;
  }

  setEnabled(next: boolean): void {
    this.ensureInit();
    this.enabled = next;
    if (!next) {
      this.stopAll();
    } else {
      this.unlock();
    }
    try {
      window.localStorage.setItem(STORAGE_VOICE_ENABLED, next ? '1' : '0');
    } catch {
      // ignore
    }
  }

  getVoiceVolume(): number {
    this.ensureInit();
    return this.voiceVolume;
  }

  setVoiceVolume(nextVol: number): void {
    this.ensureInit();
    const clamped = Math.max(0, Math.min(1, nextVol));
    this.voiceVolume = clamped;
    if (clamped > 0 && !this.enabled) {
      this.enabled = true;
      try {
        window.localStorage.setItem(STORAGE_VOICE_ENABLED, '1');
      } catch {
        // ignore
      }
    }
    try {
      window.localStorage.setItem(STORAGE_VOICE_VOLUME, clamped.toFixed(2));
    } catch {
      // ignore
    }
  }

  syncMasterVolume(masterVol: number): void {
    this.masterVolume = Math.max(0, Math.min(1, masterVol));
    if (this.masterVolume <= 0) {
      this.stopAll();
    }
  }

  private async fetchAndDecode(key: VoiceKey): Promise<AudioBuffer | null> {
    if (typeof window === 'undefined') return null;
    const cached = this.bufferCache.get(key);
    if (cached) return cached;

    const existing = this.loadingPromises.get(key);
    if (existing) return existing;

    const asset = VOICE_ASSETS[key];
    const p = fetch(asset.src, { cache: 'force-cache' })
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then(async (arr) => {
        if (!arr) return null;
        const ctx = context();
        const decoded = await ctx.decodeAudioData(arr);
        this.bufferCache.set(key, decoded);
        return decoded;
      })
      .catch(() => null)
      .finally(() => {
        this.loadingPromises.delete(key);
      });

    this.loadingPromises.set(key, p);
    return p;
  }

  preloadEssential(): void {
    if (this.essentialPreloaded || typeof window === 'undefined') return;
    this.essentialPreloaded = true;

    const schedule =
      typeof window.requestIdleCallback === 'function'
        ? (cb: () => void) => window.requestIdleCallback(cb, { timeout: 1200 })
        : (cb: () => void) => window.setTimeout(cb, 120);

    schedule(() => {
      void Promise.allSettled(ESSENTIAL_PRELOAD_KEYS.map((k) => this.fetchAndDecode(k)));
    });
  }

  preloadVerdict(): void {
    if (typeof window === 'undefined') return;
    void Promise.allSettled(
      (['new-high-score', 'you-got-it', 'alright', 'good-luck', 'all-done'] as VoiceKey[]).map(
        (k) => this.fetchAndDecode(k)
      )
    );
  }

  private stopActiveOnly(): void {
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
    if (this.activeHtmlAudio) {
      try {
        this.activeHtmlAudio.pause();
        this.activeHtmlAudio.currentTime = 0;
      } catch {
        // ignore
      }
      this.activeHtmlAudio = null;
    }
    this.activePriority = 0;
  }

  stopAll(): void {
    if (this.pendingTimer !== null) {
      clearTimeout(this.pendingTimer);
      this.pendingTimer = null;
    }
    this.stopActiveOnly();
  }

  resetDedupeSession(): void {
    this.dedupeTokens.clear();
  }

  play(key: VoiceKey, opts: PlayVoiceOptions = {}): void {
    if (typeof window === 'undefined') return;
    this.ensureInit();
    if (!this.enabled || !this.unlocked || this.voiceVolume <= 0 || this.masterVolume <= 0) {
      return;
    }

    if (opts.dedupeToken) {
      if (this.dedupeTokens.has(opts.dedupeToken)) return;
      this.dedupeTokens.add(opts.dedupeToken);
    }

    const asset = VOICE_ASSETS[key];
    const priority = opts.priority ?? asset.priority;
    const cooldownMs = opts.cooldownMs ?? 650;
    const now = performance.now();
    const prevPlayed = this.lastPlayedAt.get(key) ?? 0;
    if (now - prevPlayed < cooldownMs) return;

    const triggerNow = () => {
      this.pendingTimer = null;
      if (!this.enabled || this.voiceVolume <= 0 || this.masterVolume <= 0) return;

      // Priority & overlap guard
      if ((this.activeSource || this.activeHtmlAudio) && priority < this.activePriority) {
        return;
      }
      if (this.activeSource || this.activeHtmlAudio) {
        this.stopActiveOnly();
      }

      this.lastPlayedAt.set(key, performance.now());
      this.activePriority = priority;
      const gainLevel = Math.max(0, Math.min(1, this.masterVolume * this.voiceVolume * asset.gain));

      const cached = this.bufferCache.get(key);
      if (cached) {
        this.playWebAudioBuffer(cached, gainLevel);
        return;
      }

      // Async decode if not yet cached; falls back cleanly to HTMLAudio if needed
      void this.fetchAndDecode(key).then((decoded) => {
        if (!this.enabled || this.voiceVolume <= 0 || this.masterVolume <= 0) return;
        if ((this.activeSource || this.activeHtmlAudio) && priority < this.activePriority) return;
        if (decoded) {
          this.stopActiveOnly();
          this.activePriority = priority;
          this.playWebAudioBuffer(decoded, gainLevel);
        } else {
          this.playHtmlFallback(asset.src, gainLevel, priority);
        }
      });
    };

    if (this.pendingTimer !== null) {
      clearTimeout(this.pendingTimer);
      this.pendingTimer = null;
    }

    const delayMs = opts.delayMs ?? 0;
    if (delayMs > 0) {
      this.pendingTimer = setTimeout(triggerNow, delayMs);
    } else {
      triggerNow();
    }
  }

  private playWebAudioBuffer(buffer: AudioBuffer, gainLevel: number): void {
    try {
      const ctx = context();
      if (ctx.state === 'suspended' || (ctx.state as string) === 'interrupted') {
        void ctx.resume().catch(() => undefined);
      }
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      source.buffer = buffer;
      gain.gain.setValueAtTime(gainLevel, ctx.currentTime);
      source.connect(gain);
      gain.connect(ctx.destination);
      source.onended = () => {
        if (this.activeSource === source) {
          this.activeSource = null;
          this.activePriority = 0;
        }
        try {
          source.disconnect();
          gain.disconnect();
        } catch {
          // ignore
        }
      };
      this.activeSource = source;
      bgmManager.duck(Math.max(450, Math.round(buffer.duration * 1000) + 120));
      source.start(0);
    } catch {
      this.activeSource = null;
      this.activePriority = 0;
    }
  }

  private playHtmlFallback(src: string, gainLevel: number, priority: number): void {
    try {
      const audio = new Audio(src);
      audio.volume = gainLevel;
      audio.onended = () => {
        if (this.activeHtmlAudio === audio) {
          this.activeHtmlAudio = null;
          this.activePriority = 0;
        }
      };
      this.activeHtmlAudio = audio;
      this.activePriority = priority;
      bgmManager.duck(950);
      void audio.play().catch(() => {
        if (this.activeHtmlAudio === audio) {
          this.activeHtmlAudio = null;
          this.activePriority = 0;
        }
      });
    } catch {
      this.activeHtmlAudio = null;
      this.activePriority = 0;
    }
  }
}

export const voiceManager = new CoquiVoiceManager();
