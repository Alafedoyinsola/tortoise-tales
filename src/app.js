import { BEATS } from './story.js';
import { drawScene } from './scene.js';
import * as A from './audio.js';

const $ = (id) => document.getElementById(id);
const SIM = new URLSearchParams(location.search).get('sim') === '1';
const REC = new URLSearchParams(location.search).get('rec') === '1';

// ---------------- demo recording (only when started with TT_RECORD) ----------------
let recorder = null, recChunks = [];
async function recStart() {
  const stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 24 }, audio: true });
  recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp8,opus', videoBitsPerSecond: 3_000_000 });
  recorder.ondataavailable = (e) => e.data.size && recChunks.push(e.data);
  recorder.start(1000);
  console.log('recording started');
}
async function recStop() {
  console.log('recStop called, recorder:', !!recorder, 'chunks:', recChunks.length);
  if (!recorder) return;
  await new Promise((r) => { recorder.onstop = r; recorder.stop(); });
  recorder.stream.getTracks().forEach((t) => t.stop());
  const buf = await new Blob(recChunks, { type: 'video/webm' }).arrayBuffer();
  console.log('saving bytes', buf.byteLength);
  try { await window.tales.recSave(buf); } catch (e) { console.log('save failed', e.message); }
  recorder = null;
}
if (REC) window.__recStop = recStop;   // lets a test run end the recording early
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------- listener state (fed by the SmartSpectra SDK via main process) ----------------
const L = {
  face: false, faceSeen: false, talk: false, talkSince: 0, blinks: 0,
  bpm: null, bpmAt: 0, bpmHist: [], baseline: null, rpm: null, rpmAt: 0,
  answers: 0, pauses: 0, fallBpm: [], drumFromPulse: 0, drumTotal: 0,
};
const waiters = new Set();             // beat handlers waiting for a signal
const emit = (kind, d) => waiters.forEach((w) => w(kind, d));
const fresh = (at, ms = 6000) => Date.now() - at < ms;

window.tales.onSignal((s) => {
  switch (s.kind) {
    case 'face':
      L.face = s.present; if (s.present) L.faceSeen = true;
      row('rowFace', s.present ? 'live' : '', s.present ? 'with you' : 'away');
      faceChanged(); break;
    case 'talk':
      L.talk = s.on; if (s.on) L.talkSince = Date.now();
      row('rowTalk', s.on ? 'hot' : 'live', s.on ? 'speaking' : 'quiet'); emit('talk', s); break;
    case 'blink':
      L.blinks++; row('rowBlink', 'hot', String(L.blinks)); setTimeout(() => row('rowBlink', 'live'), 250); emit('blink', s); break;
    case 'pulse':
      L.bpm = s.bpm; L.bpmAt = Date.now(); L.bpmHist.push(s.bpm); if (L.bpmHist.length > 60) L.bpmHist.shift();
      if (L.bpmHist.length >= 8 && L.baseline == null) L.baseline = avg(L.bpmHist);
      row('rowPulse', 'live', `${Math.round(s.bpm)} bpm`); drawTrace(); break;
    case 'breath':
      L.rpm = s.rpm; L.rpmAt = Date.now(); row('rowBreath', 'live', `${s.rpm.toFixed(0)} / min`); break;
    case 'status': $('status').textContent = s.text; console.log('status:', s.code, s.text); break;
    case 'error': $('status').textContent = `Camera problem: ${s.message || s.code}`; break;
  }
});
const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
function row(id, cls, val) {
  const r = $(id); r.classList.remove('live', 'hot'); if (cls) r.classList.add(cls);
  if (val != null) r.querySelector('.val').textContent = val;
}
function drawTrace() {
  const c = $('pulseTrace'), x = c.getContext('2d'), h = L.bpmHist;
  x.clearRect(0, 0, c.width, c.height); if (h.length < 2) return;
  const lo = Math.min(...h) - 3, hi = Math.max(...h) + 3;
  x.strokeStyle = '#ff7a59'; x.lineWidth = 2; x.beginPath();
  h.forEach((v, i) => x[i ? 'lineTo' : 'moveTo'](i / 59 * c.width, c.height - (v - lo) / (hi - lo) * (c.height - 6) - 3));
  x.stroke();
}

// ---------------- scene rendering ----------------
const view = { scene: 'fire', feathers: 0, dance: 0, fall: 0, drumFlash: 0, breathe: 0.5, dim: 0 };
const cv = $('scene'), ctx = cv.getContext('2d');
function frame(ms) {
  const t = ms / 1000, r = devicePixelRatio || 1;
  const W = cv.clientWidth, H = cv.clientHeight;
  if (cv.width !== W * r) { cv.width = W * r; cv.height = H * r; }
  ctx.setTransform(r, 0, 0, r, 0, 0);
  // fire glow breathes with the listener's breathing rate when we have one, else a slow default
  const rpm = L.rpm && fresh(L.rpmAt, 8000) ? L.rpm : 12;
  view.breathe = 0.5 + 0.5 * Math.sin(t * TAU * rpm / 60);
  view.drumFlash *= 0.9;
  view.dim += ((paused ? 1 : 0) - view.dim) * 0.08;
  view.dance += ((L.talk && songOn ? 1 : 0) - view.dance) * 0.12;
  drawScene(ctx, W, H, t, view);
  requestAnimationFrame(frame);
}
const TAU = Math.PI * 2;

// ---------------- narration ----------------
let voice = null;
function pickVoice() {
  const vs = speechSynthesis.getVoices().filter((v) => v.lang.startsWith('en'));
  voice = vs.find((v) => /Mark/.test(v.name)) || vs.find((v) => /David/.test(v.name)) || vs[0] || null;
}
speechSynthesis.onvoiceschanged = pickVoice; pickVoice();

// The listener's breathing sets the pace: slow breathing gets a slower, softer telling.
function speechRate() {
  if (!(L.rpm && fresh(L.rpmAt, 8000))) return 0.9;
  return Math.max(0.78, Math.min(1.0, 0.72 + L.rpm * 0.014));
}
let speakToken = 0;
function speak(text, { rate, pitch = 0.95 } = {}) {
  return new Promise((resolve) => {
    const my = ++speakToken;
    const u = new SpeechSynthesisUtterance(text);
    if (voice) u.voice = voice;
    u.rate = rate ?? speechRate(); u.pitch = pitch;
    let done = false; const fin = (ok) => { if (!done) { done = true; resolve(ok && my === speakToken); } };
    u.onend = () => fin(true); u.onerror = () => fin(false);
    speechSynthesis.speak(u);
    setTimeout(() => fin(true), 4000 + text.length * 120);   // safety net
  });
}
function hush() { speakToken++; speechSynthesis.cancel(); }

function subtitle(t) { $('subtitle').textContent = t || ''; }
function big(t, small = false) { const b = $('big'); b.textContent = t || ''; b.classList.toggle('on', !!t); b.classList.toggle('small', small); }

// ---------------- look-away pause ----------------
let paused = false, awayTimer = null, resumeWaiters = [];
function faceChanged() {
  if (!running) return;
  if (!L.face) {
    clearTimeout(awayTimer);
    awayTimer = setTimeout(() => { if (!L.face && running) { paused = true; L.pauses++; hush(); $('paused').classList.remove('hidden'); A.setFire(0.5); } }, 1500);
  } else {
    clearTimeout(awayTimer);
    if (paused) { paused = false; $('paused').classList.add('hidden'); A.setFire(1); resumeWaiters.splice(0).forEach((r) => r()); }
  }
}
const whenPresent = () => (paused ? new Promise((r) => resumeWaiters.push(r)) : Promise.resolve());

// Speak a line; if the listener looked away mid-line, wait and say it again.
async function tell(show, sayText) {
  for (;;) {
    await whenPresent();
    subtitle(show);
    const ok = await speak(sayText || show);
    if (ok && !paused) return;
    await whenPresent();
    await speak('Ah, you are back. As I was saying...', { rate: 0.95 });
  }
}

// ---------------- interactive beats ----------------
function waitFor(test, timeoutMs) {
  return new Promise((resolve) => {
    const w = (kind, d) => { if (test(kind, d)) { waiters.delete(w); clearTimeout(to); resolve(true); } };
    waiters.add(w);
    const to = setTimeout(() => { waiters.delete(w); resolve(false); }, timeoutMs);
  });
}
document.addEventListener('keydown', (e) => {
  if (e.code === 'Space') { e.preventDefault(); emit('space', {}); }
  if (!SIM) return;
  if (e.code === 'KeyT' && !e.repeat) window.tales.simPoke('talk', { on: true });
  if (e.code === 'KeyB') window.tales.simPoke('blink', {});
  if (e.code === 'KeyF') window.tales.simPoke('face', { present: !L.face });
});
document.addEventListener('keyup', (e) => { if (SIM && e.code === 'KeyT') window.tales.simPoke('talk', { on: false }); });

async function beatCall(c) {
  await whenPresent();
  big(c.show); subtitle('Answer out loud:  ' + c.answer);
  await speak(c.speak, { rate: 0.85, pitch: 1.05 });
  const heard = await waitFor((k, d) => (k === 'talk' && d.on) || k === 'space', 12000);
  if (heard) { L.answers++; await sleep(900); big(c.answer); A.drum(1.2); await speak('Yes! The story is awake.', { rate: 0.95 }); }
  else { await speak('A quiet listener. That is fine, the story will wake you up.', { rate: 0.9 }); }
  big('');
}

async function beatFeathers(n) {
  view.feathers = 0;
  big('Blink to give a feather', true);
  const start = Date.now();
  while (view.feathers < n) {
    await whenPresent();
    const got = await waitFor((k) => k === 'blink' || k === 'space', 2500);
    if (got) { A.chime(view.feathers); view.feathers++; subtitle(`Feathers: ${view.feathers} of ${n}`); }
    else if (Date.now() - start > 35000) {           // after a long wait the birds help out
      await speak('The kind birds give the rest of their feathers anyway.', { rate: 0.95 });
      while (view.feathers < n) { A.chime(view.feathers); view.feathers++; await sleep(250); }
    }
  }
  big('');
  await sleep(400);
}

let songOn = false;
async function beatSong(s) {
  await whenPresent();
  big(s.show, true); subtitle('Sing along! The birds dance while you sing.');
  await speak(s.speak, { rate: 0.85, pitch: 1.1 });
  songOn = true;
  let sung = 0; const end = Date.now() + s.seconds * 1000, beat = 60000 / 100;
  let i = 0;
  while (Date.now() < end) {
    await whenPresent();
    A.shaker(i % 2 ? 0.6 : 1); if (i % 4 === 0) A.drum(1.3, 0.6);
    if (L.talk) sung++;
    i++; await sleep(beat);
  }
  songOn = false; big('');
  await speak(sung > 3 ? 'What a voice! Even the birds danced.' : 'Ijapa sang alone, with his mouth full of yam.', { rate: 0.95 });
}

// The fall: a talking drum plays at the listener's own heart rate, and the ground rises to meet Ijapa.
async function beatDrum(d) {
  big(''); subtitle('Listen... the drum is your heartbeat.');
  const end = Date.now() + d.seconds * 1000, total = d.seconds * 1000;
  let accent = 0;
  while (Date.now() < end) {
    await whenPresent();
    const live = L.bpm && fresh(L.bpmAt, 5000);
    const bpm = live ? L.bpm : 72;
    if (live) { L.fallBpm.push(L.bpm); L.drumFromPulse++; }
    L.drumTotal++;
    $('subtitle').textContent = live ? `The drum beats with your heart: ${Math.round(bpm)} beats a minute` : 'The drum keeps a steady beat (no pulse reading yet)';
    view.fall = 1 - (end - Date.now()) / total;
    A.drum(1 + 0.25 * Math.sin(accent / 3), accent % 4 === 0 ? 1 : 0.6); view.drumFlash = 1; accent++;
    await sleep(60000 / Math.max(45, Math.min(150, bpm)));
  }
  view.fall = 1; A.crash(); view.drumFlash = 3;
  await sleep(600);
}

// ---------------- main flow ----------------
let running = false;
async function run() {
  running = true; L.pauses = 0; L.answers = 0; L.fallBpm = []; L.drumFromPulse = 0; L.drumTotal = 0;
  const startBlinks = L.blinks;
  A.setFire(1);
  for (const b of BEATS) {
    view.scene = b.scene;
    if (b.say) await tell(b.say, b.speak);
    else if (b.call) await beatCall(b.call);
    else if (b.feathers) await beatFeathers(b.feathers);
    else if (b.song) await beatSong(b.song);
    else if (b.drum) await beatDrum(b.drum);
    await sleep(350);
  }
  running = false; subtitle('');
  await window.tales.stop();
  A.setFire(0.6);
  showSummary(L.blinks - startBlinks);
  if (REC) setTimeout(recStop, 6000);
}

function showSummary(blinks) {
  const li = [];
  li.push(`You answered the storyteller's call ${L.answers ? 'out loud' : 'silently'}.`);
  li.push(`Your blinks gave Ijapa his feathers (${blinks} blinks during the tale).`);
  if (L.fallBpm.length) li.push(`During the fall, the drum played at your heart rate: about ${Math.round(avg(L.fallBpm))} beats a minute (${L.drumFromPulse} of ${L.drumTotal} beats from your pulse).`);
  else li.push('No pulse reading came through, so the drum kept a steady beat.');
  li.push(L.pauses ? `The tale waited for you ${L.pauses} time${L.pauses > 1 ? 's' : ''} when you looked away.` : 'You never looked away. A perfect listener.');
  $('summary').innerHTML = li.map((t) => `<li>${t.replace(/[<>&]/g, '')}</li>`).join('');
  $('end').classList.remove('hidden');
}

$('btnStart').onclick = async () => {
  $('err').classList.add('hidden');
  if (REC && !recorder) { try { await recStart(); } catch (e) { console.log('recording failed', e.message); } }
  A.initAudio();
  const r = await window.tales.start();
  if (!r.ok) { $('err').textContent = r.error; $('err').classList.remove('hidden'); return; }
  if (SIM) $('simBadge').classList.remove('hidden');
  $('consent').classList.add('hidden');
  subtitle('Finding you by the fire...');
  const t0 = Date.now();
  while (!L.faceSeen && Date.now() - t0 < 20000) await sleep(200);
  if (!L.faceSeen) L.face = true;
  // Be honest in the panel when this camera can't give pulse or breathing (needs ~25 fps, face and chest in view).
  setTimeout(() => {
    if (!L.bpm) row('rowPulse', '', 'no reading');
    if (!L.rpm) row('rowBreath', '', 'no reading');
  }, 30000);   // camera slow to start: begin anyway, pausing stays active once a face is seen
  run();
};
$('btnAgain').onclick = async () => {
  $('end').classList.add('hidden');
  const r = await window.tales.start();
  if (!r.ok) { $('consent').classList.remove('hidden'); return; }
  run();
};

requestAnimationFrame(frame);
