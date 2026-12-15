import type { SoundEvent } from './types';

/**
 * Ultra-light procedural 8-bit Web Audio API synthesizer.
 * Zero external audio downloads; lazily initialized on user gesture and cleanly closed on dispose.
 */
export class ChiptuneSynth {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private volume = 0.25;

  setConfig(enabled: boolean, volumePercent: number) {
    this.enabled = enabled;
    const clamped = Math.max(0, Math.min(100, volumePercent));
    this.volume = (clamped / 100) * 0.35;
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled || this.volume <= 0.001) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    type: OscillatorType = 'square',
    delaySec = 0,
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + durationSec);
    }
    gain.gain.setValueAtTime(this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.01);
  }

  play(event: SoundEvent) {
    if (!this.enabled || this.volume <= 0.001) return;
    switch (event) {
      case 'coin':
        this.tone(880, 1320, 0.09, 'square', 0);
        this.tone(1320, 1760, 0.12, 'square', 0.06);
        break;
      case 'shoot':
        this.tone(920, 260, 0.07, 'square');
        break;
      case 'hit':
        this.tone(240, 110, 0.09, 'sawtooth');
        break;
      case 'explosion':
        this.tone(180, 48, 0.22, 'sawtooth');
        this.tone(130, 42, 0.18, 'triangle', 0.04);
        break;
      case 'jump':
        this.tone(320, 680, 0.11, 'square');
        break;
      case 'dash':
        this.tone(420, 980, 0.08, 'triangle');
        break;
      case 'powerup':
        this.tone(523, 659, 0.08, 'square', 0);
        this.tone(659, 784, 0.08, 'square', 0.07);
        this.tone(784, 1046, 0.14, 'square', 0.14);
        break;
      case 'lineclear':
        this.tone(587, 880, 0.1, 'square', 0);
        this.tone(880, 1175, 0.14, 'square', 0.08);
        break;
      case 'levelup':
        this.tone(440, 554, 0.09, 'square', 0);
        this.tone(554, 659, 0.09, 'square', 0.09);
        this.tone(659, 880, 0.18, 'square', 0.18);
        break;
      case 'gameover':
        this.tone(392, 311, 0.15, 'sawtooth', 0);
        this.tone(311, 247, 0.15, 'sawtooth', 0.14);
        this.tone(247, 164, 0.28, 'sawtooth', 0.28);
        break;
      case 'blip':
        this.tone(640, 740, 0.04, 'square');
        break;
    }
  }

  dispose() {
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
