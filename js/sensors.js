/**
 * GradeYard Hardware & Browser Sensor Adapters
 * - DeviceOrientationEvent IMU Slope HUD (with synchronous iOS requestPermission())
 * - navigator.geolocation.watchPosition with +/-15 ft accuracy warning
 * - Screen Wake Lock API with visibilitychange auto re-acquire
 * - Off-screen Canvas JPEG compression (max 1600px, 0.75 quality)
 */

import { DEFAULT_EMA_ALPHA, emaSmooth } from './math-engine.js';

const METERS_TO_FEET = 3.28084;
export const GPS_ACCURACY_WARN_FT = 15;

/**
 * IMU Slope Sensor Controller
 */
export class SlopeSensorController {
  constructor(onReading, onStatus) {
    this.onReading = onReading;
    this.onStatus = onStatus;
    this.active = false;
    this.simMode = false;
    this.axis = 'beta'; // 'beta' (portrait edge/pitch) or 'gamma' (landscape/roll)
    this.tareOffsetDeg = 0;
    this.rawDeg = 0;
    this.smoothDeg = null;
    this.alpha = DEFAULT_EMA_ALPHA;
    this._boundHandler = this._handleOrientation.bind(this);
  }

  /**
   * Must be invoked synchronously inside a user click/tap event handler for iOS Safari 14.5+.
   */
  async enable() {
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      this._emitStatus('unsupported', 'Motion sensors unavailable — use Simulator Mode.');
      return false;
    }

    try {
      if (typeof DeviceOrientationEvent.requestPermission === 'function') {
        const permission = await DeviceOrientationEvent.requestPermission();
        if (permission !== 'granted') {
          this._emitStatus('denied', 'Motion permission denied by iOS Safari.');
          return false;
        }
      }
      this.simMode = false;
      this.smoothDeg = null;
      window.addEventListener('deviceorientation', this._boundHandler, true);
      this.active = true;
      this._emitStatus('active', 'Live IMU Sensors Active (EMA α=0.15)');
      return true;
    } catch (err) {
      this._emitStatus('error', `Sensor error: ${err.message || err}`);
      return false;
    }
  }

  disable() {
    window.removeEventListener('deviceorientation', this._boundHandler, true);
    this.active = false;
    this._emitStatus('idle', 'Sensors paused');
  }

  setAxis(axis) {
    this.axis = axis === 'gamma' ? 'gamma' : 'beta';
    this.smoothDeg = null;
  }

  tare() {
    this.tareOffsetDeg = this.rawDeg;
    this.smoothDeg = 0;
    this._emitReading(0, this.rawDeg);
  }

  clearTare() {
    this.tareOffsetDeg = 0;
    this.smoothDeg = null;
  }

  setSimulatedAngle(deg) {
    this.simMode = true;
    this.rawDeg = Number(deg) || 0;
    const relative = this.rawDeg - this.tareOffsetDeg;
    this.smoothDeg = relative;
    this._emitReading(relative, this.rawDeg);
  }

  _handleOrientation(event) {
    if (this.simMode) return;
    const val = this.axis === 'gamma' ? event.gamma : event.beta;
    if (val === null || val === undefined || Number.isNaN(val)) return;

    this.rawDeg = val;
    const relative = val - this.tareOffsetDeg;
    this.smoothDeg = emaSmooth(relative, this.smoothDeg, this.alpha);
    this._emitReading(this.smoothDeg, this.rawDeg);
  }

  _emitReading(smoothDeg, rawDeg) {
    if (typeof this.onReading === 'function') {
      this.onReading({
        smoothDeg,
        rawDeg,
        tareOffsetDeg: this.tareOffsetDeg,
        simMode: this.simMode
      });
    }
  }

  _emitStatus(state, message) {
    if (typeof this.onStatus === 'function') {
      this.onStatus({ state, message });
    }
  }
}

/**
 * Geolocation One-Shot & Continuous Watch Adapter
 */
export function getSingleGpsFix(timeoutMs = 12000) {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('Geolocation API is not supported on this browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: Number((pos.coords.accuracy * METERS_TO_FEET).toFixed(1)),
          timestamp: pos.timestamp
        });
      },
      (err) => {
        reject(new Error(err.message || 'Unable to acquire GPS fix.'));
      },
      {
        enableHighAccuracy: true,
        timeout: timeoutMs,
        maximumAge: 0
      }
    );
  });
}

export class GpsWatcher {
  constructor(onFix, onError) {
    this.onFix = onFix;
    this.onError = onError;
    this.watchId = null;
    this.lastFix = null;
  }

  start() {
    if (!('geolocation' in navigator)) {
      if (this.onError) this.onError(new Error('Geolocation unsupported.'));
      return false;
    }
    this.stop();
    this.watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const fix = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: Number((pos.coords.accuracy * METERS_TO_FEET).toFixed(1)),
          highDrift: pos.coords.accuracy * METERS_TO_FEET > GPS_ACCURACY_WARN_FT,
          timestamp: pos.timestamp
        };
        this.lastFix = fix;
        if (this.onFix) this.onFix(fix);
      },
      (err) => {
        if (this.onError) this.onError(err);
      },
      {
        enableHighAccuracy: true,
        maximumAge: 2000,
        timeout: 15000
      }
    );
    return true;
  }

  stop() {
    if (this.watchId !== null && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
  }
}

/**
 * Screen Wake Lock Controller with automatic visibilitychange re-acquisition
 */
export class WakeLockController {
  constructor(onStateChange) {
    this.onStateChange = onStateChange;
    this.sentinel = null;
    this.desired = false;
    this._onVisibility = this._handleVisibilityChange.bind(this);
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this._onVisibility);
    }
  }

  isSupported() {
    return typeof navigator !== 'undefined' && 'wakeLock' in navigator;
  }

  async toggle() {
    if (this.desired) {
      await this.release();
    } else {
      await this.request();
    }
    return this.desired;
  }

  async request() {
    this.desired = true;
    if (!this.isSupported()) {
      this._notify(false, 'Wake Lock unsupported on this browser');
      return false;
    }
    try {
      this.sentinel = await navigator.wakeLock.request('screen');
      this.sentinel.addEventListener('release', () => {
        this._notify(false, 'Wake Lock released');
      });
      this._notify(true, 'Wake Lock Active');
      return true;
    } catch (err) {
      this._notify(false, `Wake Lock unavailable: ${err.message || err}`);
      return false;
    }
  }

  async release() {
    this.desired = false;
    if (this.sentinel) {
      try {
        await this.sentinel.release();
      } catch (_) {
        // ignore release error
      }
      this.sentinel = null;
    }
    this._notify(false, 'Wake Lock Off');
  }

  async _handleVisibilityChange() {
    if (document.visibilityState === 'visible' && this.desired && !this.sentinel) {
      await this.request();
    }
  }

  _notify(active, message) {
    if (typeof this.onStateChange === 'function') {
      this.onStateChange({ active, desired: this.desired, message });
    }
  }
}

/**
 * Off-screen Canvas JPEG Image Compressor
 * Downscales any raw phone camera capture to max 1600px longest side at 0.75 JPEG quality.
 */
export function compressImageFile(file, maxDimension = 1600, quality = 0.75) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('No image file selected.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        const sizeKB = Math.round((dataUrl.length * 0.75) / 1024);
        resolve({ dataUrl, width, height, sizeKB });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Convert any stored image Data URL (PNG/WebP/JPEG) to white-backed JPEG for PDF embedding.
 */
export function normalizeImageToJpeg(dataUrl, maxDimension = 800, quality = 0.85) {
  return new Promise((resolve) => {
    if (!dataUrl || typeof dataUrl !== 'string') {
      resolve(null);
      return;
    }
    if (dataUrl.startsWith('data:image/jpeg')) {
      resolve(dataUrl);
      return;
    }
    const img = new Image();
    img.onerror = () => resolve(null);
    img.onload = () => {
      let { width, height } = img;
      if (width > maxDimension || height > maxDimension) {
        if (width >= height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.src = dataUrl;
  });
}

/**
 * Square 1:1 Center-Crop Logo Compressor for Profile Configuration & PDF Letterhead.
 * Center-crops any uploaded logo image into a crisp square JPEG data URI.
 */
export function compressSquareLogoFile(file, size = 512, quality = 0.86) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('No logo image selected.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read logo file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid logo image format.'));
      img.onload = () => {
        const side = Math.min(img.width, img.height);
        const sx = Math.floor((img.width - side) / 2);
        const sy = Math.floor((img.height - side) / 2);
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#0D1117';
        ctx.fillRect(0, 0, size, size);
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        const sizeKB = Math.round((dataUrl.length * 0.75) / 1024);
        resolve({ dataUrl, width: size, height: size, sizeKB });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
