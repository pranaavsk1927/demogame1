// Zero-dependency procedural Web Audio API sound engine for optical lab feedback.

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.muted = false;
    this.lastTickMs = 0;
    this.lastLockBucket = -1;
  }

  ensureContext() {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.24;
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.24, this.ctx.currentTime, 0.02);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  isMuted() {
    return this.muted;
  }

  playTone(freq, durationSec, options = {}) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const {
      type = 'sine',
      gain = 0.25,
      endFreq = null,
      delaySec = 0,
      attackSec = 0.008,
    } = options;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + durationSec);
    }

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gain, now + attackSec);
    env.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  playDialTick(angleDeg = 0) {
    const nowMs = performance.now();
    if (nowMs - this.lastTickMs < 46) return;
    this.lastTickMs = nowMs;

    const normalized = ((angleDeg % 180) + 180) % 180;
    const pitch = 540 + normalized * 1.6;
    this.playTone(pitch, 0.045, {
      type: 'triangle',
      gain: 0.16,
      endFreq: pitch * 0.72,
      attackSec: 0.003,
    });
  }

  playSelect(locked = false) {
    if (locked) {
      this.playTone(190, 0.09, { type: 'sine', gain: 0.16, endFreq: 130 });
      return;
    }
    this.playTone(680, 0.11, { type: 'sine', gain: 0.18, endFreq: 880 });
  }

  playClick() {
    this.playTone(520, 0.055, { type: 'triangle', gain: 0.14, endFreq: 420, attackSec: 0.004 });
  }

  playLockProgress(progress) {
    if (progress <= 0.02) {
      this.lastLockBucket = -1;
      return;
    }
    const bucket = Math.floor(progress * 4); // Fires at 0%, 25%, 50%, 75%
    if (bucket === this.lastLockBucket || bucket >= 4) return;
    this.lastLockBucket = bucket;

    const freqs = [523.25, 659.25, 783.99, 987.77]; // C5, E5, G5, B5
    this.playTone(freqs[bucket], 0.18, {
      type: 'sine',
      gain: 0.22,
      attackSec: 0.012,
    });
  }

  playWinChord() {
    this.lastLockBucket = -1;
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66]; // Cmaj9 shimmer
    notes.forEach((freq, idx) => {
      this.playTone(freq, 0.72, {
        type: idx < 3 ? 'triangle' : 'sine',
        gain: 0.2,
        delaySec: idx * 0.065,
        attackSec: 0.016,
      });
    });
  }

  playReset() {
    this.lastLockBucket = -1;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const duration = 0.2;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(360, ctx.currentTime + duration);
    filter.Q.value = 1.4;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, ctx.currentTime);
    env.gain.linearRampToValueAtTime(0.22, ctx.currentTime + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

    noise.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);
    noise.start();
  }
}
