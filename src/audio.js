// All sound is synthesised with Web Audio: fire crackle, talking drum, shaker, feather chime.
let ac, master, fireGain;

export function initAudio() {
  if (ac) return;
  ac = new AudioContext();
  // if the audio device drops (headset unplugged, driver hiccup), try to resume it
  ac.onstatechange = () => { console.log('audio:', ac.state); if (ac.state === 'suspended' || ac.state === 'interrupted') ac.resume().catch(() => {}); };
  setTimeout(() => console.log('audio after 3s:', ac.state, ac.sampleRate), 3000);
  master = ac.createGain(); master.gain.value = 0.8; master.connect(ac.destination);
  // fire: brown-ish noise through a lowpass, plus random pops
  const len = ac.sampleRate * 2, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
  let last = 0; for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
  const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
  fireGain = ac.createGain(); fireGain.gain.value = 0.18;
  src.connect(lp).connect(fireGain).connect(master); src.start();
  const pop = () => {
    if (fireGain.gain.value > 0.02) {
      const o = ac.createBufferSource(), b = ac.createBuffer(1, 600, ac.sampleRate), c = b.getChannelData(0);
      for (let i = 0; i < 600; i++) c[i] = (Math.random() * 2 - 1) * (1 - i / 600) ** 3;
      o.buffer = b; const g = ac.createGain(); g.gain.value = 0.25 * Math.random() * fireGain.gain.value * 4;
      const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1500;
      o.connect(hp).connect(g).connect(master); o.start();
    }
    setTimeout(pop, 80 + Math.random() * 500);
  };
  pop();
}

export function setFire(level) { if (fireGain) fireGain.gain.setTargetAtTime(0.18 * level, ac.currentTime, 0.4); }
export function setMaster(level) { if (master) master.gain.setTargetAtTime(level, ac.currentTime, 0.3); }

// Talking drum (dùndún): a skin tone whose pitch bends, like the drummer squeezing the cords.
export function drum(pitch = 1, accent = 1) {
  if (!ac) return;
  const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(190 * pitch, t);
  o.frequency.exponentialRampToValueAtTime(95 * pitch, t + 0.22);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.7 * accent, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
  o.connect(g).connect(master); o.start(t); o.stop(t + 0.5);
  const n = ac.createBufferSource(), b = ac.createBuffer(1, 900, ac.sampleRate), c = b.getChannelData(0);
  for (let i = 0; i < 900; i++) c[i] = (Math.random() * 2 - 1) * (1 - i / 900) ** 4;
  n.buffer = b; const ng = ac.createGain(); ng.gain.value = 0.25 * accent; n.connect(ng).connect(master); n.start(t);
}

export function shaker(accent = 1) {
  if (!ac) return;
  const t = ac.currentTime, n = ac.createBufferSource(), b = ac.createBuffer(1, 2400, ac.sampleRate), c = b.getChannelData(0);
  for (let i = 0; i < 2400; i++) c[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / 2400);
  n.buffer = b; const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 6000; bp.Q.value = 1.2;
  const g = ac.createGain(); g.gain.value = 0.22 * accent; n.connect(bp).connect(g).connect(master); n.start(t);
}

const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
export function chime(i = 0) {
  if (!ac) return;
  const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
  o.type = 'triangle'; o.frequency.value = PENTA[i % PENTA.length];
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
  o.connect(g).connect(master); o.start(t); o.stop(t + 1.3);
}

export function crash() {
  if (!ac) return;
  for (let k = 0; k < 3; k++) setTimeout(() => { drum(0.6 + k * 0.15, 1.2); shaker(1.4); }, k * 70);
}
