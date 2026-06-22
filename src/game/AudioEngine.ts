import { AsteroidSize, UFOSize } from '../types/game.ts';

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private thrustNode: OscillatorNode | null = null;
  private thrustGain: GainNode | null = null;
  private ufoNode: OscillatorNode | null = null;
  private ufoGain: GainNode | null = null;
  private muted: boolean = false;
  private initialized: boolean = false;

  init(): void {
    if (this.initialized) return;
    try {
      this.ctx = new AudioContext();
      this.initialized = true;
    } catch {
      // AudioContext not available
    }
  }

  get isMuted(): boolean {
    return this.muted;
  }

  toggleMute(): void {
    this.muted = !this.muted;
    if (this.muted) {
      this.stopThrust();
      this.stopUFO();
    }
  }

  private getCtx(): AudioContext | null {
    if (this.muted || !this.ctx) return null;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => null);
    }
    return this.ctx;
  }

  private scheduleEnvelope(gain: GainNode, ctx: AudioContext, attackMs: number, decayMs: number, peakGain: number): void {
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + attackMs / 1000);
    gain.gain.linearRampToValueAtTime(0, now + (attackMs + decayMs) / 1000);
  }

  playShoot(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = 'square';
    osc.frequency.setValueAtTime(900, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + 0.12);
    this.scheduleEnvelope(gain, ctx, 5, 120, 0.12);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.14);
  }

  playExplosion(size: AsteroidSize): void {
    const ctx = this.getCtx();
    if (!ctx) return;

    const durationMs = size === AsteroidSize.LARGE ? 700 : size === AsteroidSize.MEDIUM ? 450 : 250;
    const bufferSize = Math.floor(ctx.sampleRate * (durationMs / 1000));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1);
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const bpf = ctx.createBiquadFilter();
    bpf.type = 'bandpass';
    bpf.frequency.value = size === AsteroidSize.LARGE ? 150 : size === AsteroidSize.MEDIUM ? 250 : 400;
    bpf.Q.value = 0.8;

    const gain = ctx.createGain();
    const peak = size === AsteroidSize.LARGE ? 0.5 : size === AsteroidSize.MEDIUM ? 0.35 : 0.22;
    this.scheduleEnvelope(gain, ctx, 10, durationMs - 10, peak);

    src.connect(bpf);
    bpf.connect(gain);
    gain.connect(ctx.destination);
    src.start(ctx.currentTime);
    src.stop(ctx.currentTime + durationMs / 1000);
  }

  playUFOExplosion(): void {
    const ctx = this.getCtx();
    if (!ctx) return;

    const bufferSize = Math.floor(ctx.sampleRate * 0.8);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1);
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const gain = ctx.createGain();
    this.scheduleEnvelope(gain, ctx, 10, 790, 0.4);
    src.connect(gain);
    gain.connect(ctx.destination);
    src.start(ctx.currentTime);
    src.stop(ctx.currentTime + 0.85);
  }

  startThrust(): void {
    const ctx = this.getCtx();
    if (!ctx || this.thrustNode) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.value = 55 + Math.random() * 15;
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.06, ctx.currentTime + 0.05);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();

    this.thrustNode = osc;
    this.thrustGain = gain;
  }

  stopThrust(): void {
    if (!this.thrustNode || !this.thrustGain || !this.ctx) return;
    const ctx = this.ctx;
    this.thrustGain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.08);
    const node = this.thrustNode;
    setTimeout(() => {
      try { node.stop(); } catch { /* already stopped */ }
    }, 100);
    this.thrustNode = null;
    this.thrustGain = null;
  }

  startUFO(size: UFOSize): void {
    const ctx = this.getCtx();
    if (!ctx || this.ufoNode) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    const baseFreq = size === UFOSize.LARGE ? 220 : 440;
    osc.frequency.setValueAtTime(baseFreq, ctx.currentTime);

    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.07, ctx.currentTime + 0.1);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();

    this.ufoNode = osc;
    this.ufoGain = gain;
  }

  stopUFO(): void {
    if (!this.ufoNode || !this.ufoGain || !this.ctx) return;
    const ctx = this.ctx;
    this.ufoGain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.1);
    const node = this.ufoNode;
    setTimeout(() => {
      try { node.stop(); } catch { /* already stopped */ }
    }, 120);
    this.ufoNode = null;
    this.ufoGain = null;
  }

  playPowerUp(): void {
    const ctx = this.getCtx();
    if (!ctx) return;

    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const startTime = ctx.currentTime + i * 0.08;
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(0.1, startTime + 0.02);
      gain.gain.linearRampToValueAtTime(0, startTime + 0.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + 0.12);
    });
  }

  playExtraLife(): void {
    const ctx = this.getCtx();
    if (!ctx) return;

    const notes = [523, 659, 784, 1047, 1319];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const startTime = ctx.currentTime + i * 0.07;
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(0.12, startTime + 0.02);
      gain.gain.linearRampToValueAtTime(0, startTime + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + 0.14);
    });
  }

  playLifeLost(): void {
    const ctx = this.getCtx();
    if (!ctx) return;

    const notes = [440, 370, 311, 262];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      const startTime = ctx.currentTime + i * 0.1;
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(0.15, startTime + 0.02);
      gain.gain.linearRampToValueAtTime(0, startTime + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + 0.16);
    });
  }

  playLevelUp(): void {
    const ctx = this.getCtx();
    if (!ctx) return;

    const melody = [523, 659, 784, 1047, 784, 1047, 1319];
    melody.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const startTime = ctx.currentTime + i * 0.09;
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(0.09, startTime + 0.02);
      gain.gain.linearRampToValueAtTime(0, startTime + 0.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + 0.12);
    });
  }

  playUFOShoot(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(600, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.15);
    this.scheduleEnvelope(gain, ctx, 5, 150, 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.17);
  }
}
