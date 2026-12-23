// Live webcam probe: prints what the SDK reports, never the key.
const fs = require('fs');
const path = require('path');
const env = Object.fromEntries(fs.readFileSync(path.join(__dirname, '..', '.env'), 'utf8')
  .split(/\r?\n/).filter(l => l.includes('=')).map(l => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]));
require('./short-runtime').ensure();
const S = require('@smartspectra/node-sdk');

const SECS = Number(process.argv[2] || 45);
const sdk = new S.SmartSpectraSDK({
  apiKey: env.PRESAGE_API_KEY,
  requestedMetrics: process.env.FULL ? [...S.cardioMetrics, ...S.faceMetrics, ...S.breathingMetrics] : [S.MetricType.PULSE_RATE, S.MetricType.HRV, ...S.breathingMetrics, S.MetricType.BLINKING, S.MetricType.TALKING],
  enableTelemetry: false,
});
const VC = Object.fromEntries(Object.entries(S.ValidationCode).map(([k, v]) => [v, k]));
const EC = Object.fromEntries(Object.entries(S.SmartSpectraErrorCode).map(([k, v]) => [v, k]));
let n = 0, lastPrint = 0, firstShape = true;
const t0 = Date.now();
const last = (a) => (Array.isArray(a) && a.length ? a[a.length - 1] : undefined);

sdk.on('processingStatus', s => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s] status`, s));
let lastC=-1; sdk.on('validationStatus', (c, ts, hint) => { if (c===lastC) return; lastC=c; console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s] check`, VC[c] || c, hint || ''); });
let lastB=0; sdk.on('videoOutput', (buf, w, h, stride) => { if (Date.now()-lastB<5000) return; lastB=Date.now(); let s=0,k=0; for (let y=0;y<h;y+=8) for (let x=0;x<w;x+=8){ const i=y*stride+x*3; s+=buf[i]+buf[i+1]+buf[i+2]; k+=3;} console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s] frame ${w}x${h} mean brightness ${(s/k).toFixed(0)}/255`); });
sdk.on('error', (c, m, r) => console.log('ERROR', EC[c] || c, m, 'retryable=', r));
sdk.on('metrics', (buf) => {
  n++;
  const m = S.decodeMetrics(buf);
  const o = m.toJSON ? m.toJSON() : m;
  if (firstShape) {
    firstShape = false;
    const shape = (x, d = 0) => x && typeof x === 'object' && d < 3
      ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, Array.isArray(v) ? `[${v.length}] ${JSON.stringify(v[0])?.slice(0, 120)}` : shape(v, d + 1)])) : x;
    console.log('FIRST PACKET SHAPE', JSON.stringify(shape(o), null, 1).slice(0, 3000));
  }
  if (Date.now() - lastPrint > 3000) {
    lastPrint = Date.now();
    if (n % 100 === 1) { const ks=[]; const walk=(x,pre)=>{ for (const [k,v] of Object.entries(x||{})) { if (Array.isArray(v)) { if (v.length) ks.push(pre+k+'['+v.length+']'); } else if (v && typeof v==='object') walk(v,pre+k+'.'); } }; walk(o,''); console.log('KEYS', ks.join(' ')); }
    const pr = last(o.cardio?.pulseRate), br = last(o.breathing?.rate);
    const ex = last(o.face?.expressions || o.face?.expression);
    const bl = last(o.face?.blinking), tk = last(o.face?.talking); const lm = last(o.face?.landmarks); const hv = last(o.cardio?.hrv);
    console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s] #${n} pulse=${JSON.stringify(pr)} breath=${JSON.stringify(br)} blink=${JSON.stringify(bl)} talk=${JSON.stringify(tk)} expr=${JSON.stringify(ex)?.slice(0, 120)} hrv=${JSON.stringify(hv)?.slice(0,120)} lm=${lm ? JSON.stringify(lm).slice(0,160) : 'none'}`);
  }
});

let feed = null;
if (process.env.FFMPEG_CAMERA) {          // e.g. FFMPEG_CAMERA="DroidCam Source 2"
  sdk.useCustomInput();
  sdk.start();
  feed = require('../lib/ffmpeg-feed').startFeed(sdk, S, { device: process.env.FFMPEG_CAMERA, onError: (m) => console.log('ffmpeg:', m) });
} else {
const cams = S.SmartSpectraSDK.availableCameras();
sdk.useCamera(cams.length ? S.CameraSelection.byId((process.env.CAMERA ? (cams.find(c=>c.name.toLowerCase().includes(process.env.CAMERA.toLowerCase())) || cams[0]) : cams[0]).id) : S.CameraSelection.default, (process.argv[4] ? { width: Number(process.argv[4].split('x')[0]), height: Number(process.argv[4].split('x')[1]) } : { width: 1280, height: 720 }));
sdk.start();
}
console.log('started; measuring for', SECS, 's');
setTimeout(async () => { if (feed) feed.stop(); await sdk.stopAsync(); await sdk.destroy(); console.log('done, packets:', n); process.exit(0); }, SECS * 1000);
