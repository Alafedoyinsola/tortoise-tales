// Turns the SmartSpectra SDK's metric packets into a few simple listener events:
//   face {present}, blink, talk {on}, pulse {bpm, confidence}, breath {rpm}, hrv {rmssd},
//   status {text}, error {code, message}
// The camera frames never leave the SDK; nothing is written to disk.
const EventEmitter = require('events');

const last = (a) => (Array.isArray(a) && a.length ? a[a.length - 1] : null);

class Listener extends EventEmitter {
  constructor({ apiKey }) {
    super();
    this.apiKey = apiKey;
    this.sdk = null;
    this.state = { face: false, talk: false, blinkOn: false, lastPulse: 0, lastBreath: 0, lastHrv: 0 };
  }

  start() {
    require('../scripts/short-runtime').ensure();
    const S = require('@smartspectra/node-sdk');
    const VC = Object.fromEntries(Object.entries(S.ValidationCode).map(([k, v]) => [v, k]));
    const EC = Object.fromEntries(Object.entries(S.SmartSpectraErrorCode).map(([k, v]) => [v, k]));
    const sdk = new S.SmartSpectraSDK({
      apiKey: this.apiKey,
      // No ARTERIAL_PRESSURE_TRACE or EXPRESSIONS: the story doesn't use them, and their models need Vulkan GPUs.
      requestedMetrics: [S.MetricType.PULSE_RATE, S.MetricType.HRV, ...S.breathingMetrics, S.MetricType.BLINKING, S.MetricType.TALKING],
      enableTelemetry: false,          // no session summaries sent to Presage
    });
    this.sdk = sdk;

    let lastCode = -1;
    sdk.on('validationStatus', (code, _ts, hint) => {
      const present = code !== S.ValidationCode.kNoFaceFound;
      this.setFace(present);
      if (code !== lastCode) {
        lastCode = code;
        this.emit('status', { code: VC[code] || String(code), text: code === S.ValidationCode.kOk ? 'Listening' : (hint || VC[code]) });
      }
    });
    sdk.on('error', (code, message, retryable) => {
      this.emit('error', { code: EC[code] || code, message, retryable });
      // A dropped network check stops the SDK; restart it quietly so the story keeps listening.
      if (retryable && this.sdk === sdk && !this.restarting) {
        this.restarting = true;
        this.emit('status', { code: 'reconnecting', text: 'Network hiccup, reconnecting…' });
        setTimeout(async () => {
          await this.stop();
          this.restarting = false;
          try { this.start(); } catch (e) { this.emit('error', { code: 'restart', message: String(e.message || e) }); }
        }, 1500);
      }
    });
    sdk.on('metrics', (buf) => this.onMetrics(S.decodeMetrics(buf)));

    if (process.env.FFMPEG_CAMERA) {          // virtual cameras the SDK reader rejects (see README)
      sdk.useCustomInput();
      sdk.start();
      this.feed = require('./ffmpeg-feed').startFeed(sdk, S, { device: process.env.FFMPEG_CAMERA,
        onError: (m) => this.emit('error', { code: 'ffmpeg', message: m }) });
    } else {
      const cams = S.SmartSpectraSDK.availableCameras();
      sdk.useCamera(cams.length ? S.CameraSelection.byId((process.env.CAMERA ? (cams.find(c=>c.name.toLowerCase().includes(process.env.CAMERA.toLowerCase())) || cams[0]) : cams[0]).id) : S.CameraSelection.default);
      sdk.start();
    }
    this.emit('status', { code: 'starting', text: 'Waking the camera…' });
  }

  setFace(present) {
    if (present !== this.state.face) { this.state.face = present; this.emit('face', { present }); }
  }

  onMetrics(m) {
    const now = Date.now();
    const f = m.face;
    if (f) {
      this.setFace(true);
      for (const b of f.blinking || []) {             // rising edge = one blink
        if (b.detected && !this.state.blinkOn) this.emit('blink', {});
        this.state.blinkOn = !!b.detected;
      }
      const t = last(f.talking);
      if (t && !!t.detected !== this.state.talk) { this.state.talk = !!t.detected; this.emit('talk', { on: this.state.talk }); }
    }
    const pr = last(m.cardio?.pulseRate);
    if (pr && pr.value > 0 && now - this.state.lastPulse > 900) {
      this.state.lastPulse = now;
      this.emit('pulse', { bpm: pr.value, confidence: pr.confidence ?? null, stable: !!pr.stable });
    }
    const br = last(m.breathing?.rate);
    if (br && br.value > 0 && now - this.state.lastBreath > 900) {
      this.state.lastBreath = now;
      this.emit('breath', { rpm: br.value, confidence: br.confidence ?? null });
    }
    const hv = last(m.cardio?.hrv);
    if (hv && hv.rmssd > 0 && now - this.state.lastHrv > 2000) {
      this.state.lastHrv = now;
      this.emit('hrv', { rmssd: hv.rmssd });
    }
  }

  async stop() {
    if (!this.sdk) return;
    const sdk = this.sdk; this.sdk = null;
    if (this.feed) { this.feed.stop(); this.feed = null; }
    try { await sdk.stopAsync(); } catch {}
    try { await sdk.destroy(); } catch {}
  }
}

// Test-only stand-in, used with --sim. The window shows a "SIMULATED" badge the whole time.
class SimListener extends EventEmitter {
  start() {
    this.emit('status', { code: 'sim', text: 'Simulated signals (testing only)' });
    this.emit('face', { present: true });
    let bpm = 72;
    this.timers = [
      setInterval(() => { bpm += (Math.random() - 0.5) * 3; this.emit('pulse', { bpm, confidence: 0.9, stable: true }); }, 1000),
      setInterval(() => this.emit('breath', { rpm: 13 + Math.random() * 2 }), 1500),
      setInterval(() => this.emit('blink', {}), 2600),
    ];
  }
  poke(kind, data) { this.emit(kind, data); }
  async stop() { (this.timers || []).forEach(clearInterval); }
}

module.exports = { Listener, SimListener };
