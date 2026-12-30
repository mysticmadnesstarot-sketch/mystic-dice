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

  /** Paired inharmonic high triangle/sine mineral partials + crisp contact click (basalt/slate stone tile). */
  _playStoneTone({ when = 0, freq = 2600, gain = 0.08, decay = 0.026 }) {
    if (!this.enabled || !this.ctx) return;
    const t0 = this.ctx.currentTime + Math.max(0, when);
    const f1 = Math.max(1500, Math.min(5400, freq));
    const f2 = f1 * (1.37 + Math.random() * 0.24);
    const d1 = Math.max(0.016, Math.min(0.042, decay));
    const d2 = d1 * 0.72;

    for (const [f, type, gScale, d] of [
      [f1, 'triangle', 0.85, d1],
      [f2, 'sine', 0.62, d2],
    ]) {
      const osc = this.ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(f, t0);
      osc.frequency.exponentialRampToValueAtTime(f * 0.94, t0 + d);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(gain * gScale, t0 + 0.0018);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + d);

      osc.connect(env);
      env.connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + d + 0.008);
    }

    // Tight ~7ms high-Q mineral contact snap
    this._playFilteredNoise({
      when: Math.max(0, when),
      duration: 0.008,
      freqStart: Math.min(5600, 3400 + Math.random() * 2000),
      freqEnd: 2400 + Math.random() * 700,
      q: 6.5,
      gain: gain * 0.9,
    });
  }

  /** Crisp stone-on-stone clink inside the leather pouch while gathering a handful. */
  playStoneClick(pitchScale = 1, when = 0) {
    if (!this.unlock()) return;
    const scale = Math.max(0.75, Math.min(1.45, pitchScale));
    const base = (2100 + Math.random() * 1950) * scale;
    this._playStoneTone({
      when,
      freq: base,
      gain: 0.068 + Math.random() * 0.018,
      decay: 0.018 + Math.random() * 0.015,
    });
    this._playSoftThud({
      when,
      freq: 290 + Math.random() * 80,
      gain: 0.022,
      duration: 0.024,
    });
  }

  /** Tight staggered cluster of crisp stone-tile clinks (grabbing, casting, sweeping back). */
  playStoneRattle(intensity = 0.75, count = 3) {
    if (!this.unlock()) return;
    const clampedInt = Math.max(0.25, Math.min(1, intensity));
    const n = Math.max(1, Math.min(6, Math.round(count)));
    let t = 0;
    for (let i = 0; i < n; i++) {
      const freq = 1950 + Math.random() * 2950;
      this._playStoneTone({
        when: t,
        freq,
        gain: (0.048 + Math.random() * 0.026) * clampedInt * (i === 0 ? 1 : 0.86),
        decay: 0.016 + Math.random() * 0.019,
      });
      t += 0.022 + Math.random() * 0.036;
    }
  }

  /** Velocity-reactive stone clinking while dragging/shaking the leather pouch (cooldown >= 80ms). */
  playBagShake(intensity = 0.5) {
    if (!this.enabled || !this.unlock()) return;
    const now = performance.now();
    if (now - (this.lastBagShakeTs || 0) < 82) return;
    this.lastBagShakeTs = now;
    const k = Math.max(0.2, Math.min(1, intensity));
    const hits = k > 0.62 ? 2 : 1;
    this.playStoneRattle(0.45 + k * 0.5, hits);
  }

  /** Crisp mineral clack paired with damped linen thud (softer on secondary micro-bounce). */
  playStoneLand(soft = false) {
    if (!this.unlock()) return;
    this._playSoftThud({
      freq: (soft ? 148 : 158) + Math.random() * 22,
      gain: soft ? 0.032 : 0.078,
      duration: soft ? 0.036 : 0.058,
    });
    this._playStoneTone({
      freq: (soft ? 2250 : 2100) + Math.random() * (soft ? 950 : 1600),
      gain: soft ? 0.032 : 0.068,
      decay: soft ? 0.016 : 0.025,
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
