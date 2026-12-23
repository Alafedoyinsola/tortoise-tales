// Counts blink / talk detections for N seconds with a chosen metric set (debug helper).
require('./short-runtime').ensure();
const fs = require('fs'), path = require('path');
const key = fs.readFileSync(path.join(__dirname, '..', '.env'), 'utf8').match(/^PRESAGE_API_KEY=(.*)$/m)[1].trim();
const S = require('@smartspectra/node-sdk');
const M = S.MetricType;
const sets = {
  reduced: [M.PULSE_RATE, M.HRV, ...S.breathingMetrics, M.BLINKING, M.TALKING],
  withLandmarks: [M.PULSE_RATE, M.HRV, ...S.breathingMetrics, M.FACE_LANDMARKS, M.BLINKING, M.TALKING],
  full: [...S.cardioMetrics, ...S.faceMetrics, ...S.breathingMetrics],
  original: [...S.cardioMetrics, ...S.breathingMetrics, M.BLINKING, M.TALKING],
};
const which = process.argv[2] || 'reduced', secs = Number(process.argv[3] || 20);
const sdk = new S.SmartSpectraSDK({ apiKey: key, requestedMetrics: sets[which], enableTelemetry: false });
let pk = 0, faceKeys = new Set(), blinkOn = 0, talkOn = 0, err = '';
sdk.on('metrics', (b) => { pk++; const f = S.decodeMetrics(b).face; if (!f) return; Object.keys(f).forEach((k) => (f[k]?.length) && faceKeys.add(k));
  (f.blinking || []).forEach((x) => x.detected && blinkOn++); (f.talking || []).forEach((x) => x.detected && talkOn++); });
sdk.on('error', (c, m) => { err = m; });
sdk.useCamera(S.CameraSelection.byId(S.SmartSpectraSDK.availableCameras()[0].id)); sdk.start();
setTimeout(async () => { await sdk.stopAsync(); await sdk.destroy();
  console.log(`${which}: packets=${pk} faceFields=[${[...faceKeys]}] blinkDetectedSamples=${blinkOn} talkDetectedSamples=${talkOn} ${err && 'error=' + err}`); process.exit(0); }, secs * 1000);
