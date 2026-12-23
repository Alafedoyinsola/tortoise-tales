// Canvas illustrations for each beat of the tale. Everything is drawn in code.
const TAU = Math.PI * 2;
const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export function drawScene(ctx, W, H, t, s) {
  // s: { scene, feathers, dance, fall, drumFlash, breathe, dim }
  const ground = H * 0.78;
  sky(ctx, W, H, t, s.scene);
  switch (s.scene) {
    case 'fire': village(ctx, W, H, ground); fire(ctx, W * 0.5, ground + 6, 1.25, t, s.breathe); break;
    case 'famine': famine(ctx, W, H, ground, t); tortoise(ctx, W * 0.55, ground - 18, 1.0, t, {}); break;
    case 'sky': clouds(ctx, W, H, t); feastTable(ctx, W * 0.5, H * 0.34, 1.0, t); birdsFlock(ctx, W, H, t, 6, H * 0.5, 0); break;
    case 'birds': plainGround(ctx, W, H, ground, '#3a2a1a');
      ringBirds(ctx, W * 0.5, ground - 70, t, 6, s.feathers);
      tortoise(ctx, W * 0.5, ground - 20, 1.25, t, { feathers: s.feathers }); break;
    case 'feast': clouds(ctx, W, H, t); feastTable(ctx, W * 0.5, H * 0.5, 1.4, t);
      tortoise(ctx, W * 0.5, H * 0.44, 1.05, t, { feathers: 6, eating: true, dance: s.dance });
      watchBirds(ctx, W, H, t, s.dance); break;
    case 'angry': clouds(ctx, W, H, t); tortoise(ctx, W * 0.5, H * 0.45, 1.05, t, { feathers: 0 });
      birdsFlock(ctx, W, H, t, 7, H * 0.25, 1); break;
    case 'fall': fallScene(ctx, W, H, ground, t, s); break;
    case 'crash': hardThings(ctx, W, ground); plainGround(ctx, W, H, ground + 30, '#2c2015');
      tortoise(ctx, W * 0.5, ground - 6, 1.25, t, { broken: true }); break;
    case 'cracked': plainGround(ctx, W, H, ground, '#33261a'); dawnGrass(ctx, W, ground, t);
      tortoise(ctx, W * 0.5 + Math.sin(t * 0.4) * 30, ground - 20, 1.35, t, { cracked: true, walk: true }); break;
  }
  if (s.drumFlash > 0) { ctx.fillStyle = `rgba(255,120,40,${0.12 * s.drumFlash})`; ctx.fillRect(0, 0, W, H); }
  if (s.dim > 0) { ctx.fillStyle = `rgba(0,0,0,${0.45 * s.dim})`; ctx.fillRect(0, 0, W, H); }
}

function sky(ctx, W, H, t, scene) {
  const top = scene === 'cracked' ? '#26304f' : (scene === 'sky' || scene === 'feast' || scene === 'angry') ? '#0d1b3d' : '#05070f';
  const bot = scene === 'cracked' ? '#c9774a' : (scene === 'sky' || scene === 'feast' || scene === 'angry') ? '#2b3f6e' : '#18122a';
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, top); g.addColorStop(1, bot);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 120; i++) {
    const a = 0.35 + 0.65 * Math.abs(Math.sin(t * (0.5 + rnd(i) * 1.5) + i));
    ctx.fillStyle = `rgba(255,248,230,${a * (scene === 'cracked' ? 0.25 : 0.9)})`;
    ctx.fillRect(rnd(i) * W, rnd(i + 99) * H * 0.62, 1.6, 1.6);
  }
  if (scene !== 'cracked') {
    ctx.fillStyle = '#f6eccd'; ctx.beginPath(); ctx.arc(W * 0.82, H * 0.16, 34, 0, TAU); ctx.fill();
    ctx.fillStyle = top; ctx.beginPath(); ctx.arc(W * 0.82 + 13, H * 0.16 - 6, 30, 0, TAU); ctx.fill();
  }
}

function plainGround(ctx, W, H, y, c) { ctx.fillStyle = c; ctx.fillRect(0, y, W, H - y); }

function village(ctx, W, H, y) {
  plainGround(ctx, W, H, y, '#1c140d');
  hut(ctx, W * 0.2, y, 1.2); hut(ctx, W * 0.8, y, 1.0);
  ctx.fillStyle = '#2a1d12';
  for (const x of [0.38, 0.62]) { ctx.beginPath(); ctx.ellipse(W * x, y + 24, 34, 10, 0, 0, TAU); ctx.fill(); }   // stools
}
function hut(ctx, x, y, s) {
  ctx.fillStyle = '#3b2716'; ctx.fillRect(x - 70 * s, y - 90 * s, 140 * s, 90 * s);
  ctx.fillStyle = '#5c3f22'; ctx.beginPath(); ctx.moveTo(x - 95 * s, y - 85 * s); ctx.lineTo(x, y - 175 * s); ctx.lineTo(x + 95 * s, y - 85 * s); ctx.fill();
  ctx.fillStyle = '#120b06'; ctx.fillRect(x - 18 * s, y - 55 * s, 36 * s, 55 * s);
}

export function fire(ctx, x, y, s, t, breathe = 0.5) {
  const glow = 140 * s * (0.85 + 0.25 * breathe);
  const g = ctx.createRadialGradient(x, y - 20, 4, x, y - 20, glow * 2.2);
  g.addColorStop(0, 'rgba(255,170,60,.55)'); g.addColorStop(1, 'rgba(255,120,30,0)');
  ctx.fillStyle = g; ctx.fillRect(x - glow * 2.3, y - glow * 2.3, glow * 4.6, glow * 4.6);
  ctx.strokeStyle = '#3a2412'; ctx.lineWidth = 10 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 50 * s, y + 8); ctx.lineTo(x + 50 * s, y - 6); ctx.moveTo(x - 50 * s, y - 6); ctx.lineTo(x + 50 * s, y + 8); ctx.stroke();
  for (let i = 0; i < 9; i++) {
    const p = (t * 1.6 + rnd(i)) % 1, fx = x + (rnd(i + 5) - 0.5) * 60 * s, h = (60 + 50 * rnd(i + 9)) * s * (0.7 + 0.5 * breathe);
    ctx.fillStyle = i % 3 ? 'rgba(255,140,30,.85)' : 'rgba(255,220,90,.9)';
    ctx.beginPath(); ctx.moveTo(fx - 16 * s, y);
    ctx.quadraticCurveTo(fx - 20 * s + Math.sin(t * 7 + i) * 8, y - h * 0.6, fx + Math.sin(t * 5 + i) * 10, y - h * (1 - p * 0.3));
    ctx.quadraticCurveTo(fx + 20 * s, y - h * 0.5, fx + 16 * s, y); ctx.fill();
  }
  for (let i = 0; i < 14; i++) {          // sparks
    const p = (t * 0.5 + rnd(i + 40)) % 1;
    ctx.fillStyle = `rgba(255,200,90,${1 - p})`;
    ctx.fillRect(x + (rnd(i + 3) - 0.5) * 80 * s + Math.sin(t * 3 + i) * 10, y - 60 * s - p * 220 * s, 2.5, 2.5);
  }
}

function famine(ctx, W, H, y, t) {
  plainGround(ctx, W, H, y, '#4a3420');
  ctx.strokeStyle = '#2b1d10'; ctx.lineWidth = 2;
  for (let i = 0; i < 18; i++) { const x = rnd(i) * W, yy = y + 10 + rnd(i + 3) * (H - y - 20);
    ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + 30, yy + 8); ctx.lineTo(x + 50, yy - 4); ctx.stroke(); }
  ctx.strokeStyle = '#24170c'; ctx.lineWidth = 9;                    // bare tree
  const tx = W * 0.2; ctx.beginPath(); ctx.moveTo(tx, y); ctx.lineTo(tx, y - 220);
  ctx.moveTo(tx, y - 150); ctx.lineTo(tx - 70, y - 220); ctx.moveTo(tx, y - 180); ctx.lineTo(tx + 60, y - 250); ctx.stroke();
  ctx.fillStyle = '#6b4a2a';                                          // tiny yam mounds
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(W * (0.68 + i * 0.06), y + 18, 22, 10, 0, Math.PI, 0); ctx.fill(); }
}

function clouds(ctx, W, H, t) {
  for (let i = 0; i < 6; i++) {
    const x = ((rnd(i) * W + t * (8 + i * 3)) % (W + 300)) - 150, y = H * (0.15 + rnd(i + 7) * 0.7);
    cloud(ctx, x, y, 0.8 + rnd(i + 2) * 0.8, 0.5);
  }
  cloud(ctx, W * 0.5, H * 0.6, 3.2, 0.95);
}
function cloud(ctx, x, y, s, a) {
  ctx.fillStyle = `rgba(214,224,245,${a})`;
  for (const [dx, dy, r] of [[-60, 0, 40], [-20, -20, 52], [30, -10, 46], [70, 4, 34], [0, 12, 44]]) { ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, TAU); ctx.fill(); }
}

function feastTable(ctx, x, y, s, t) {
  const pots = [['#7a3b1c', 'yam'], ['#8a2f1a', 'soup'], ['#5a3820', 'wine']];
  pots.forEach(([c, kind], i) => {
    const px = x + (i - 1) * 110 * s, py = y + 40 * s;
    ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(px, py, 46 * s, 34 * s, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = kind === 'yam' ? '#f3ead1' : kind === 'soup' ? '#d1452b' : '#efe6c8';
    ctx.beginPath(); ctx.ellipse(px, py - 22 * s, 36 * s, 10 * s, 0, 0, TAU); ctx.fill();
    for (let k = 0; k < 3; k++) {          // steam
      const p = (t * 0.6 + k / 3 + i * 0.2) % 1;
      ctx.strokeStyle = `rgba(255,255,255,${0.35 * (1 - p)})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(px - 12 + k * 12, py - 30 * s - p * 50 * s); ctx.quadraticCurveTo(px + Math.sin(t * 2 + k) * 10, py - 45 * s - p * 60 * s, px - 12 + k * 12, py - 60 * s - p * 60 * s); ctx.stroke();
    }
  });
}

const BIRD_COLORS = ['#e8505b', '#f9d56e', '#14b1ab', '#9b5de5', '#f3722c', '#43aa8b', '#577590'];
function bird(ctx, x, y, s, c, flap) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0, 0, 22, 13, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(20, -9, 9, 0, TAU); ctx.fill();
  ctx.fillStyle = '#f2b134'; ctx.beginPath(); ctx.moveTo(28, -10); ctx.lineTo(38, -7); ctx.lineTo(28, -5); ctx.fill();
  ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(22, -11, 1.8, 0, TAU); ctx.fill();
  ctx.fillStyle = shade(c); ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(-20, -4 - 24 * Math.sin(flap)); ctx.lineTo(10, -4); ctx.fill();
  ctx.restore();
}
function shade(c) { const n = parseInt(c.slice(1), 16); const r = (n >> 16) * 0.7, g = ((n >> 8) & 255) * 0.7, b = (n & 255) * 0.7; return `rgb(${r|0},${g|0},${b|0})`; }

function birdsFlock(ctx, W, H, t, n, y0, leaving) {
  for (let i = 0; i < n; i++) {
    const x = ((rnd(i) * W + t * (60 + 20 * rnd(i + 1)) * (leaving ? 1.5 : 1)) % (W + 120)) - 60;
    const y = y0 + Math.sin(t * 1.3 + i) * 30 + (rnd(i + 4) - 0.5) * 140 - (leaving ? (t * 6 % 80) : 0);
    bird(ctx, x, y, 1.1, BIRD_COLORS[i % BIRD_COLORS.length], t * 9 + i);
  }
}
function ringBirds(ctx, cx, cy, t, n, given) {
  for (let i = 0; i < n; i++) {
    const a = Math.PI + (i / (n - 1)) * Math.PI;
    const x = cx + Math.cos(a) * 260, y = cy + Math.sin(a) * 120 - 20 + Math.sin(t * 2 + i) * 6;
    bird(ctx, x, y, 1.25, BIRD_COLORS[i], i < given ? 0.3 : t * 8 + i);
    if (i >= given) { ctx.fillStyle = BIRD_COLORS[i]; feather(ctx, x - 26, y + 10, 0.8, -0.6); }
  }
}
function watchBirds(ctx, W, H, t, dance) {
  for (let i = 0; i < 6; i++) {
    const side = i < 3 ? -1 : 1, k = i % 3;
    const hop = dance > 0.05 ? Math.abs(Math.sin(t * 6 + i)) * 26 * dance : 0;
    bird(ctx, W * 0.5 + side * (250 + k * 70), H * 0.62 - hop, 1.1, BIRD_COLORS[i], dance > 0.05 ? t * 12 + i : 0.2);
  }
}

function feather(ctx, x, y, s, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.beginPath(); ctx.ellipse(0, 0, 9, 26, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(0, 28); ctx.stroke();
  ctx.restore();
}

export function tortoise(ctx, x, y, s, t, o) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const bob = o.walk ? Math.sin(t * 4) * 3 : o.dance ? Math.abs(Math.sin(t * 6)) * -14 * o.dance : 0;
  ctx.translate(0, bob);
  const fe = o.feathers || 0;                     // feather wings
  for (let i = 0; i < fe; i++) {
    const side = i % 2 ? 1 : -1, k = Math.floor(i / 2);
    ctx.fillStyle = BIRD_COLORS[i];
    feather(ctx, side * (70 + k * 6), -40 - k * 10, 1.2, side * (0.9 + k * 0.35 + Math.sin(t * 8) * 0.1 * (fe >= 6)));
  }
  ctx.fillStyle = '#6b8f3a';                      // legs + head
  for (const [lx, ly] of [[-48, 14], [48, 14], [-30, 22], [30, 22]]) { ctx.beginPath(); ctx.ellipse(lx, ly + (o.walk ? Math.sin(t * 8 + lx) * 3 : 0), 14, 10, 0, 0, TAU); ctx.fill(); }
  const hx = 78, hy = -8 + (o.eating ? Math.sin(t * 10) * 5 : 0);
  ctx.beginPath(); ctx.ellipse(hx, hy, 22, 16, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(hx + 8, hy - 5, 3, 0, TAU); ctx.fill();
  if (o.eating) { ctx.strokeStyle = '#3d2a14'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(hx + 12, hy + 5, 6, 0, Math.PI); ctx.stroke(); }
  else { ctx.strokeStyle = '#2d3d18'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(hx + 10, hy + 4, 5, 0.1, Math.PI - 0.3); ctx.stroke(); }

  if (o.broken) {                                 // scattered shell pieces
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU, d = 70 + rnd(i) * 40;
      ctx.fillStyle = i % 2 ? '#8a5a2b' : '#a06a33';
      ctx.save(); ctx.translate(Math.cos(a) * d, Math.sin(a) * d * 0.4 - 10); ctx.rotate(a * 3);
      ctx.beginPath(); ctx.moveTo(-14, -8); ctx.lineTo(16, -10); ctx.lineTo(10, 12); ctx.lineTo(-12, 9); ctx.fill(); ctx.restore();
    }
    ctx.fillStyle = '#c9a77a'; ctx.beginPath(); ctx.ellipse(0, -10, 50, 24, 0, 0, TAU); ctx.fill();
    ctx.restore(); return;
  }
  const g = ctx.createRadialGradient(-15, -50, 10, 0, -30, 90);
  g.addColorStop(0, '#b07a3c'); g.addColorStop(1, '#6e4520');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -22, 70, 52, 0, Math.PI, 0); ctx.lineTo(70, -18); ctx.lineTo(-70, -18); ctx.fill();
  ctx.fillStyle = '#4f3216'; ctx.fillRect(-72, -22, 144, 9);
  ctx.strokeStyle = 'rgba(60,35,12,.8)'; ctx.lineWidth = 3;
  for (const [cx, cy] of [[0, -50], [-34, -36], [34, -36], [-20, -64], [20, -64]]) hex(ctx, cx, cy, 15);
  if (o.cracked) {
    ctx.strokeStyle = '#f4e3c0'; ctx.lineWidth = 2.5;
    for (const path of [[[-60, -24], [-30, -42], [-38, -60], [-8, -72]], [[60, -26], [28, -38], [40, -58], [10, -73]], [[-2, -20], [4, -44], [-6, -60]]]) {
      ctx.beginPath(); ctx.moveTo(...path[0]); path.slice(1).forEach(p => ctx.lineTo(...p)); ctx.stroke();
    }
  }
  ctx.restore();
}
function hex(ctx, x, y, r) { ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + Math.PI / 6; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8); } ctx.closePath(); ctx.stroke(); }

function hardThings(ctx, W, y) {
  for (let i = 0; i < 6; i++) {
    const x = W * (0.25 + i * 0.1), yy = y + 22;
    if (i % 2) { ctx.fillStyle = '#5a3a22'; ctx.beginPath(); ctx.ellipse(x, yy, 30, 22, 0, 0, TAU); ctx.fill(); }   // pot
    else { ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x - 30, yy + 10); ctx.lineTo(x + 26, yy - 16); ctx.stroke();
      ctx.fillStyle = '#9aa3ad'; ctx.beginPath(); ctx.moveTo(x + 20, yy - 24); ctx.lineTo(x + 44, yy - 18); ctx.lineTo(x + 30, yy - 4); ctx.fill(); }   // hoe
  }
}
function fallScene(ctx, W, H, ground, t, s) {
  const p = Math.min(1, s.fall || 0);
  ctx.strokeStyle = 'rgba(220,230,255,.25)'; ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) { const x = rnd(i) * W, yy = ((rnd(i + 2) * H) - t * 900) % H; ctx.beginPath(); ctx.moveTo(x, (yy + H) % H); ctx.lineTo(x, (yy + H) % H + 60); ctx.stroke(); }
  const gy = H + 40 - p * (H - ground + 40);       // the ground rises into view
  hardThings(ctx, W, gy); plainGround(ctx, W, H, gy + 30, '#2c2015');
  tortoise(ctx, W * 0.5 + Math.sin(t * 3) * 14, H * 0.32 + p * 60, 1.1, t, { feathers: 0 });
  ctx.save(); ctx.translate(W * 0.5, H * 0.32 + p * 60); ctx.rotate(Math.sin(t * 2) * 0.15); ctx.restore();
}
function dawnGrass(ctx, W, y, t) {
  ctx.strokeStyle = '#5b7a33'; ctx.lineWidth = 2;
  for (let i = 0; i < 60; i++) { const x = rnd(i) * W; ctx.beginPath(); ctx.moveTo(x, y + 4); ctx.quadraticCurveTo(x + 4 + Math.sin(t + i) * 3, y - 10, x + 2, y - 18 - rnd(i + 1) * 10); ctx.stroke(); }
}
