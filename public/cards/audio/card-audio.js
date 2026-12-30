/**
 * Lightweight zero-dependency procedural cardstock & velvet sound engine
 * using Web Audio API (no external audio files required).
 * Unlocks automatically on the first user touch/click (iOS Safari compatible).
 */

export class CardAudioEngine {
  constructor() {
    this.ctx = null;
    this.noiseBuffer = null;
    this.enabled = true;
    this.lastScrubSoundTs = 0;
  }

  isSupported() {
    return typeof window !== 'undefined' && Boolean(window.AudioContext || window.webkitAudioContext);
  }

  unlock() {
    if (!this.enabled || !this.isSupported()) return false;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this._buildNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx.state === 'running';
  }

  setEnabled(on) {
    this.enabled = Boolean(on);
    if (this.enabled) {
      this.unlock();
    }
  }

  toggle() {
    this.setEnabled(!this.enabled);
    return this.enabled;
  }

  _buildNoiseBuffer() {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * 0.6);
    const buf = this.ctx.createBuffer(1, length, sampleRate);
    const data = buf.getChannelData(0);
    // Slightly warm pink-ish paper noise
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.25) * 1.4));
    }
    this.noiseBuffer = buf;
  }

  _playFilteredNoise({
    when = 0,
    duration = 0.06,
    freqStart = 1800,
    freqEnd = 1200,
    q = 1.6,
    gain = 0.09,
    filterType = 'bandpass',
  }) {
    if (!this.enabled || !this.ctx || !this.noiseBuffer) return;
    const t0 = this.ctx.currentTime + when;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const offset = Math.random() * Math.max(0.01, this.noiseBuffer.duration - duration - 0.02);

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(q, t0);
    filter.frequency.setValueAtTime(freqStart, t0);
    if (freqEnd !== freqStart) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(80, freqEnd), t0 + duration);
    }

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(gain, t0 + Math.min(0.008, duration * 0.25));
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    src.connect(filter);
    filter.connect(env);
    env.connect(this.ctx.destination);
    src.start(t0, offset, duration + 0.01);
  }

  _playSoftThud({ when = 0, freq = 140, gain = 0.06, duration = 0.065 }) {
    if (!this.enabled || !this.ctx) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    osc.frequency.exponentialRampToValueAtTime(52, t0 + duration);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(gain, t0 + 0.005);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    osc.connect(env);
    env.connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.01);
  }

  // Wooden drawer sliding open/shut, ending in a soft thunk
  playDrawer(open = true) {
    this._playFilteredNoise({ duration: 0.42, freqStart: open ? 520 : 700, freqEnd: open ? 260 : 380, q: 0.9, gain: 0.07, filterType: 'lowpass' });
    this._playSoftThud({ when: 0.4, freq: 120, gain: 0.11, duration: 0.11 });
    this._playFilteredNoise({ when: 0.4, duration: 0.05, freqStart: 900, freqEnd: 600, q: 1.2, gain: 0.05 });
  }

  // A wooden box (or deck) set down on the cloth / picked up
  playWoodSet(heavy = true) {
    this._playSoftThud({ freq: heavy ? 95 : 150, gain: heavy ? 0.13 : 0.07, duration: heavy ? 0.13 : 0.07 });
    this._playFilteredNoise({ duration: 0.06, freqStart: 1100, freqEnd: 700, q: 1.4, gain: heavy ? 0.06 : 0.04 });
  }

  // Brass cash coins striking one another: two thin ringing partials
  playCoin(level = 1, when = 0) {
    if (!this.unlock()) return;
    const t0 = this.ctx.currentTime + when;
    const base = 2300 + Math.random() * 700;
    for (const [ratio, gain, length] of [[1, 0.05, 0.16], [2.76, 0.03, 0.09]]) {
      const osc = this.ctx.createOscillator(), env = this.ctx.createGain();
      osc.frequency.setValueAtTime(base * ratio, t0);
      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(gain * level, t0 + 0.003);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + length);
      osc.connect(env); env.connect(this.ctx.destination);
      osc.start(t0); osc.stop(t0 + length + 0.01);
    }
  }

  // Two quick knocks on a box lid
  playKnock() {
    this._playSoftThud({ freq: 210, gain: 0.12, duration: 0.07 });
    this._playSoftThud({ when: 0.16, freq: 200, gain: 0.11, duration: 0.07 });
  }

  playCardSlide(intensity = 0.6) {
    if (!this.unlock()) return;
    const g = 0.05 + intensity * 0.05;
    this._playFilteredNoise({
      duration: 0.075,
      freqStart: 2200,
      freqEnd: 1150,
      q: 1.4,
      gain: g,
    });
  }

  playCardFlip() {
    if (!this.unlock()) return;
    this._playFilteredNoise({
      duration: 0.065,
      freqStart: 1400,
      freqEnd: 2900,
      q: 1.8,
      gain: 0.085,
    });
    this._playFilteredNoise({
      when: 0.045,
      duration: 0.045,
      freqStart: 2400,
      freqEnd: 900,
      q: 1.2,
      gain: 0.055,
    });
  }

  playCardThrow() {
    if (!this.unlock()) return;
    this._playFilteredNoise({
      duration: 0.09,
      freqStart: 2800,
      freqEnd: 1200,
      q: 1.5,
      gain: 0.1,
    });
  }

  playCardLand(soft = false) {
    if (!this.unlock()) return;
    this._playSoftThud({
      freq: soft ? 125 : 155,
      gain: soft ? 0.045 : 0.065,
      duration: 0.06,
    });
    this._playFilteredNoise({
      duration: 0.04,
      freqStart: 1200,
      freqEnd: 650,
      q: 1.1,
      gain: soft ? 0.035 : 0.055,
    });
  }

  playDeckPickOrSet(pickingUp = true) {
    if (!this.unlock()) return;
    if (pickingUp) {
      this._playFilteredNoise({
        duration: 0.08,
        freqStart: 1100,
        freqEnd: 1900,
        q: 1.3,
        gain: 0.07,
      });
    } else {
      this._playSoftThud({ freq: 110, gain: 0.08, duration: 0.085 });
      this._playFilteredNoise({
        duration: 0.06,
        freqStart: 950,
        freqEnd: 500,
        q: 1.1,
        gain: 0.055,
      });
    }
  }

  playCut(isRejoin = false) {
    if (!this.unlock()) return;
    this._playFilteredNoise({
      duration: 0.085,
      freqStart: isRejoin ? 1500 : 2100,
      freqEnd: 950,
      q: 1.4,
      gain: 0.08,
    });
    if (isRejoin) {
      this._playSoftThud({ when: 0.06, freq: 118, gain: 0.075, duration: 0.07 });
    }
  }

  playFanSweep(opening = true) {
    if (!this.unlock()) return;
    const steps = 7;
    for (let i = 0; i < steps; i++) {
      this._playFilteredNoise({
        when: i * 0.032,
        duration: 0.045,
        freqStart: opening ? 1500 + i * 160 : 2500 - i * 150,
        freqEnd: 1100,
        q: 1.8,
        gain: 0.042,
      });
    }
  }

  playShuffleScrub(energy = 0.4) {
    if (!this.enabled || !this.ctx) return;
    const now = performance.now();
    const minInterval = Math.max(55, 165 - energy * 105);
    if (now - this.lastScrubSoundTs < minInterval) return;
    this.lastScrubSoundTs = now;
    if (!this.unlock()) return;
    this._playFilteredNoise({
      duration: 0.042,
      freqStart: 1500 + energy * 1200 + (Math.random() - 0.5) * 300,
      freqEnd: 950,
      q: 1.9,
      gain: 0.032 + energy * 0.045,
    });
  }

  playGentleShuffleBurst() {
    if (!this.unlock()) return;
    for (let i = 0; i < 6; i++) {
      this._playFilteredNoise({
        when: 0.14 + i * 0.055,
        duration: 0.045,
        freqStart: 1700 + (i % 2) * 380,
        freqEnd: 1050,
        q: 1.8,
        gain: 0.052,
      });
    }
    this._playSoftThud({ when: 0.54, freq: 112, gain: 0.055, duration: 0.065 });
  }

  /**
   * Timed 2-part Bridge Shuffle foley synced to the 1.65s visual animation:
   * - Riffle zipper clicks (~0.30s .. 0.72s)
   * - Rapid arched waterfall cascade (~1.05s .. 1.48s)
   */
  playBridgeShuffle() {
    if (!this.unlock()) return;
    // Part 1: Crisp zipper riffle clicks
    const riffleCount = 14;
    for (let i = 0; i < riffleCount; i++) {
      const t = 0.30 + (i / riffleCount) * 0.40;
      this._playFilteredNoise({
        when: t,
        duration: 0.026,
        freqStart: 2200 + (i % 3) * 280,
        freqEnd: 1300,
        q: 2.2,
        gain: 0.058,
      });
    }
    // Part 2: Silky rapid waterfall bridge cascade!
    const cascadeCount = 18;
    for (let i = 0; i < cascadeCount; i++) {
      const t = 1.04 + (i / cascadeCount) * 0.40;
      this._playFilteredNoise({
        when: t,
        duration: 0.024,
        freqStart: 2600 - i * 45,
        freqEnd: 1200,
        q: 2.4,
        gain: 0.065,
      });
    }
    this._playSoftThud({ when: 1.48, freq: 115, gain: 0.065, duration: 0.075 });
  }

  /** Crisp stone-on-stone clack inside the leather pouch while gathering a handful. */
  playStoneClick(pitchScale = 1) {
    if (!this.unlock()) return;
    const base = (1380 + Math.random() * 480) * Math.max(0.75, Math.min(1.4, pitchScale));
    this._playFilteredNoise({
      duration: 0.022,
      freqStart: base,
      freqEnd: base * 0.62,
      q: 5.5,
      gain: 0.075,
    });
    this._playSoftThud({ freq: 240 + Math.random() * 65, gain: 0.04, duration: 0.032 });
  }

  /** Weighted stone landing softly on linen cloth (softer on secondary micro-bounce). */
  playStoneLand(soft = false) {
    if (!this.unlock()) return;
    this._playSoftThud({
      freq: (soft ? 132 : 162) + Math.random() * 28,
      gain: soft ? 0.038 : 0.088,
      duration: soft ? 0.042 : 0.068,
    });
    this._playFilteredNoise({
      duration: soft ? 0.024 : 0.036,
      freqStart: (soft ? 1050 : 1420) + Math.random() * 260,
      freqEnd: 520,
      q: 2.6,
      gain: soft ? 0.024 : 0.056,
    });
  }

  /** Soft weighted leather/suede thud when setting the moved rune pouch down on the table. */
  playBagSet() {
    if (!this.unlock()) return;
    this._playSoftThud({ freq: 102, gain: 0.095, duration: 0.095 });
    this._playFilteredNoise({
      duration: 0.065,
      freqStart: 780,
      freqEnd: 380,
      q: 0.9,
      gain: 0.045,
      filterType: 'lowpass',
    });
  }
}
