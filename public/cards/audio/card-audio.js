/**
 * Lightweight zero-dependency procedural cardstock & velvet sound engine
 * using Web Audio API (no external audio files required).
 * Unlocks automatically on the first user touch/click (iOS Safari compatible).
 */

export class CardAudioEngine {
  constructor() {
    this.ctx = null;
    this.noiseBuffer = null;
    this.impactBuffer = null;
    this._stoneVoices = 0;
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
      this._buildImpactBuffer();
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

  /** Dry 65ms white-noise collision transient (dice in cupped hands / ice in a drink mixer). */
  _buildImpactBuffer() {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * 0.065));
    const buf = this.ctx.createBuffer(1, length, sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 3.4);
    }
    this.impactBuffer = buf;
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

  // A small handbell, very soft: three strikes, each with a higher partial that dies first
  playBell() {
    if (!this.unlock()) return;
    [0, 0.17, 0.33].forEach((when, i) => {
      const t0 = this.ctx.currentTime + when;
      for (const [freq, gain, length] of [[2093, 0.022, 0.55], [2093 * 2.41, 0.008, 0.25]]) {
        const osc = this.ctx.createOscillator(), env = this.ctx.createGain();
        osc.frequency.setValueAtTime(freq * (i === 1 ? 0.996 : 1), t0);
        env.gain.setValueAtTime(0.0001, t0);
        env.gain.linearRampToValueAtTime(gain * (i === 2 ? 0.8 : 1), t0 + 0.004);
        env.gain.exponentialRampToValueAtTime(0.0001, t0 + length);
        osc.connect(env); env.connect(this.ctx.destination);
        osc.start(t0); osc.stop(t0 + length + 0.01);
      }
    });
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

  /**
   * Dry unpitched noise-impulse tile/stone clack modeled on dice collision synthesis:
   * crisp hard transient + edge snap + tiny buried body knock (zero high whistling tones).
   */
  _playTileClack({ when = 0, strength = 0.75, surface = 'bag' }) {
    if (!this.enabled || !this.ctx) return;
    if (!this.impactBuffer) this._buildImpactBuffer();
    if (this._stoneVoices >= 14) return;
    this._stoneVoices += 1;
    setTimeout(() => { this._stoneVoices = Math.max(0, this._stoneVoices - 1); }, 90);

    const v = Math.max(0.08, Math.min(1.0, strength));
    const t0 = this.ctx.currentTime + Math.max(0, when);
    const isMat = surface === 'mat';

    // 1. Primary hard clack bandpass transient (randomized playback rate for organic tile variety)
    const src = this.ctx.createBufferSource();
    src.buffer = this.impactBuffer;
    src.playbackRate.setValueAtTime(0.80 + Math.random() * 0.45, t0);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(isMat ? 900 + Math.random() * 750 : 1350 + Math.random() * 1200, t0);
    bp.Q.setValueAtTime(isMat ? 2.6 + Math.random() * 1.0 : 3.0 + Math.random() * 1.4, t0);
    const dur1 = isMat ? 0.042 + Math.random() * 0.020 : 0.032 + Math.random() * 0.016;
    const g1 = this.ctx.createGain();
    g1.gain.setValueAtTime((isMat ? 0.34 : 0.30) * v, t0);
    g1.gain.exponentialRampToValueAtTime(0.0008, t0 + dur1);
    src.connect(bp);
    bp.connect(g1);
    g1.connect(this.ctx.destination);
    src.start(t0);
    src.stop(t0 + Math.max(0.068, dur1 + 0.01));

    // 2. Crisp hard-edge click (pure short white-noise impulse, NOT a tone)
    const clickSrc = this.ctx.createBufferSource();
    clickSrc.buffer = this.impactBuffer;
    clickSrc.playbackRate.setValueAtTime(0.95 + Math.random() * 0.35, t0);
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(isMat ? 2200 + Math.random() * 1200 : 3000 + Math.random() * 1500, t0);
    hp.Q.setValueAtTime(2.2, t0);
    const dur2 = isMat ? 0.015 + Math.random() * 0.007 : 0.012 + Math.random() * 0.006;
    const g2 = this.ctx.createGain();
    g2.gain.setValueAtTime((isMat ? 0.11 : 0.13) * v, t0);
    g2.gain.exponentialRampToValueAtTime(0.0008, t0 + dur2);
    clickSrc.connect(hp);
    hp.connect(g2);
    g2.connect(this.ctx.destination);
    clickSrc.start(t0);
    clickSrc.stop(t0 + 0.045);

    if (isMat) {
      // 3. Warm table-wood knock
      this._playSoftThud({ when: Math.max(0, when), freq: 155 + Math.random() * 55, gain: 0.065 * v, duration: 0.034 });
    } else {
      // 3. Ultra-subtle buried hard-body knock (constant freq, no pitch slide, gives dense physical hardness)
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(780 + Math.random() * 600, t0);
      const og = this.ctx.createGain();
      og.gain.setValueAtTime(0.022 * v, t0);
      og.gain.exponentialRampToValueAtTime(0.0006, t0 + 0.016);
      osc.connect(og);
      og.connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.022);
    }
  }

  /** Crisp dry stone-on-stone clack inside the leather pouch. */
  playStoneClick(_pitchScale = 1, when = 0) {
    if (!this.unlock()) return;
    this._playTileClack({ when, strength: 0.68, surface: 'bag' });
    if (Math.random() < 0.72) {
      this._playTileClack({ when: Math.max(0, when) + 0.020 + Math.random() * 0.014, strength: 0.28, surface: 'bag' });
    }
  }

  /** Chaotic staggered cluster of dry tile clacks + soft leather swish (like dice shook in hands). */
  playStoneRattle(intensity = 0.75, count = 4) {
    if (!this.unlock()) return;
    const clampedInt = Math.max(0.25, Math.min(1, intensity));
    const n = Math.max(2, Math.min(6, Math.round(count)));
    let t = 0;
    for (let i = 0; i < n; i++) {
      const hitStrength = (0.38 + Math.random() * 0.62) * clampedInt;
      this._playTileClack({ when: t, strength: hitStrength, surface: 'bag' });
      t += 0.012 + Math.random() * 0.030;
    }
    this._playFilteredNoise({
      duration: 0.065,
      freqStart: 580,
      freqEnd: 340,
      q: 0.9,
      gain: 0.026 * clampedInt,
      filterType: 'lowpass',
    });
  }

  /** Velocity-reactive chaotic tile clacking while shaking the pouch (ice-in-shaker / dice-in-hands feel). */
  playBagShake(intensity = 0.5) {
    if (!this.enabled || !this.unlock()) return;
    const now = performance.now();
    if (now - (this.lastBagShakeTs || 0) < 58) return;
    this.lastBagShakeTs = now;
    const k = Math.max(0.2, Math.min(1, intensity));
    const hits = k > 0.68 ? 3 : k > 0.36 ? 2 : 1;
    let t = 0;
    for (let i = 0; i < hits; i++) {
      this._playTileClack({ when: t, strength: (0.28 + Math.random() * 0.67) * (0.48 + k * 0.52), surface: 'bag' });
      t += 0.010 + Math.random() * 0.016;
    }
    if (k > 0.55) {
      this._playFilteredNoise({
        duration: 0.055,
        freqStart: 560,
        freqEnd: 330,
        q: 0.9,
        gain: 0.022 * k,
        filterType: 'lowpass',
      });
    }
  }

  /** Weighted dry tile landing on the mat/table (like dice rolling flat onto wood/felt). */
  playStoneLand(soft = false) {
    if (!this.unlock()) return;
    if (soft) {
      this._playTileClack({ strength: 0.40, surface: 'mat' });
    } else {
      this._playTileClack({ strength: 0.92, surface: 'mat' });
      if (Math.random() < 0.65) {
        this._playTileClack({ when: 0.018 + Math.random() * 0.016, strength: 0.34, surface: 'mat' });
      }
    }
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
