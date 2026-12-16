/**
 * Opt-in phone accelerometer / shake input using DeviceMotionEvent.
 * - Never auto-requests permission on load.
 * - Handles iOS 13+ DeviceMotionEvent.requestPermission() inside a user gesture.
 * - Gracefully reports unsupported / denied states and leaves touch/mouse active.
 */

export class MotionShakeController {
  constructor({ onGentleShake, onAggressiveShake, onLiveEnergy, onStatusChange }) {
    this.onGentleShake = onGentleShake;
    this.onAggressiveShake = onAggressiveShake;
    this.onLiveEnergy = onLiveEnergy;
    this.onStatusChange = onStatusChange;

    this.enabled = false;
    this.status = this.isSupported() ? 'idle' : 'unsupported';

    // High-pass gravity estimation fallback when linear acceleration isn't provided
    this.gravity = { x: 0, y: 0, z: 9.81 };
    this.smoothedMag = 0;
    this.peakMag = 0;
    this.shakeStartTs = 0;
    this.lastEventTs = 0;
    this.lastTriggerTs = 0;

    this._boundOnMotion = this._handleDeviceMotion.bind(this);
  }

  isSupported() {
    return typeof window !== 'undefined' && 'DeviceMotionEvent' in window;
  }

  getStatus() {
    return { enabled: this.enabled, status: this.status, supported: this.isSupported() };
  }

  _setStatus(status) {
    this.status = status;
    if (this.onStatusChange) {
      this.onStatusChange(this.getStatus());
    }
  }

  async toggle() {
    if (this.enabled) {
      this.disable();
      return this.getStatus();
    }
    return this.enable();
  }

  async enable() {
    if (!this.isSupported()) {
      this._setStatus('unsupported');
      return this.getStatus();
    }

    try {
      if (
        typeof DeviceMotionEvent !== 'undefined' &&
        typeof DeviceMotionEvent.requestPermission === 'function'
      ) {
        const result = await DeviceMotionEvent.requestPermission();
        if (result !== 'granted') {
          this.enabled = false;
          this._setStatus('denied');
          return this.getStatus();
        }
      }

      window.addEventListener('devicemotion', this._boundOnMotion, { passive: true });
      this.enabled = true;
      this.smoothedMag = 0;
      this.peakMag = 0;
      this._setStatus('active');
    } catch {
      this.enabled = false;
      this._setStatus('denied');
    }
    return this.getStatus();
  }

  disable() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('devicemotion', this._boundOnMotion);
    }
    this.enabled = false;
    this.smoothedMag = 0;
    this.peakMag = 0;
    this._setStatus(this.isSupported() ? 'idle' : 'unsupported');
  }

  _handleDeviceMotion(evt) {
    if (!this.enabled) return;

    let ax = 0;
    let ay = 0;
    let az = 0;

    if (evt.acceleration && evt.acceleration.x !== null) {
      ax = evt.acceleration.x || 0;
      ay = evt.acceleration.y || 0;
      az = evt.acceleration.z || 0;
    } else if (evt.accelerationIncludingGravity && evt.accelerationIncludingGravity.x !== null) {
      const gx = evt.accelerationIncludingGravity.x || 0;
      const gy = evt.accelerationIncludingGravity.y || 0;
      const gz = evt.accelerationIncludingGravity.z || 0;
      const alpha = 0.82;
      this.gravity.x = alpha * this.gravity.x + (1 - alpha) * gx;
      this.gravity.y = alpha * this.gravity.y + (1 - alpha) * gy;
      this.gravity.z = alpha * this.gravity.z + (1 - alpha) * gz;
      ax = gx - this.gravity.x;
      ay = gy - this.gravity.y;
      az = gz - this.gravity.z;
    } else {
      return;
    }

    const now = performance.now();
    const mag = Math.hypot(ax, ay, az);
    this.smoothedMag = this.smoothedMag * 0.65 + mag * 0.35;

    // Normalize live motion energy into 0..1 for visual deck shudder
    const energy = Math.max(0, Math.min(1, (this.smoothedMag - 3.2) / 14.0));
    if (energy > 0.05 && this.onLiveEnergy) {
      this.onLiveEnergy(Math.max(-1, Math.min(1, ax / 10)), energy);
    }

    if (this.smoothedMag > 5.0) {
      if (!this.shakeStartTs) this.shakeStartTs = now;
      this.peakMag = Math.max(this.peakMag, this.smoothedMag);
      this.lastEventTs = now;
    }

    const cooldownOk = now - this.lastTriggerTs > 680;

    // Peak aggressive shake triggers immediately on vigorous bursts
    if (this.peakMag >= 13.5 && cooldownOk) {
      const intensity = Math.max(0.55, Math.min(1, (this.peakMag - 8.5) / 11.5));
      this.lastTriggerTs = now;
      this.peakMag = 0;
      this.shakeStartTs = 0;
      if (this.onAggressiveShake) this.onAggressiveShake(intensity);
      return;
    }

    // Gentle shake settles after brief motion lull
    if (this.shakeStartTs && now - this.lastEventTs > 220 && cooldownOk) {
      if (this.peakMag >= 5.5) {
        this.lastTriggerTs = now;
        if (this.onGentleShake) this.onGentleShake();
      }
      this.peakMag = 0;
      this.shakeStartTs = 0;
    }
  }
}
