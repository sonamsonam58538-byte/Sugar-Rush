// Zero-dependency procedural Web Audio synthesizer for Candy Temple SFX

export class SoundManager {
  private ctx: AudioContext | null = null;
  private muted = false;
  private coinStreak = 0;
  private lastCoinTime = 0;

  constructor(muted = false) {
    this.muted = muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public unlock(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0,
  ): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playCoin(): void {
    const now = performance.now();
    if (now - this.lastCoinTime < 420) {
      this.coinStreak = Math.min(this.coinStreak + 1, 10);
    } else {
      this.coinStreak = 0;
    }
    this.lastCoinTime = now;
    const semitones = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17][this.coinStreak];
    const base = 587.33 * Math.pow(2, semitones / 12); // D5 ascending
    this.tone(base, base * 1.18, 0.12, 'sine', 0.11);
    this.tone(base * 1.5, base * 1.5, 0.09, 'triangle', 0.05, 0.03);
  }

  public playStar(): void {
    this.tone(659.25, 659.25, 0.12, 'triangle', 0.11, 0);
    this.tone(880, 880, 0.14, 'triangle', 0.11, 0.055);
    this.tone(1174.66, 1318.5, 0.22, 'sine', 0.12, 0.11);
  }

  public playJump(isDouble = false): void {
    if (isDouble) {
      this.tone(360, 740, 0.18, 'triangle', 0.12);
      this.tone(520, 980, 0.15, 'sine', 0.07, 0.04);
    } else {
      this.tone(240, 520, 0.16, 'triangle', 0.11);
    }
  }

  public playSlide(): void {
    this.tone(280, 120, 0.16, 'sawtooth', 0.045);
  }

  public playLane(): void {
    this.tone(300, 420, 0.07, 'sine', 0.045);
  }

  public playPowerUp(): void {
    this.tone(440, 440, 0.14, 'triangle', 0.1, 0);
    this.tone(554.37, 554.37, 0.14, 'triangle', 0.1, 0.06);
    this.tone(659.25, 659.25, 0.16, 'triangle', 0.11, 0.12);
    this.tone(880, 987.77, 0.28, 'sine', 0.11, 0.18);
  }

  public playDash(): void {
    this.tone(220, 880, 0.26, 'sawtooth', 0.06);
    this.tone(440, 1180, 0.28, 'triangle', 0.09, 0.04);
  }

  public playShieldBreak(): void {
    this.tone(620, 210, 0.2, 'sawtooth', 0.08);
    this.tone(920, 340, 0.22, 'triangle', 0.08, 0.03);
  }

  public playStumble(): void {
    this.tone(180, 75, 0.22, 'square', 0.07);
  }

  public playGameOver(): void {
    this.tone(392, 349.23, 0.18, 'triangle', 0.11, 0);
    this.tone(329.63, 293.66, 0.2, 'triangle', 0.11, 0.16);
    this.tone(246.94, 196, 0.36, 'triangle', 0.11, 0.34);
  }

  public playPurchase(): void {
    this.tone(523.25, 523.25, 0.1, 'sine', 0.1, 0);
    this.tone(659.25, 659.25, 0.1, 'sine', 0.1, 0.06);
    this.tone(783.99, 1046.5, 0.22, 'triangle', 0.11, 0.12);
  }

  public playRevive(): void {
    this.tone(392, 523.25, 0.16, 'triangle', 0.1, 0);
    this.tone(523.25, 783.99, 0.26, 'sine', 0.12, 0.1);
  }

  public playCloseCall(): void {
    this.tone(740, 1040, 0.1, 'sine', 0.06);
  }
}
