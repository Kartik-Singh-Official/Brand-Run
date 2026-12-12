// Lightweight Web Audio API micro-synth + tactile haptics (zero external MP3 downloads)

class RetroAudioSynth {
  private ctx: AudioContext | null = null;
  private muted = false;

  unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    durationMs: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.08
  ): void {
    if (this.muted || typeof window === 'undefined') return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + durationMs / 1000);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationMs / 1000);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + durationMs / 1000 + 0.02);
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

  playSwitchLane(): void {
    this.tone(360, 520, 65, 'triangle', 0.05);
    this.vibrate(8);
  }

  playBulletTimeEnter(): void {
    this.tone(580, 290, 140, 'sine', 0.055);
  }

  playCountdownTick(): void {
    this.tone(880, 660, 42, 'sine', 0.04);
    this.vibrate(5);
  }

  playCorrect(): void {
    this.tone(523.25, 659.25, 95, 'triangle', 0.09);
    setTimeout(() => this.tone(659.25, 1046.5, 140, 'triangle', 0.09), 75);
    this.vibrate([12, 24, 16]);
  }

  playWrong(): void {
    this.tone(210, 95, 180, 'sawtooth', 0.075);
    this.vibrate([30, 20, 40]);
  }

  playFinish(score: number): void {
    if (score >= 3) {
      this.tone(523.25, 659.25, 90, 'triangle', 0.08);
      setTimeout(() => this.tone(659.25, 783.99, 95, 'triangle', 0.08), 90);
      setTimeout(() => this.tone(783.99, 1046.5, 190, 'triangle', 0.09), 185);
    } else {
      this.tone(340, 240, 140, 'triangle', 0.07);
      setTimeout(() => this.tone(240, 175, 220, 'triangle', 0.07), 130);
    }
  }
}

export const audioSynth = new RetroAudioSynth();
