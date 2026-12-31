// Bursa Kapalı Çarşısı'ndan esinlenen terk edilmiş hol: taş sivri kemerler, cam ışıklıklı tonoz, kırık vitrinler, enkaz.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CELL, COLS, DIRS, EXITS, ROWS, building, gecitler, katlar, road, yapi, START, cx, cz, debris, emirHan, hall, outdoors, props, isShop, kind, mosque, rng, rooms, route, shelters, space, stalls } from './harita';
import { bolum } from './bolum';

const rnd = rng(1396);
const pick = <T,>(a: readonly T[]) => a[Math.floor(rnd() * a.length)];
const range = (a: number, b: number) => a + rnd() * (b - a);
type G = CanvasRenderingContext2D;
const INK = '#1c1510';

// ================= çizilmiş dokular =================
function canvas(w: number, h: number, draw: (g: G) => void, repeat = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!; g.lineCap = g.lineJoin = 'round'; draw(g);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const tone = (h: number, s: number, l: number, v = 6) => `hsl(${h + (rnd() - .5) * 8} ${s + (rnd() - .5) * 6}% ${l + (rnd() - .5) * v}%)`;
function line(g: G, pts: number[][], w = 2, c = INK, wob = 0) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => { const a = x + (rnd() - .5) * wob, b = y + (rnd() - .5) * wob; if (i) g.lineTo(a, b); else g.moveTo(a, b); }); g.stroke(); }
function stain(g: G, w: number, h: number, n: number, rgb: string, a: number, r0 = 10, r1 = 90) { for (let i = 0; i < n; i++) { const x = rnd() * w, y = rnd() * h, r = range(r0, r1), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${rgb},${a * rnd()})`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); } }
function hatch(g: G, x: number, y: number, n: number, len: number, a = .35) { for (let i = 0; i < n; i++) line(g, [[x + i * 5, y], [x + i * 5 - len * .5, y + len * range(.6, 1)]], 1.3, `rgba(28,21,16,${a})`); }
function crack(g: G, x: number, y: number, len: number, w = 2) { const p = [[x, y]]; let a = range(.8, 2.3); for (let i = 0; i < len; i++) { a += range(-.7, .7); x += Math.cos(a) * 11; y += Math.sin(a) * 11; p.push([x, y]); if (rnd() < .16 && len > 5) crack(g, x, y, len * .4, w * .7); } line(g, p, w, 'rgba(28,21,16,.8)'); }

const stone = canvas(1024, 1024, g => {
  g.fillStyle = '#7d705b'; g.fillRect(0, 0, 1024, 1024);
  for (let r = 0; r < 8; r++) { let x = -((r % 2) * 90) - rnd() * 30; while (x < 1024) { const w = range(150, 260); g.fillStyle = tone(38, 21, 62, 11); g.fillRect(x + 2, r * 128 + 2, w - 4, 124); g.fillStyle = 'rgba(255,246,222,.16)'; g.fillRect(x + 4, r * 128 + 4, w - 8, 8); g.fillStyle = 'rgba(60,44,28,.18)'; g.fillRect(x + 4, r * 128 + 108, w - 8, 16); g.strokeStyle = 'rgba(42,31,22,.75)'; g.lineWidth = 3; g.strokeRect(x + 1, r * 128 + 1, w, 127); if (rnd() < .3) hatch(g, x + 20 + rnd() * 60, r * 128 + 60, 8, 40, .22); x += w; } }
  stain(g, 1024, 1024, 60, '66,50,34', .4, 30, 170); stain(g, 1024, 1024, 22, '225,214,190', .35, 20, 80); for (let i = 0; i < 9; i++) crack(g, rnd() * 1024, rnd() * 900, range(5, 13));
});
const paving = canvas(1024, 1024, g => {
  g.fillStyle = '#6d6251'; g.fillRect(0, 0, 1024, 1024);
  for (let r = 0; r < 8; r++) for (let x = (r % 2) * -110; x < 1024; x += 220) { g.fillStyle = tone(37, 14, 55, 9); g.fillRect(x + 2, r * 128 + 2, 216, 124); g.strokeStyle = 'rgba(38,29,21,.6)'; g.lineWidth = 3; g.strokeRect(x, r * 128, 220, 128); if (rnd() < .35) hatch(g, x + 30 + rnd() * 110, r * 128 + 24, 7, 46, .16); }
  stain(g, 1024, 1024, 80, '52,39,28', .42, 20, 150); for (let i = 0; i < 12; i++) crack(g, rnd() * 1024, rnd() * 900, range(4, 11), 1.6);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(35,26,19,${range(.2, .6)})`; g.beginPath(); g.ellipse(rnd() * 1024, rnd() * 1024, range(1, 5), range(1, 3), rnd() * 3, 0, 7); g.fill(); }
});
// Tonoz: koyu zemin üstünde açık geometrik geçme
const tracery = canvas(1024, 1024, g => {
  g.fillStyle = '#8c8674'; g.fillRect(0, 0, 1024, 1024); stain(g, 1024, 1024, 40, '60,58,48', .4, 40, 200);
  g.fillStyle = '#5f6257'; g.fillRect(90, 60, 844, 904);
  const S = 128; for (const [w, c] of [[17, INK], [11, '#aaa48e']] as const) { g.strokeStyle = c; g.lineWidth = w; g.save(); g.beginPath(); g.rect(90, 60, 844, 904); g.clip(); for (let y = 0; y <= 8; y++) for (let x = 0; x <= 8; x++) { const a = x * S, b = y * S; g.beginPath(); for (let k = 0; k <= 8; k++) { const t = k * Math.PI / 4 + Math.PI / 8; g.lineTo(a + Math.cos(t) * 50, b + Math.sin(t) * 50); } g.stroke(); g.beginPath(); g.moveTo(a + 46, b); g.lineTo(a + S - 46, b); g.moveTo(a, b + 46); g.lineTo(a, b + S - 46); g.moveTo(a + 34, b + 34); g.lineTo(a + S - 34, b + S - 34); g.moveTo(a + S - 34, b + 34); g.lineTo(a + 34, b + S - 34); g.stroke(); } g.restore(); g.strokeRect(90, 60, 844, 904); }
  stain(g, 1024, 1024, 60, '58,44,30', .4, 20, 130); for (let i = 0; i < 6; i++) crack(g, rnd() * 1024, rnd() * 900, range(6, 14), 3);
});
const glass = canvas(512, 512, g => {
  g.fillStyle = '#f4f2e4'; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const b = rnd(); if (b < .14) { g.fillStyle = '#8d8a7b'; g.beginPath(); for (let k = 0; k < 7; k++) g.lineTo(x * 128 + 64 + Math.cos(k * .9) * range(18, 60), y * 128 + 64 + Math.sin(k * .9) * range(18, 60)); g.fill(); } else if (b < .5) { g.fillStyle = 'rgba(150,146,124,.35)'; g.fillRect(x * 128, y * 128, 128, 128); } }
  g.strokeStyle = '#57523f'; g.lineWidth = 9; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke(); }
});

// ---- dükkân önleri: 440 x 300 birimlik çizimler
const FW = 660, FH = 450;
function shards(g: G, x: number, y: number, w: number, h: number) { // kırık cam: karanlık içeri, kenarda kalan sivri parçalar
  g.fillStyle = '#17130f'; g.fillRect(x, y, w, h);
  const side = (n: number, f: (t: number, d: number) => number[]) => { for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, q = [f(a, 0), f(b, 0), f((a + b) / 2 + range(-.05, .05), range(12, 74))]; g.fillStyle = `rgba(${pick(['150,163,158', '122,138,134', '178,184,172'])},${range(.35, .7)})`; g.beginPath(); q.forEach(p => g.lineTo(p[0], p[1])); g.closePath(); g.fill(); line(g, [...q, q[0]], 1.6, '#d9ddcf'); } };
  side(7, (t, d) => [x + t * w, y + d]); side(7, (t, d) => [x + t * w, y + h - d]); side(5, (t, d) => [x + d, y + t * h]); side(5, (t, d) => [x + w - d, y + t * h]);
}
function goods(g: G, x: number, y: number, w: number, h: number, kind: number) {
  g.fillStyle = '#211a14'; g.fillRect(x, y, w, h); const col = [['#8d3b3f', '#3f6d78', '#b08a48', '#6d4a68', '#b9ad92'], ['#a8763f', '#8c5730', '#b98d4b', '#6d4a2c'], ['#a5472c', '#b98b36', '#6b7440', '#7a4f2c'], ['#c4a24c', '#e0cf8c', '#b28c3a']][kind];
  for (let s = 1; s <= 3; s++) { const b = y + h * s / 3.15; for (let i = x + 12; i < x + w - 26;) { const q = range(16, 34), t = range(18, h / 4.6); if (rnd() < .72) { g.fillStyle = pick(col); g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); if (kind === 1) g.ellipse(i + q / 2, b - t / 2, q / 2, t / 2, 0, 0, 7); else if (kind === 3) g.arc(i + q / 2, b - q / 2, q / 2.6, 0, 5.4); else g.rect(i, b - t, q, t); if (kind !== 3) g.fill(); else { g.strokeStyle = pick(col); g.lineWidth = 4; } g.stroke(); } i += q + 4; } g.fillStyle = '#5a4430'; g.fillRect(x, b, w, 9); line(g, [[x, b], [x + w, b]], 2); }
}
const FRONTS: ((g: G) => void)[] = [
  ...[0, 1, 2].map(v => (g: G) => { // kepenk
    for (let y = 0; y < FH; y += 19) { g.fillStyle = tone(150, 4, 41, 5); g.fillRect(0, y, FW, 19); g.fillStyle = 'rgba(225,228,215,.16)'; g.fillRect(0, y + 2, FW, 4); g.fillStyle = 'rgba(15,13,10,.6)'; g.fillRect(0, y + 15, FW, 4); }
    stain(g, FW, FH, 26, '104,62,34', .6, 14, 90); stain(g, FW, FH, 20, '30,24,18', .5, 20, 110);
    if (v === 0) { g.globalAlpha = .7; for (let k = 0; k < 4; k++) { const p = []; for (let i = 0; i < 9; i++) p.push([90 + k * 115 + range(-34, 40), 160 + range(-70, 130)]); line(g, p, 7, pick(['#8e2f28', '#2c2a28', '#7e2a25'])); } g.globalAlpha = 1; }
    if (v === 1) { g.fillStyle = '#14100d'; g.beginPath(); [[150, 210], [300, 170], [470, 205], [540, 300], [455, 390], [260, 402], [130, 330]].forEach(p => g.lineTo(p[0], p[1])); g.fill(); for (let i = 0; i < 6; i++) { const y = 200 + i * 36; g.fillStyle = '#7d8078'; g.beginPath(); [[120 + i * 9, y], [560 - i * 12, y + range(-60, 50)], [560 - i * 12, y + 14 + range(-50, 40)], [120 + i * 9, y + 13]].forEach(p => g.lineTo(p[0], p[1])); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke(); } }
    if (v === 2) { g.fillStyle = '#c4b795'; g.save(); g.translate(170, 190); g.rotate(-.08); g.fillRect(-45, -60, 92, 122); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(-45, -60, 92, 122); g.fillStyle = '#7c2b26'; g.font = '700 25px Georgia'; g.textAlign = 'center'; g.fillText('KAPALI', 0, -26); for (let i = 0; i < 5; i++) line(g, [[-32, -6 + i * 13], [range(10, 34), -6 + i * 13]], 2.5, '#5a4d3a'); g.restore(); }
  }),
  ...[0, 1, 2, 3].map(v => (g: G) => { // vitrin ve kapı
    g.fillStyle = ['#4b3324', '#39423a', '#523a2b', '#4a2f22'][v]; g.fillRect(0, 0, FW, FH);
    const door = v % 2 ? 430 : 30, win = v % 2 ? 34 : 250; goods(g, win, 40, 375, 290, v);
    if (v !== 1) { g.globalAlpha = .82; shards(g, win, 40, 375, 290); g.globalAlpha = 1; goods(g, win + 95, 120, 190, 150, v); }
    shards(g, door, 40, 170, 200); g.fillStyle = '#17130f'; g.fillRect(door, 262, 170, 178); if (v === 2) { g.fillStyle = '#6b513a'; g.save(); g.translate(door + 60, 350); g.rotate(-.5); g.fillRect(-130, -13, 260, 26); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(-130, -13, 260, 26); g.restore(); }
    for (const [x, y, w, h] of [[win, 40, 375, 290], [door, 40, 170, 200], [door, 262, 170, 178]]) { g.strokeStyle = INK; g.lineWidth = 16; g.strokeRect(x, y, w, h); g.strokeStyle = '#7a5a40'; g.lineWidth = 10; g.strokeRect(x, y, w, h); }
    for (let i = 0; i < 4; i++) { g.strokeStyle = 'rgba(20,14,10,.75)'; g.lineWidth = 3; g.strokeRect(win + 14 + i * 90, 352, 76, 72); } stain(g, FW, FH, 24, '25,18,12', .5, 20, 120);
  }),
];
const FANS = [0, 1, 2, 3].map(v => (g: G) => { // kemer penceresi: ışınsal çıtalar, kırık camlar
  g.fillStyle = '#211c17'; g.fillRect(0, 0, FW, 330);
  for (let i = 0; i < 26; i++) { const x = rnd() * FW, y = rnd() * 330; if ((i + v) % 4 === 0) continue; g.fillStyle = `rgba(${pick(['120,136,132', '96,114,112', '150,158,148'])},${range(.3, .62)})`; g.beginPath(); for (let k = 0; k < 4; k++) g.lineTo(x + Math.cos(k * 1.7) * range(30, 110), y + Math.sin(k * 1.7) * range(30, 90)); g.fill(); g.strokeStyle = 'rgba(214,220,205,.6)'; g.lineWidth = 1.5; g.stroke(); }
  for (const [w, c] of [[19, INK], [12, '#6b5039']] as const) { g.strokeStyle = c; g.lineWidth = w; for (const r of [95, 200]) { g.beginPath(); g.arc(330, 330, r, Math.PI, 0); g.stroke(); } for (let k = 0; k <= 6; k++) { const a = Math.PI + k * Math.PI / 6; g.beginPath(); g.moveTo(330 + Math.cos(a) * 95, 330 + Math.sin(a) * 95); g.lineTo(330 + Math.cos(a) * 420, 330 + Math.sin(a) * 420); g.stroke(); } }
});
const frontAtlas = canvas(FW * 4, FH * 2 + 330, g => {
  FRONTS.forEach((f, i) => { g.save(); g.translate((i % 4) * FW, Math.floor(i / 4) * FH); g.beginPath(); g.rect(0, 0, FW, FH); g.clip(); f(g); g.restore(); });
  FANS.forEach((f, i) => { g.save(); g.translate(i * FW, FH * 2); g.beginPath(); g.rect(0, 0, FW, 330); g.clip(); f(g); g.restore(); });
}, false);
// ---- Ulucami Caddesi dokuları
const brick = canvas(1024, 1024, g => { // taş ve tuğla karışık eski örgü
  g.fillStyle = '#6a5a4a'; g.fillRect(0, 0, 1024, 1024);
  for (let y = 0; y < 1024;) { const st = rnd() < .42, h = st ? range(38, 58) : 17; for (let x = -rnd() * 60; x < 1024;) { const w = st ? range(50, 130) : range(52, 78); g.fillStyle = st ? tone(32, 17, 50, 14) : tone(14, 34, 41, 13); g.fillRect(x + 2, y + 2, w - 3, h - 3); if (st) { g.strokeStyle = 'rgba(35,26,20,.55)'; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, w - 1, h - 1); } x += w; } y += h; }
  stain(g, 1024, 1024, 60, '42,30,22', .42, 30, 160); stain(g, 1024, 1024, 20, '200,184,158', .3, 20, 90); for (let i = 0; i < 6; i++) crack(g, rnd() * 1024, rnd() * 900, range(6, 13), 3);
});
const lime = canvas(1024, 1024, g => { // Ulu Cami'nin kesme küfeki taşı
  g.fillStyle = '#a89d87'; g.fillRect(0, 0, 1024, 1024);
  for (let r = 0; r < 8; r++) for (let x = -rnd() * 120; x < 1024;) { const w = range(130, 270); g.fillStyle = tone(40, 17, 72, 8); g.fillRect(x + 1, r * 128 + 1, w - 2, 126); g.strokeStyle = 'rgba(70,56,42,.55)'; g.lineWidth = 2.5; g.strokeRect(x, r * 128, w, 128); for (let k = 0; k < 5; k++) { g.fillStyle = 'rgba(80,62,44,.3)'; g.beginPath(); g.ellipse(x + rnd() * w, r * 128 + rnd() * 120, range(2, 9), range(1, 4), 0, 0, 7); g.fill(); } x += w; }
  stain(g, 1024, 1024, 46, '92,74,54', .34, 30, 170); for (let i = 0; i < 5; i++) crack(g, rnd() * 1024, rnd() * 900, range(5, 12));
});
const cobble = canvas(1024, 1024, g => { // gri parke, iki açık şerit
  g.fillStyle = '#57544d'; g.fillRect(0, 0, 1024, 1024);
  for (let y = 0; y < 32; y++) for (let x = -1; x < 24; x++) { g.fillStyle = tone(42, 5, y === 10 || y === 21 ? 66 : 50, 11); g.fillRect(x * 44 + (y % 2) * 22 + 2, y * 32 + 2, 40, 28); }
  stain(g, 1024, 1024, 60, '34,28,24', .42, 20, 130); for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(30,24,18,${range(.2, .5)})`; g.fillRect(rnd() * 1024, rnd() * 1024, range(2, 9), range(1, 4)); }
});
// ---- meydan ve park dokuları
const slab = canvas(1024, 1024, g => { // büyük açık plakalar, aralarda parke şerit
  g.fillStyle = '#8d877a'; g.fillRect(0, 0, 1024, 1024);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = tone(42, 8, 66, 6); g.fillRect(x * 256 + 3, y * 256 + 3, 250, 250); if (rnd() < .5) crack(g, x * 256 + 60 + rnd() * 120, y * 256 + 20, range(6, 14), 2); }
  for (let y = 0; y < 34; y++) for (let x = 0; x < 5; x++) { g.fillStyle = tone(40, 6, 46, 11); g.fillRect(x * 26 + 2 + (y % 2) * 5, y * 30 + 2, 23, 26); }
  stain(g, 1024, 1024, 50, '48,40,32', .36, 20, 140);
});
const grass = canvas(512, 512, g => { g.fillStyle = '#5f7340'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 2600; i++) { const x = rnd() * 512, y = rnd() * 512; line(g, [[x, y], [x + range(-4, 4), y - range(5, 15)]], 1.6, tone(82, 30, 32, 24)); } for (let i = 0; i < 130; i++) { g.fillStyle = tone(38, 52, 46, 20); g.beginPath(); g.ellipse(rnd() * 512, rnd() * 512, range(3, 7), range(2, 4), rnd() * 3, 0, 7); g.fill(); } });
const rubble = canvas(512, 512, g => { g.fillStyle = '#b1a690'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 230; i++) { const x = rnd() * 512, y = rnd() * 512, w = range(14, 38), h = range(9, 22); g.fillStyle = pick([tone(205, 9, 44, 12), tone(35, 16, 54, 14), tone(20, 22, 46, 10), tone(210, 6, 56, 10)]); g.strokeStyle = 'rgba(34,28,24,.75)'; g.lineWidth = 3; g.beginPath(); for (let k = 0; k < 7; k++) g.lineTo(x + Math.cos(k * .9) * w * range(.75, 1), y + Math.sin(k * .9) * h * range(.75, 1)); g.closePath(); g.fill(); g.stroke(); } });
const stripe = canvas(1024, 1024, g => { // Emir Han: bir sıra taş, iki sıra ince tuğla
  g.fillStyle = '#9b8b74'; g.fillRect(0, 0, 1024, 1024);
  for (let y = 0; y < 1024; y += 64) { for (let x = -rnd() * 80; x < 1024;) { const w = range(60, 130); g.fillStyle = tone(36, 17, 57, 10); g.fillRect(x + 2, y + 2, w - 4, 31); x += w; } for (const o of [36, 50]) for (let x = -(o === 50 ? 24 : 0); x < 1024; x += 48) { g.fillStyle = tone(14, 38, 44, 11); g.fillRect(x + 2, y + o, 44, 10); } }
  stain(g, 1024, 1024, 60, '48,36,26', .42, 30, 150);
});
const leaves = canvas(512, 512, g => { // çınar yaprağı kümesi, saydam zemin
  g.clearRect(0, 0, 512, 512); for (let i = 0; i < 150; i++) { const a = rnd() * 6.3, r = 205 * Math.sqrt(rnd()), x = 256 + Math.cos(a) * r, y = 256 + Math.sin(a) * r, s = range(20, 40), o = rnd() * 6; g.fillStyle = pick([tone(74, 34, 35, 12), tone(62, 38, 41, 12), tone(46, 52, 48, 12), tone(86, 30, 29, 10)]); g.strokeStyle = 'rgba(26,26,14,.9)'; g.lineWidth = 2.5; g.beginPath(); for (let k = 0; k < 10; k++) { const q = o + k * Math.PI / 5, l = k % 2 ? s * .45 : s * (k === 0 ? 1.1 : .92); g.lineTo(x + Math.cos(q) * l, y + Math.sin(q) * l); } g.closePath(); g.fill(); g.stroke(); }
}, false);
const clouds = canvas(2048, 512, g => {
  const q = g.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, '#6f7a80'); q.addColorStop(.62, '#a9aca4'); q.addColorStop(1, '#c9c2ad'); g.fillStyle = q; g.fillRect(0, 0, 2048, 512);
  for (let i = 0; i < 90; i++) { const x = rnd() * 2048, y = range(40, 400), w = range(60, 260), h = w * range(.12, .24); for (const [dy, c] of [[7, 'rgba(80,86,90,.1)'], [0, 'rgba(214,211,198,.16)']] as const) for (const o of [-2048, 0, 2048]) { g.fillStyle = c; g.beginPath(); for (let k = 0; k < 6; k++) g.ellipse(x + o + (k - 2.5) * w * .28, y + dy + Math.sin(k * 2 + i) * h * .4, w * .24, h * (.7 + .3 * Math.sin(k + i)), 0, 0, 7); g.fill(); } }
}, false);
const NAMES = ['BURSA KAPALI ÇARŞI', 'TARİHİ KAPALI ÇARŞI', 'KUYUMCU', 'İPEKÇİ', 'HAVLUCU', 'BAKIRCI', 'BIÇAKÇI', 'KESTANE ŞEKERİ', 'BAHARATÇI', 'ÇEYİZCİ', 'KASAP', 'KİTAPÇI', 'ATATÜRK CADDESİ', 'ULUCAMİ CADDESİ', 'EMİR HAN', 'ÇAY OCAĞI', 'ECZANE', 'DÖNERCİ', 'PASTANE', 'AYAKKABI', 'FOTOĞRAFÇI', 'KURUYEMİŞ', 'TUHAFİYE', 'TELEFONCU', 'BERBER', 'SALTANAT KAPISI', 'ALTIPARMAK', 'YUKARI KAT', 'AŞAĞI', 'DIŞARI', ...(bolum.binalar ?? []).map(b => b.ad), ...bolum.yapilar.flatMap(y => y.tabela ? [y.tabela] : []), ...shelters.map(h => h.name), ...EXITS.map(e => e.ad)];
const SIGNS = [...NAMES, '↑  ÇIKIŞ', '←  ÇIKIŞ', 'ÇIKIŞ  →'], EXIT_SIGN = NAMES.length;
const signAtlas = canvas(1024, SIGNS.length * 88, g => { g.scale(1, .55);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  SIGNS.forEach((t, i) => {
    const exit = i >= EXIT_SIGN, y = i * 160; g.save(); g.beginPath(); g.rect(0, y, 1024, 160); g.clip(); g.fillStyle = exit ? '#1d5a3c' : pick(['#4a2c1e', '#553423', '#43281c']); g.fillRect(0, y, 1024, 160);
    g.translate(0, y); stain(g, 1024, 160, 16, '20,12,8', .55, 20, 120); if (!exit) stain(g, 1024, 160, 6, '140,96,58', .5, 10, 60); g.strokeStyle = INK; g.lineWidth = 14; g.strokeRect(0, 0, 1024, 160); g.strokeStyle = exit ? '#cfd8c4' : '#8c6a3e'; g.lineWidth = 5; g.strokeRect(16, 16, 992, 128);
    g.font = `700 ${t.length > 14 ? 76 : 100}px Georgia, serif`; g.lineWidth = 10; g.strokeStyle = INK; g.strokeText(t, 512, 86); g.fillStyle = exit ? '#eef2e2' : '#d9b869'; g.fillText(t, 512, 86);
    g.globalAlpha = .8; for (let k = 0; k < 7; k++) crack(g, rnd() * 1024, rnd() * 60, 5, 2); g.restore();
  });
}, false);
const flagTex = canvas(384, 256, g => {
  g.fillStyle = '#a02624'; g.fillRect(0, 0, 384, 256); g.fillStyle = '#ece4d2'; g.beginPath(); g.arc(142, 128, 64, 0, 7); g.fill(); g.fillStyle = '#a02624'; g.beginPath(); g.arc(158, 128, 51, 0, 7); g.fill();
  g.fillStyle = '#ece4d2'; g.beginPath(); for (let k = 0; k < 10; k++) { const a = Math.PI + k * Math.PI / 5, r = k % 2 ? 12.5 : 32; g.lineTo(230 + Math.cos(a) * r, 128 + Math.sin(a) * r); } g.fill(); stain(g, 384, 256, 26, '40,20,14', .4, 14, 80);
}, false);

// ================= parça toplama =================
class Batch {
  private parts = new Map<number, THREE.BufferGeometry[]>();
  add(geo: THREE.BufferGeometry, m: THREE.Matrix4, color: THREE.ColorRepresentation = '#fff', dim = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(m);
    const c = new THREE.Color(color).multiplyScalar(dim), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(a, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); const key = Math.floor((m.elements[14] - 6) / 24) * 1000 + Math.floor(m.elements[12] / 30);
    if (!this.parts.has(key)) this.parts.set(key, []); this.parts.get(key)!.push(g);
  }
  build(scene: THREE.Object3D, mat: THREE.Material, cast: boolean, name = '') {
    for (const list of this.parts.values()) { const mesh = new THREE.Mesh(mergeGeometries(list), mat); mesh.castShadow = cast; mesh.receiveShadow = true; mesh.name = name; scene.add(mesh); for (const g of list) g.dispose(); }
  }
}
const BOX = new THREE.BoxGeometry(1, 1, 1), BALL = new THREE.SphereGeometry(1, 14, 10), ROLL = new THREE.CylinderGeometry(1, 1, 1, 10), RING = new THREE.TorusGeometry(1, .07, 5, 20), ROCK = new THREE.DodecahedronGeometry(1, 0);

/** Yan sokakların çapraz tonozu. */
export const vault = (u: number, v: number) => 4.5 + 2 * Math.sqrt(Math.max(0, 1 - Math.min(u * u, v * v)));
const SPRING = 6.7, RISE = 4.6, SKY = 1.7; // ana holün tonozu
const arc = (x: number) => SPRING + RISE * Math.sqrt(Math.max(0, 1 - x * x / 36));
export type Lamp = THREE.Vector3;

const HALF = 2.15, ARCH0 = 3.85, APEX = 6.02;
/** Sivri kemer çizgisi, soldan sağa. e: dışa kaydırma */
const pointed = (e = 0) => { const p: THREE.Vector2[] = []; for (let i = 0; i <= 16; i++) { const t = i / 16, s = t <= .5 ? -1 : 1, k = t <= .5 ? t * 2 : (1 - t) * 2; p.push(new THREE.Vector2(s * (HALF + e) * (1 - k ** 1.75), ARCH0 + (APEX + e * 1.5 - ARCH0) * Math.sin(k * 1.2) / Math.sin(1.2))); } return p; };
const uvScale = (g: THREE.BufferGeometry, k: number, du = 0, dv = 0) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * k + du, u.getY(i) * k + dv); return g; };
const extrude = (pts: THREE.Vector2[], depth: number, z: number) => uvScale(new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth, bevelEnabled: false, curveSegments: 1 }).translate(0, 0, z), .25);
const V = (x: number, y: number) => new THREE.Vector2(x, y);
const BAY = extrude([V(-3, 0), V(-HALF, 0), ...pointed(), V(HALF, 0), V(3, 0), V(3, SPRING), V(-3, SPRING)], .5, -.5);
const TRIM = extrude([...pointed(.04), V(HALF + .04, ARCH0 - .2), V(HALF + .32, ARCH0 - .2), ...pointed(.32).reverse(), V(-HALF - .32, ARCH0 - .2), V(-HALF - .04, ARCH0 - .2)], .16, 0);
const PASS = extrude([V(-3, 4.5), ...Array.from({ length: 15 }, (_, i) => V(-3 + (i + .5) * 6 / 15, vault(0, (-3 + (i + .5) * 6 / 15) / 3))), V(3, 4.5), V(3, SPRING), V(-3, SPRING)], .5, -.5); // yan sokağın hole açıldığı yer
const ring = (r0: number, r1: number, y: number, depth: number) => { const p: THREE.Vector2[] = []; for (let i = 0; i <= 14; i++) { const a = Math.PI * i / 14; p.push(V(Math.cos(a) * r1, y + Math.sin(a) * r1)); } for (let i = 14; i >= 0; i--) { const a = Math.PI * i / 14; p.push(V(Math.cos(a) * r0, y + Math.sin(a) * r0)); } return extrude(p, depth, 0); };
const TALL = 7.6, WIN = 1.55, WINY = 4.45; // tuğla cephe: altta dükkân, saçağın üstünde yarım daire pencere
const BRICK = (() => { const s = new THREE.Shape([V(-3, 0), V(-HALF, 0), V(-HALF, 3.75), V(HALF, 3.75), V(HALF, 0), V(3, 0), V(3, TALL), V(-3, TALL)]); const h = new THREE.Path(); h.absarc(0, WINY, WIN, 0, Math.PI, false); h.closePath(); s.holes.push(h); return uvScale(new THREE.ExtrudeGeometry(s, { depth: .5, bevelEnabled: false, curveSegments: 12 }).translate(0, 0, -.5), .25); })();
const BRICK_ARCH = ring(WIN, WIN + .42, WINY, .07), BLIND = ring(2.25, 2.6, 4, .14), SMALL = ring(.62, .86, 9.3, .1);
const LIME = (() => { const g = new THREE.PlaneGeometry(6, 13), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, u.getX(i) * 1.5, u.getY(i) * 3.25); return g.translate(0, 6.5, 0); })();
const LEAF = new THREE.PlaneGeometry(1, 1), HEX = new THREE.CylinderGeometry(1, 1, 1, 6), TUBE12 = new THREE.CylinderGeometry(1, 1, 1, 16);
const cut = (w: number, h: number, u0: number, v0: number, u1: number, v1: number) => { const g = new THREE.PlaneGeometry(w, h), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, u0 + u.getX(i) * (u1 - u0), v0 + u.getY(i) * (v1 - v0)); return g; };
const AH = FH * 2 + 330;
const FRONT_GEO = FRONTS.map((_, i) => cut(HALF * 2, 3.05, (i % 4) / 4, 1 - (Math.floor(i / 4) + 1) * FH / AH, (i % 4 + 1) / 4, 1 - Math.floor(i / 4) * FH / AH));
const FAN_GEO = FANS.map((_, i) => cut(HALF * 2, 2.35, i / 4, 0, (i + 1) / 4, 330 / AH));
const signGeo = (i: number, w: number, h: number) => cut(w, h, 0, 1 - (i + 1) / SIGNS.length, 1, 1 - i / SIGNS.length);
/** Hafif dalgalı kumaş parçası. */
const cloth = (w: number, h: number, wave: number) => { const g = new THREE.PlaneGeometry(w, h, 8, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 9 + p.getY(i) * 3 + wave) * .045 * (1 - p.getY(i) / h)); g.computeVertexNormals(); return g; };

/** Taş kutunun dokusu ölçüsüne göre döşenir, uzamaz. */
function uvBox(s: number[]) { const g = BOX.clone(), u = g.attributes.uv, du = rnd(), dv = rnd(); for (let i = 0; i < 24; i++) { const f = i >> 2, w = f < 2 ? s[2] : s[0], h = f === 2 || f === 3 ? s[2] : s[1]; u.setXY(i, u.getX(i) * w / 4 + du, u.getY(i) * h / 4 + dv); } return g; }

/** Hareketli parçalar: çarşıyla aynı malzemeyle, ayrı grup olarak kurulur. */
export const parca = { araba: (_renk: string): THREE.Group => new THREE.Group(), tramvay: (): THREE.Group => new THREE.Group() };
export function buildBazaar(scene: THREE.Scene): Lamp[] {
  const rock = new Batch(), wood = new Batch(), front = new Batch(), signs = new Batch(), ceil = new Batch(), sky = new Batch(), white = new Batch(), flags = new Batch(), fabric = new Batch(), bricks = new Batch(), limes = new Batch(), ground = new Batch(), tavan = new Batch(), room = new Batch(), lead = new Batch(), slabs = new Batch(), lawn = new Batch(), rough = new Batch(), han = new Batch(), leaf = new Batch();
  const lamps: Lamp[] = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), frame = new THREE.Matrix4();
  let dim = 1;
  let ayri: Map<Batch, Batch> | null = null; const sec = (b: Batch) => { if (!ayri) return b; let q = ayri.get(b); if (!q) ayri.set(b, q = new Batch()); return q; };
  const put = (b: Batch, geo: THREE.BufferGeometry, color: THREE.ColorRepresentation, p: number[], s: number[] = [1, 1, 1], r: number[] = [0, 0, 0]) => {
    M.compose(new THREE.Vector3(p[0], p[1], p[2]), Q.setFromEuler(E.set(r[0], r[1], r[2])), new THREE.Vector3(s[0], s[1], s[2])).premultiply(frame);
    sec(b).add(b === rock && geo === BOX ? uvBox(s) : geo, M, color, dim);
  };
  const bar = (color: string, a: number[], b: number[], t: number, t2 = t) => { // iki nokta arasında çubuk
    const A = new THREE.Vector3(...a as [number, number, number]), B = new THREE.Vector3(...b as [number, number, number]), d = B.clone().sub(A);
    M.compose(A.add(B).multiplyScalar(.5), Q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), new THREE.Vector3(t, d.length(), t2)).premultiply(frame); sec(wood).add(BOX, M, color, dim);
  };

  // ---- zemin
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(COLS * CELL, (ROWS + 8) * CELL), new THREE.MeshStandardMaterial({ map: paving, roughness: .93 }));
  paving.repeat.set(COLS, ROWS + 8); floor.rotation.x = -Math.PI / 2; floor.position.set(cx((COLS - 1) / 2), 0, cz(ROWS / 2)); floor.receiveShadow = true; scene.add(floor);

  // ---- yan sokak tonozu
  const cross = new THREE.PlaneGeometry(CELL, CELL, 14, 14).rotateX(Math.PI / 2);
  { const p = cross.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, vault(p.getX(i) / 3, p.getZ(i) / 3)); cross.computeVertexNormals(); }
  for (const { c, r } of rooms) if (kind(c, r) === 'c') ceil.add(cross, M.makeTranslation(cx(c), 0, cz(r)), '#cfc6b2', .62);

  // ---- ana hol tonozu: her sırada iki kanat, ortada cam ışıklık
  const wing = (s: number) => {
    const g = new THREE.PlaneGeometry(1, CELL, 12, 1), p = g.attributes.position, u = g.attributes.uv, t0 = Math.acos(SKY / 6);
    for (let i = 0; i < p.count; i++) { const k = p.getX(i) + .5, a = k * t0, z = p.getY(i); p.setXYZ(i, s * 6 * Math.cos(a), SPRING + RISE * Math.sin(a), z); u.setXY(i, k, z / CELL + .5); } g.computeVertexNormals(); return g;
  };
  const wings = [wing(-1), wing(1)], pane = new THREE.PlaneGeometry(1.95, CELL).rotateX(Math.PI / 2), slit = new THREE.PlaneGeometry(1.7, .95).rotateX(Math.PI / 2);
  const holR = rooms.filter(q => hall(q.c, q.r)).map(q => q.r), H0 = Math.min(...holR), H1 = Math.max(...holR), hasHall = holR.length > 0; // ana hol 26. ve 27. sütunlarda durur
  if (hasHall) for (let r = H0; r <= H1; r++) {
    frame.makeTranslation(0, 0, cz(r)); dim = 1; const top = arc(SKY);
    for (const w of wings) put(ceil, w, '#fff', [0, 0, 0]);
    for (const s of [-1, 1]) {
      put(sky, pane, '#fff', [s * .87, top + .42, 0], [1, 1, 1], [0, 0, -s * .45]);
      put(rock, BOX, '#8f8570', [s * SKY, top - .02, 0], [.22, .3, CELL]);
      const a = .62, x = 6 * Math.cos(a), y = SPRING + RISE * Math.sin(a), n = Math.atan2(Math.sin(a) / RISE, Math.cos(a) / 6); put(white, slit, '#efead6', [s * (x - .06), y - .06, 0], [1, 1, 1], [0, 0, s * (n - Math.PI / 2)]);
      put(rock, BOX, '#a99d84', [s * 5.86, SPRING, 0], [.5, .3, CELL]); // korniş
      for (let i = 0; i < 9; i++) { const q = (i + .5) / 9 * Math.PI / 2, X = 5.85 * Math.cos(q), Y = SPRING + (RISE - .12) * Math.sin(q); put(rock, BOX, '#b5a98f', [s * X, Y, 3], [.34, 1.06, .62], [0, 0, s * Math.atan2(5.85 * Math.sin(q), (RISE - .12) * Math.cos(q))]); }
    }
    if (r % 2) { put(wood, BOX, '#3c3a33', [0, SPRING + .1, 3], [11.6, .09, .09]); for (const x of [-3, 0, 3]) put(wood, BOX, '#3c3a33', [x, (arc(x) + SPRING) / 2, 3], [.05, arc(x) - SPRING, .05]); }
  }

  // ---- Ulucami Caddesi: tuğla kemerli dükkân
  const canopy = () => { // ahşap saçak
    put(wood, BOX, '#35281d', [0, 3.86, 1.72], [6, .14, .1]); put(wood, BOX, '#35281d', [0, 4.08, .1], [6, .14, .12]);
    for (let x = -2.7; x <= 2.8; x += 1.35) { put(wood, BOX, '#4a3524', [x, 3.98, .95], [.1, .13, 1.75], [.13, 0, 0]); bar('#6f6a5e', [x, 4.1, 1.5], [x, 5.4, .05], .025); }
    put(wood, BOX, '#5b625e', [0, 4.06, .92], [5.96, .025, 1.66], [.13, 0, 0]);
  };
  function brickShop(n: number) {
    put(bricks, BRICK, '#fff', [0, 0, 0]); put(bricks, BRICK_ARCH, '#d79a80', [0, 0, 0]); canopy();
    put(front, FRONT_GEO[Math.floor(rnd() * FRONTS.length)], '#fff', [0, 1.52, -.42]); put(front, FAN_GEO[n % 4], '#fff', [0, WINY + .8, -.4], [.75, .72, 1]);
    put(wood, BOX, '#3b2619', [0, 3.4, -.14], [HALF * 2, .7, .34]); put(signs, signGeo([3, 11, 4, 8, 7, 9, 5][n % 7], 3.7, .56), '#fff', [0, 3.4, .05]);
    for (let k = 0; k < 3; k++) put(bricks, uvBox([6.1, .14, .3]), pick(['#c98f72', '#b57d62']), [0, TALL + .07 + k * .13, .06 + k * .07], [6.1, .14, .3 + k * .12]);
    if (n % 3) { for (let k = 0; k < 3; k++) { put(wood, BOX, '#6b4d33', [range(-1.7, 1.7), .35 + k * .02, .55 + k * .1], [1.1, .06, .5], [.35, 0, 0]); } for (let k = 0; k < 9; k++) put(wood, BOX, pick(['#8d4a52', '#3f6d78', '#b7a988', '#a5472c', '#6b7440']), [range(-2, 2), .46 + rnd() * .06, .5 + rnd() * .2], [.2, .05, .28], [.35, range(-.3, .3), 0]); }
    for (let k = 0; k < 4; k++) { const s = range(.06, .17); put(rock, ROCK, '#8d7a66', [range(-2.8, 2.8), s * .5, range(.2, 1.3)], [s * 1.3, s, s], [rnd() * 3, rnd() * 3, 0]); }
  }
  // ---- Ulu Cami'nin dış duvarı: kör kemer, demir parmaklıklı pencere, üstte küçük pencere, taç kapı
  function mosqueWall(c: number, r: number, i: number) {
    put(limes, LIME, '#fff', [0, 0, 0]); put(limes, uvBox([6, .5, .5]), '#e9e2d0', [0, .25, .12], [6, .5, .5]); put(limes, uvBox([6, .35, .5]), '#d9d0bb', [0, 13.1, .12], [6, .35, .5]);
    if ((i === 0 && c === 6) || (i === 1 && r === yapi('cami')!.r0 + 5) || (i === 2 && c === 7)) {
      put(limes, uvBox([4.6, 8.6, .7]), '#efe8d8', [0, 4.3, .3], [4.6, 8.6, .7]); put(wood, BOX, '#17120e', [0, 2.6, .66], [2.6, 5.2, .02]); put(limes, ring(1.3, 1.75, 5.1, .14), '#fff', [0, 0, .62]); put(wood, BOX, '#1c5a43', [0, 2.3, .69], [2.3, 4.2, .06]); for (let k = 0; k < 6; k++) put(wood, BOX, k % 2 ? '#26704f' : '#174a38', [-.95 + k * .38, 2.2, .72], [.2, 4, .05]); // yeşil perde
     
      for (let k = 0; k < 4; k++) put(limes, uvBox([4.4 + k * .5, .17, .4]), '#e6dfcd', [0, .6 - k * .17, .9 + k * .36], [4.4 + k * .5, .18, .4]); return;
    }
    put(limes, BLIND, '#e4dcc8', [0, 0, 0]); for (const s of [-1, 1]) put(limes, uvBox([.35, 3.9, .14]), '#e4dcc8', [s * 2.43, 2.05, .07], [.35, 3.9, .14]);
    put(limes, uvBox([2.2, 2.6, .16]), '#f2ede0', [0, 2.45, .08], [2.2, 2.6, .16]); put(wood, BOX, '#1b201d', [0, 2.45, .17], [1.6, 2, .02]); for (let k = 0; k < 6; k++) { put(wood, BOX, '#3d6455', [-.68 + k * .272, 2.45, .21], [.035, 2, .035]); put(wood, BOX, '#3d6455', [0, 1.62 + k * .33, .22], [1.6, .035, .035]); }
    for (const s of [-1, 1]) { // tepede çift petek pencere
      put(wood, BOX, '#4e5653', [s * 1.05, 9.2, .02], [1.1, 2.4, .03]); put(wood, TUBE12, '#4e5653', [s * 1.05, 10.4, .02], [.55, .03, .55], [Math.PI / 2, 0, 0]); for (let k = 0; k < 9; k++) for (let q = 0; q < 4; q++) put(wood, HEX, '#c5bfae', [s * 1.05 - .41 + q * .275, 8.15 + k * .3, .05], [.115, .04, .115], [Math.PI / 2, 0, 0]); put(limes, uvBox([1.4, .16, .24]), '#e4dcc8', [s * 1.05, 7.95, .1], [1.4, .16, .24]);
    }
    put(limes, uvBox([4.9, .2, .2]), '#dcd3be', [0, 6.75, .1], [4.9, .2, .2]); void r;
  }
  // ---- Emir Han: tek katlı almaşık cephe, sivri kemerli pencereler, bacalar
  function hanWall(r: number, i: number) {
    const H = 5.4, door = i === 3 && r === yapi('emirhan')!.r0 + 4; { const g = new THREE.PlaneGeometry(6, H).translate(0, H / 2, 0); uvScale(g, 1); const u = g.attributes.uv; for (let k = 0; k < 4; k++) u.setXY(k, u.getX(k) * 1.5, u.getY(k) * 1.35); put(han, g, '#fff', [0, 0, 0]); }
    for (const x of door ? [0] : [-1.5, 1.5]) {
      const w = door ? 1.7 : 1.05, h = door ? 2.9 : 1.75, y = door ? 1.45 : 1.95; put(limes, uvBox([w + .36, h + .36, .16]), '#e6dfce', [x, y, .06], [w + .36, h + .36, .16]); put(wood, BOX, '#14110e', [x, y, .15], [w, h, .02]);
      if (!door) { for (let k = 0; k < 4; k++) put(wood, BOX, '#4a4038', [x - .39 + k * .26, y, .18], [.03, h, .03]); for (let k = 0; k < 6; k++) put(wood, BOX, '#4a4038', [x, y - .73 + k * .29, .19], [w, .03, .03]); }
      const top = y + h / 2 + .22, R = w / 2 + .32; for (let k = 0; k < 13; k++) { const t = k / 12, s = t < .5 ? -1 : 1, q = t < .5 ? t * 2 : (1 - t) * 2, X = s * R * (1 - q ** 1.7), Y = top + .95 * Math.sin(q * 1.2); put(wood, BOX, k % 2 ? '#a5593f' : '#cdbfa2', [x + X, Y, .06], [.13, .34, .12], [0, 0, -s * (1 - q) * 1.15 - s * .25]); }
    }
    for (let k = 0; k < 24; k++) put(wood, BOX, k % 2 ? '#9c5740' : '#b46c50', [-2.88 + k * .25, H - .32, .08], [.12, .16, .2], [0, Math.PI / 4, 0]);
    put(lead, BOX, '#8f979a', [0, H + .06, .05], [6.05, .14, .9]); put(lead, BOX, '#a2a9aa', [0, H + .3, -1.1], [6.05, .1, 2.4], [.2, 0, 0]);
    for (const x of [-1.7, 1.2]) { put(bricks, uvBox([.8, 1.7, .8]), '#e0a48a', [x, H + 1.35, -1.9], [.8, 1.7, .8]); put(wood, BOX, '#1d1613', [x, H + 2.3, -1.9], [.6, .3, .6]); for (const a of [-.34, .34]) for (const b of [-.34, .34]) put(bricks, BOX, '#c98f72', [x + a, H + 2.3, -1.9 + b], [.12, .34, .12]); put(lead, new THREE.ConeGeometry(.72, .5, 4).rotateY(Math.PI / 4), '#6d6459', [x, H + 2.72, -1.9]); }
    put(lead, new THREE.SphereGeometry(1, 16, 7, 0, Math.PI * 2, 0, Math.PI / 2), '#a5adae', [0, H + .5, -4.6], [2.4, 1.5, 2.4]);
    if (door) { put(signs, signGeo(14, 1.9, .36), '#fff', [0, 3.35, .2]); put(wood, ROLL, '#33261b', [0, 5.0, .75], [.03, 1.7, .03], [0, 0, Math.PI / 2]); const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute([-.8, 0, 0, 0, -1.75, 0, .8, 0, 0], 3)); t.setAttribute('uv', new THREE.Float32BufferAttribute([.05, .88, .42, .0, .8, .88], 2)); t.computeVertexNormals(); put(flags, t, '#fff', [0, 5, .75]); for (const s of [-1.35, 1.35]) put(limes, uvBox([.4, 1.2, 2]), '#efe9da', [s, .6, 1.1], [.4, 1.2, 2]); }
  }
  // ---- ahşap karkaslı, cumbalı eski Bursa evi: altı dükkân
  function timberHouse(n: number) {
    const wallC = pick(['#d9ccb0', '#cfc4ad', '#c9b48e', '#b9b7a6']), W = '#46311f'; put(bricks, BRICK, '#e9ddcb', [0, 0, -.02]); put(front, FRONT_GEO[Math.floor(rnd() * FRONTS.length)], '#fff', [0, 1.52, -.42]);
    put(wood, BOX, '#3b2619', [0, 3.4, -.1], [HALF * 2, .7, .4]); put(signs, signGeo(n % 5 === 0 ? 15 : [4, 3, 9, 7, 11][n % 5], 3.7, .56), '#fff', [0, 3.4, .12]);
    put(fabric, BOX, pick(['#7d3530', '#35524e', '#5c5340', '#6a5a72']), [0, 3.02, .8], [4.6, .04, 1.5], [.3, 0, 0]);
    for (const [y, h, z] of [[3.95, 2.7, .55], [6.65, 2.6, .85]]) {
      put(wood, BOX, wallC, [0, y + h / 2, z - .35], [6, h, .9]); for (const yy of [y + .07, y + h - .07]) put(wood, BOX, W, [0, yy, z + .11], [6.04, .16, .06]); for (const x of [-2.93, -1.02, 1.02, 2.93]) put(wood, BOX, W, [x, y + h / 2, z + .11], [.13, h, .05]);
      for (const x of [-1.97, 0, 1.97]) { put(wood, BOX, '#1b1e1f', [x, y + 1.4, z + .11], [.92, 1.4, .02]); for (const s of [-.49, .49]) put(wood, BOX, W, [x + s, y + 1.4, z + .13], [.09, 1.5, .05]); put(wood, BOX, W, [x, y + 1.4, z + .13], [.05, 1.4, .04]); put(wood, BOX, W, [x, y + .66, z + .14], [1.1, .09, .1]); if (rnd() < .3) put(wood, BOX, '#8e9b9a', [x + .15, y + 1.7, z + .125], [.4, .6, .01], [0, 0, .4]); }
      for (const x of [-2.6, 2.6]) bar(W, [x, y - .62, .05], [x, y - .04, z], .12);
    }
    put(wood, BOX, '#5b3b28', [0, 9.36, .75], [6.1, .1, 1.7]); put(lead, BOX, '#8a4a33', [0, 9.75, -.4], [6.1, .14, 3.6], [.26, 0, 0]);
  }
  // ---- apartman: altta dükkân, üstte balkonlu katlar. Altıparmak ve Cemal Nadir böyledir.
  const FLATS = ['#c9bda6', '#b9ada0', '#cdb99a', '#a9b0ac', '#c4a58c', '#bfc0b2'], MODERN = [16, 17, 18, 19, 20, 21, 22, 23, 24];
  function apartman(n: number, kat: number, renk: string, tabela?: string, kapi = false) {
    if (kapi) { put(limes, uvBox([3.6, 3, .6]), '#efe6d2', [0, 1.5, .12], [3.6, 3, .6]); put(wood, BOX, '#1d4a3a', [0, 1.25, .44], [2.3, 2.5, .06]); put(wood, BOX, '#0f1412', [0, 1.35, .48], [1.9, 2, .04]); for (const x of [-.02, .02]) put(wood, BOX, '#c79a42', [x * 6, 1.2, .52], [.05, .5, .05]); for (const x of [-1.55, 1.55]) put(white, BALL, '#7dffb0', [x, 2.7, .55], [.12, .16, .12]); put(wood, BOX, '#8c2f2a', [0, .012, 1.5], [2, .02, 2]); lamps.push(new THREE.Vector3(0, 2.6, 1.6).applyMatrix4(frame)); }
    const H = 3.9, F = 3, top = H + (kat - 1) * F, sari = pick(['#8d3b34', '#2f5d6a', '#5a6b3a', '#7a5a2c', '#444a5a']);
    put(wood, BOX, '#8f877a', [-2.6, H / 2, -.3], [.8, H, .7]); put(wood, BOX, '#8f877a', [2.6, H / 2, -.3], [.8, H, .7]); put(front, FRONT_GEO[Math.floor(rnd() * FRONTS.length)], '#fff', [0, 1.52, -.42]);
    put(wood, BOX, sari, [0, 3.42, -.02], [5.98, .86, .34]); put(signs, signGeo(tabela ? Math.max(0, NAMES.indexOf(tabela)) : MODERN[(n * 5) % MODERN.length], 3.9, .6), '#fff', [0, 3.42, .17]);
    if (n % 2) put(fabric, BOX, pick(['#8c3a32', '#3b6170', '#6a6a3c', '#b09a6a']), [0, 2.86, .8], [4.7, .04, 1.5], [.28, 0, 0]);
    put(wood, BOX, renk, [0, (H + top) / 2, -.35], [6, top - H, .7]);
    for (let k = 0; k < kat - 1; k++) {
      const y = H + k * F; put(wood, BOX, '#7f7668', [0, y + .07, .03], [6, .16, .14]);
      for (const x of [-1.5, 1.5]) { put(wood, BOX, '#e4dccb', [x, y + 1.55, .02], [1.62, 1.66, .06]); put(wood, BOX, rnd() < .16 ? '#0f0d0c' : pick(['#2a3438', '#35424a', '#242b2e']), [x, y + 1.55, .05], [1.42, 1.46, .05]); put(wood, BOX, '#d8d0be', [x, y + 1.55, .08], [.06, 1.46, .03]); }
      if ((n + k) % 2) { const x = pick([-1.5, 1.5]); put(wood, BOX, '#a79d8c', [x, y + .12, .62], [2.5, .14, 1.2]); put(wood, BOX, '#4b4a46', [x, y + 1.06, 1.18], [2.5, .05, .05]); for (let q = 0; q < 8; q++) put(wood, BOX, '#4b4a46', [x - 1.2 + q * .343, y + .6, 1.18], [.035, .9, .035]); if (rnd() < .5) put(fabric, cloth(1.1, .8, q0++), pick(['#a34a42', '#4a7f9c', '#cfc2a0', '#6f7d4a']), [x + range(-.5, .5), y + 1.05, 1.22]); }
      else if (rnd() < .6) put(wood, BOX, '#d2d0c6', [pick([-.1, .1]), y + 1, .2], [.7, .5, .3]);
    }
    put(wood, BOX, '#7f7668', [0, top + .12, -.1], [6.05, .34, .9]); if (rnd() < .4) { put(wood, ROLL, '#8c9396', [range(-2, 2), top + .9, -1.8], [.6, 1.2, .6]); bar('#4b4a46', [1.6, top, -1], [1.6, top + 2.4, -1], .04); }
    for (let k = 0; k < 3; k++) { const s = range(.06, .16); put(rock, ROCK, '#8d8478', [range(-2.8, 2.8), s * .5, range(.2, 1.2)], [s * 1.3, s, s], [rnd() * 3, rnd() * 3, 0]); }
  }
  let q0 = 0;
  // ---- Tophane surları: moloz taş duvar, tuğla kuşak, mazgal, burç; Saltanat Kapısı ve arkada saat kulesi
  function surWall(c: number) {
    const y = yapi('sur')!, orta = Math.floor((y.c0 + y.c1) / 2) - 1, kapi = c === orta, burc = (c - y.c0) % 5 === 1 && !kapi, H = 9.4;
    const duvar = (w: number, h: number, d: number, x: number, z: number) => { put(rough, uvBox([w * 1.6, h * 1.6, d * 1.6]), '#e6dcc6', [x, h / 2, z], [w, h, d]); for (const q of [2.6, 5.4, 8]) if (q < h) for (const e of [0, .2]) put(wood, BOX, '#a5644a', [x, q + e, z], [w + .04, .11, d + .04]); for (let k = 0, m = Math.round(w / 1.5); k < m; k++) { const X = x - w / 2 + (k + .5) * w / m; put(rough, uvBox([1.3, 1.7, 1]), '#ddd2ba', [X, h + .5, z + d / 2 - .3], [.86, 1.1, .56]); put(wood, BOX, '#b9ad96', [X, h + 1.1, z + d / 2 - .3], [.96, .12, .66]); } };
    if (kapi) { for (const x of [-2.35, 2.35]) duvar(1.3, H + 1.6, 1.5, x, -.4); put(rough, uvBox([5.4, 7, 2]), '#e6dcc6', [0, 7.7, -.4], [3.4, 4.4, 1.3]); put(wood, BOX, '#14100c', [0, 2.8, -.7], [3.4, 5.6, .06]); put(limes, ring(1.36, 1.78, 4.1, .3), '#fff', [0, 0, .25]); for (const x of [-1.57, 1.57]) put(limes, uvBox([.42, 4.1, .4]), '#e8e0cf', [x, 2.05, .2], [.42, 4.1, .4]); put(wood, BOX, '#4a3120', [0, 2.05, -.6], [2.7, 4.1, .1]); for (let k = 0; k < 5; k++) for (let q = 0; q < 6; q++) put(wood, BOX, '#8b7448', [-1.1 + k * .55, .5 + q * .65, -.52], [.09, .09, .06]); put(signs, signGeo(NAMES.indexOf('SALTANAT KAPISI'), 3, .46), '#fff', [0, 6.6, .28]); put(flags, new THREE.PlaneGeometry(2.4, 1.6), '#fff', [0, 9.1, .3]); }
    else duvar(6, H, 1, 0, -.5); if (burc) duvar(4, H + 3, 1.5, 0, -.25);
    for (let k = 0; k < 5; k++) put(leaf, LEAF, pick(['#c9d8a8', '#b8c890', '#a8b884']), [range(-2.8, 2.8), range(.4, .9), range(.1, .5)], [range(1, 1.8), range(.9, 1.5), 1], [0, range(-.6, .6), range(-.3, .3)]); if (rnd() < .5) for (let k = 0; k < 6; k++) put(leaf, LEAF, '#b2c294', [range(-1, 1) + 1, range(2, 7), .08], [1.5, 1.6, 1], [0, 0, rnd() * 6]);
    if (c % 3 === 0 && !kapi) for (let k = 0; k < 9; k++) put(leaf, LEAF, pick(['#c4d3a2', '#d8dfb4']), [range(-2.6, 2.6), H + range(1.5, 5), range(-5, -2.5)], [3.6, 3.4, 3], [range(-.6, .6), rnd() * 3, rnd() * 3]);
  }
  function saatKulesi(c: number, r: number) {
    frame.makeTranslation(cx(c), 0, cz(r)); dim = 1; for (let k = 0; k < 6; k++) { const w = 6.2 - k * .34, y = 6 + k * 4.9; put(limes, uvBox([w, 4.9, w]), k % 2 ? '#e9e0cc' : '#f1e9d8', [0, y + 2.45, 0], [w, 4.9, w]); put(limes, uvBox([w + .5, .3, w + .5]), '#cfc3aa', [0, y + 4.9, 0], [w + .5, .34, w + .5]); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, R = w / 2 + .02; put(wood, BOX, '#2a2622', [Math.sin(a) * R, y + 2.3, Math.cos(a) * R], [1.1, 2.3, .06], [0, a, 0]); if (k === 5) { put(white, TUBE12, '#fffdf0', [Math.sin(a) * (R + .06), y + 2.5, Math.cos(a) * (R + .06)], [1.7, .1, 1.7], [Math.PI / 2, 0, a]); for (const [l, q] of [[1.3, .4], [.95, 2]] as const) put(wood, BOX, '#1a1512', [Math.sin(a) * (R + .16) + Math.cos(a) * Math.sin(q) * l / 2, y + 2.5 + Math.cos(q) * l / 2, Math.cos(a) * (R + .16) - Math.sin(a) * Math.sin(q) * l / 2], [.12, l, .05], [0, a, -q]); } } }
    put(limes, uvBox([4, 6, 4]), '#d9cfb8', [0, 3, 0], [6.4, 6, 6.4]); put(lead, new THREE.ConeGeometry(3.4, 3.6, 4).rotateY(Math.PI / 4), '#8a4a33', [0, 37.2, 0]);
  }
  // ---- İpekböceği: yuvarlak burunlu, gri ve kırmızı, beş parçalı tramvay. Uzun ekseni z.
  function tram(x: number, z: number, yan: boolean, canli: boolean) {
    frame.makeRotationY(yan ? Math.PI / 2 : 0).setPosition(x, 0, z); dim = 1; const G = '#5a5d62', K = '#b3262c', C = '#191d20';
    for (const [z0, l] of [[-7.7, 5.6], [-3.4, 2.6], [0, 3.8], [3.4, 2.6], [7.7, 5.6]] as const) { put(wood, BOX, G, [0, 1.75, z0], [2.6, 2.7, l]); put(wood, BOX, K, [0, .85, z0], [2.66, .9, l]); put(wood, BOX, K, [0, 3.02, z0], [2.64, .16, l]); for (const s of [-1, 1]) { put(wood, BOX, C, [s * 1.31, 2.05, z0], [.05, 1.15, l - .5]); if (canli) put(white, BOX, '#ffe9b0', [s * 1.335, 2.05, z0], [.02, .9, l - .9]); if (l > 5) for (const q of [-.65, .65]) { put(wood, BOX, '#c9ccce', [s * 1.35, 1.55, z0 + q], [.04, 2.3, 1.2]); put(wood, BOX, C, [s * 1.37, 1.7, z0 + q], [.04, 1.7, .92]); } } put(wood, BOX, '#3c3f43', [0, 3.3, z0], [1.9, .34, l * .7]); }
    for (const q of [-4.8, -1.95, 1.95, 4.8]) put(wood, BOX, '#17181a', [0, 1.7, q], [2.3, 2.5, .36]);
    for (const s of [-1, 1]) { put(wood, BALL, G, [0, 1.75, s * 10.4], [1.3, 1.35, 1.7]); put(wood, BALL, K, [0, 1.02, s * 10.5], [1.33, .72, 1.75]); put(wood, BALL, C, [0, 2.16, s * 10.62], [1.17, .78, 1.6]); for (const e of [-.78, .78]) put(white, BALL, canli ? '#fff6d0' : '#8d8f88', [e, 1.12, s * 11.88], [.17, .11, .1]); put(wood, BOX, canli ? '#f0b429' : '#33302a', [0, 2.86, s * 11.35], [1.3, .24, .16]); }
    for (const q of [-7.7, 0, 7.7]) for (const e of [-1, 1]) put(wood, ROLL, '#202224', [0, .34, q + e * .8], [.34, 2.3, .34], [0, 0, Math.PI / 2]); bar('#2b2d2f', [0, 3.4, .4], [0, 4.5, 1.6], .06); bar('#2b2d2f', [0, 4.5, 1.6], [0, 5.5, .6], .05); put(wood, BOX, '#2b2d2f', [0, 5.5, .6], [1.5, .05, .1]);
    if (canli) lamps.push(new THREE.Vector3(1.9, 2.4, 0).applyMatrix4(frame), new THREE.Vector3(1.9, 2.4, 8).applyMatrix4(frame));
  }
  function eskiTram(x: number, z: number, yan: boolean) { // Cumhuriyet Caddesi'nin kırmızı nostaljik tramvayı
    frame.makeRotationY(yan ? Math.PI / 2 : 0).setPosition(x, 0, z); dim = 1; put(wood, BOX, '#8c2823', [0, 1.15, 0], [2.2, 1.2, 8.6]); put(wood, BOX, '#e2d6b8', [0, 2.25, 0], [2.16, 1.1, 8.5]); put(wood, BOX, '#5f1d19', [0, 2.95, 0], [2.4, .22, 9.2]); put(wood, BOX, '#d8ccb0', [0, 3.2, 0], [1.3, .34, 7.4]); put(wood, BOX, '#c79a42', [0, 1.72, 0], [2.24, .07, 8.62]);
    for (const s of [-1, 1]) { for (let k = 0; k < 7; k++) put(wood, BOX, '#1e2426', [s * 1.09, 2.25, -3.6 + k * 1.2], [.05, .82, .9]); for (const e of [-.68, 0, .68]) put(wood, BOX, '#1e2426', [e, 2.25, s * 4.27], [.56, .82, .05]); put(wood, BALL, '#efe6c8', [0, 1.3, s * 4.34], [.16, .16, .08]); put(signs, signGeo(NAMES.indexOf('ALTIPARMAK'), 1.5, .28), '#fff', [0, 2.93, s * 4.62], [1, 1, 1], [0, s > 0 ? 0 : Math.PI, 0]); for (const e of [-1.5, 1.5]) put(wood, ROLL, '#202224', [0, .36, e], [.36, 1.9, .36], [0, 0, Math.PI / 2]); } bar('#2b2d2f', [0, 3.3, -.5], [0, 5.5, 1.6], .05);
  }
  function piramit(x: number, z: number) { // Zafer Plaza'nın cam piramidi
    frame.makeTranslation(x, 0, z); dim = 1; put(limes, uvBox([12.4, .6, 12.4]), '#bfb6a4', [0, .3, 0], [12.4, .6, 12.4]); put(wood, new THREE.ConeGeometry(8.1, 8.4, 4).rotateY(Math.PI / 4), '#7fa9ad', [0, 4.8, 0]);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, p = (u: number, t: number) => { const w = 5.75 * (1 - t), X = (u * 2 - 1) * w, Z = w + .04; return [X * Math.cos(a) + Z * Math.sin(a), .6 + t * 8.4, -X * Math.sin(a) + Z * Math.cos(a)]; }; for (let k = 0; k <= 6; k++) bar('#e6ece8', p(k / 6, 0), p(.5 + (k / 6 - .5) * .02, .98), k % 6 ? .07 : .16); for (const t of [.02, .2, .38, .56, .74]) bar('#e6ece8', p(0, t), p(1, t), .07); }
  }
  function raylar() {
    for (const q of bolum.raylar ?? []) { const yan = q.r0 === q.r1, L = Math.hypot(cx(q.c1) - cx(q.c0), cz(q.r1) - cz(q.r0)), m = Math.ceil(L / 12); for (let k = 0; k < m; k++) { const t = (k + .5) / m; frame.makeRotationY(yan ? Math.PI / 2 : 0).setPosition(cx(q.c0) + (cx(q.c1) - cx(q.c0)) * t, 0, cz(q.r0) + (cz(q.r1) - cz(q.r0)) * t); dim = 1; put(wood, BOX, '#8a8374', [0, .008, 0], [2.3, .016, L / m]); for (const e of [-.72, .72]) { put(wood, BOX, '#4a4844', [e, .014, 0], [.2, .022, L / m]); put(wood, BOX, '#c3c1b8', [e, .024, 0], [.07, .02, L / m]); } put(wood, BOX, '#2a2a28', [0, 5.6, 0], [.03, .03, L / m]); if (k % 2) { put(wood, BOX, '#3a3d3c', [2.9, 3.2, 0], [.14, 6.4, .14]); put(wood, BOX, '#3a3d3c', [1.45, 5.9, 0], [3, .06, .06]); } } }
  }
  // ---- girilen binaların içi: sıva duvar, ışıklı pencere, numaralı kapılar, merdiven
  function icDuvar(c: number, r: number, i: number) {
    const k = katlar.find(q => Math.abs(q.x - cx(c)) < 19 && Math.abs(q.z - cz(r)) < 13)!, renk = ['#b9ad94', '#a3b0a4', '#bda58c', '#a9a6b4'][(k.bina * 2 + k.kat) % 4], orta = kind(c, r) === '#' && Math.abs(cz(r) - k.z) < 1 && Math.abs(cx(c) - k.x) < 13; dim = 1;
    put(room, new THREE.PlaneGeometry(6, 3.5), renk, [0, 1.75, 0]); put(wood, BOX, '#5a4632', [0, .11, .03], [6, .22, .06]); put(wood, BOX, '#6d5a45', [0, 1.05, .02], [6, .07, .05]); put(wood, BOX, '#7a6d5a', [0, 3.44, .04], [6, .12, .1]);
    if (orta || (c * 3 + r) % 3 === 0) { put(wood, BOX, '#4c3524', [0, 1.1, .05], [1.25, 2.25, .1]); put(wood, BOX, '#7a5638', [0, 1.05, .1], [1.05, 2.1, .06]); put(wood, BALL, '#c79a42', [.4, 1.05, .16], [.05, .05, .05]); put(wood, BOX, '#c9b98c', [0, 1.8, .15], [.3, .16, .02]); }
    else { put(wood, BOX, '#e4dccb', [0, 1.85, .03], [2.3, 1.7, .08]); put(white, BOX, '#f3efe0', [0, 1.85, .06], [2.06, 1.46, .04]); put(wood, BOX, '#d8d0be', [0, 1.85, .1], [.06, 1.46, .03]); put(wood, BOX, '#d8d0be', [0, 2.2, .1], [2.06, .05, .03]); for (const s of [-1, 1]) put(fabric, cloth(.7, 1.9, s + 2), ['#8c3a32', '#3f5f6a', '#7a6a3a', '#5a4a6a'][k.kat % 4], [s * 1.15, 2.85, .14]); }
    if (rnd() < .5) { const x = range(-2, 2); put(wood, BOX, '#5c2320', [x, range(.6, 1.6), .03], [range(.3, .9), range(.1, .5), .01], [0, 0, range(-.6, .6)]); } void i;
  }
  function icKat() {
    for (const k of katlar) {
      frame.makeTranslation(k.x, 0, k.z); dim = 1; put(tavan, new THREE.PlaneGeometry(30, 18).rotateX(Math.PI / 2), '#8f8674', [0, 3.5, 0]); put(room, new THREE.PlaneGeometry(30, 18).rotateX(-Math.PI / 2), ['#7a5a40', '#6f6a5c', '#80604a', '#5f5a55'][k.kat % 4], [0, .008, 0]);
      for (let x = -14.5; x < 15; x += .75) put(wood, BOX, '#5a402c', [x, .012, 0], [.025, .012, 18]); put(wood, BOX, ['#8c2f2a', '#2f5a4a', '#7a5a2a', '#3a4668'][k.bina % 4], [0, .02, -6], [28, .014, 1.7]); put(wood, BOX, ['#8c2f2a', '#2f5a4a', '#7a5a2a', '#3a4668'][k.bina % 4], [0, .02, 6], [28, .014, 1.7]);
      for (const x of [-10, 0, 10]) for (const z of [-6, 6]) { put(white, BALL, '#ffe2a8', [x, 3.2, z], [.2, .14, .2]); lamps.push(new THREE.Vector3(k.x + x, 2.8, k.z + z)); }
      for (let q = 0; q < 26; q++) put(wood, BOX, pick(['#b8ab8d', '#c9bea2', '#7d6b52', '#8a4038']), [range(-14, 14), .025, range(-8.5, 8.5)], [range(.15, .4), .012, range(.15, .4)], [0, rnd() * 3, 0]);
    }
    const tab = (ad: string, x: number, z: number, yaw: number) => { frame.makeRotationY(yaw).setPosition(x, 0, z); put(wood, BOX, '#14301f', [0, 2.75, -.05], [2.3, .5, .07]); put(signs, signGeo(NAMES.indexOf(ad), 2.2, .42), '#fff', [0, 2.75, 0]); };
    for (const g of gecitler) { // çıkan merdiven -z duvarında, inen +z duvarında
      if (g.kat) { frame.makeTranslation(g.a.x, 0, g.a.z); for (let q = 0; q < 9; q++) put(limes, uvBox([2.4, .36, .34]), '#cfc4ae', [0, .18 + q * .36, -.55 - q * .22], [2.4, .36 + (q ? .3 : 0), .34]); for (const s of [-1.25, 1.25]) bar('#3a2a1c', [s, .95, -.4], [s, 3.4, -2.3], .07); tab('YUKARI KAT', g.a.x, g.a.z - .35, 0); }
      frame.makeTranslation(g.b.x, 0, g.b.z); put(wood, BOX, '#17120e', [0, 1.2, 2.32], [2.2, 2.4, .06]); for (const s of [-1.2, 1.2]) put(wood, BOX, '#5a4632', [s, 1.25, 2.3], [.18, 2.5, .16]); put(wood, BOX, '#5a4632', [0, 2.48, 2.3], [2.6, .18, .16]); tab(g.kat ? 'AŞAĞI' : 'DIŞARI', g.b.x, g.b.z + 2.15, Math.PI);
    }
  }
  // ---- sığınak dükkânın içi: tezgâh, raflar, asılı aletler
  function shopRoom(brickFront: boolean, name: string) {
    dim = 1; if (brickFront) { put(bricks, BRICK, '#fff', [0, 0, 0]); put(bricks, BRICK_ARCH, '#d79a80', [0, 0, 0]); put(front, FAN_GEO[0], '#fff', [0, WINY + .8, -.4], [.75, .72, 1]); for (let k = 0; k < 3; k++) put(bricks, uvBox([6.1, .14, .3]), '#c98f72', [0, TALL + .07 + k * .13, .06 + k * .07], [6.1, .14, .3]); }
    else { put(rock, BAY, '#fff', [0, 0, 0]); put(rock, TRIM, '#d9ceb6', [0, 0, 0]); put(front, FAN_GEO[1], '#fff', [0, 4.85, -.4]); for (const s of [-1, 1]) put(rock, BOX, '#c9bda4', [s * 2.98, 3.2, .06], [.5, 6.4, .3]); }
    put(wood, BOX, '#1f4a35', [0, 3.42, -.1], [HALF * 2, .72, .5]); put(signs, signGeo(Math.max(0, NAMES.indexOf(name)), 3.7, .6), '#fff', [0, 3.42, .17]);
    for (const s of [-1.95, 1.95]) put(white, BALL, '#7dffb0', [s, 3.42, .22], [.09, .09, .09]); // yeşil ışık: burası güvenli
    const P = (w: number, h: number) => new THREE.PlaneGeometry(w, h); // tek yüzlü: kamera arkadan içeri bakabilir
    put(room, P(4.3, 3.1), '#9a8468', [0, 1.55, -4.7]); put(room, P(4.4, 3.1), '#8a765c', [-2.14, 1.55, -2.5], [1, 1, 1], [0, Math.PI / 2, 0]); put(room, P(4.4, 3.1), '#8a765c', [2.14, 1.55, -2.5], [1, 1, 1], [0, -Math.PI / 2, 0]); put(room, P(4.3, 4.4), '#5d4a38', [0, 3.08, -2.5], [1, 1, 1], [Math.PI / 2, 0, 0]);
    put(wood, BOX, '#6b4d33', [0, .012, -2.5], [4.28, .02, 4.4]); for (let k = 0; k < 9; k++) put(wood, BOX, '#4d3725', [-2 + k * .5, .026, -2.5], [.02, .01, 4.4]);
    for (const s of [-1, 1]) { put(wood, BOX, '#7a5638', [s * 1.78, .5, -3.1], [.6, 1, 2.4]); put(wood, BOX, '#94704c', [s * 1.78, 1.02, -3.1], [.68, .06, 2.5]); for (let k = 0; k < 7; k++) { put(wood, BOX, '#cfd4d2', [s * 2.08, 1.75, -1.5 - k * .42], [.02, .42, .06]); put(wood, BOX, '#5a3421', [s * 2.08, 2.02, -1.5 - k * .42], [.03, .14, .05]); } put(wood, BOX, '#4a3423', [s * 2.1, 2.12, -2.75], [.05, .06, 3]); }
    for (let k = 0; k < 10; k++) put(wood, BOX, pick(['#c9a45c', '#8d4a42', '#54707a', '#b7a988']), [range(-1.6, 1.6), 1.6 + (k % 2) * .5, -4.6], [range(.2, .4), .2, .14]); for (const y of [1.48, 1.98]) put(wood, BOX, '#6b4d33', [0, y, -4.58], [3.6, .05, .24]);
    put(white, BALL, '#ffd9a0', [0, 2.96, -2.2], [.06, .08, .06]); lamps.push(new THREE.Vector3(0, 2.5, -2.4).applyMatrix4(frame));
  }

  // ---- geçilmez enkaz: hurda araba, kirişler, moloz
  const car = (x: number, z: number, yaw: number, color: string) => {
    frame.makeRotationY(yaw).setPosition(x, 0, z); dim = 1;
    const side = [V(-2.15, .42), V(-2.12, .86), V(-1.3, .98), V(-.72, 1.42), V(.72, 1.44), V(1.32, 1.02), V(2.08, .93), V(2.15, .45)];
    put(wood, extrude(side, 1.62, -.81), color, [0, 0, 0]); put(wood, BOX, '#5c4632', [0, .5, 0], [4.36, .14, 1.7]);
    for (const s of [-1, 1]) { put(wood, extrude([V(-1.12, .99), V(-.66, 1.35), V(-.06, 1.36), V(-.06, .99)], .02, 0), '#1c1d1b', [0, 0, s * .82 - .01]); put(wood, extrude([V(.04, .99), V(.04, 1.36), V(.66, 1.37), V(1.14, 1.02)], .02, 0), '#1c1d1b', [0, 0, s * .82 - .01]); for (const w of [-1.32, 1.3]) { put(wood, ROLL, '#1b1917', [w, .34, s * .76], [.35, .2, .35], [Math.PI / 2, 0, 0]); put(wood, ROLL, '#77705f', [w, .34, s * .82], [.19, .12, .19], [Math.PI / 2, 0, 0]); } put(wood, BOX, '#c9c4ae', [-2.14, .72, s * .58], [.05, .16, .3]); }
    put(wood, BOX, '#232421', [-1.02, 1.21, 0], [.03, .62, 1.36], [0, 0, -.93]); put(wood, BOX, '#232421', [1.04, 1.24, 0], [.03, .6, 1.36], [0, 0, .98]);
    for (let k = 0; k < 9; k++) put(wood, BOX, pick(['#6e4a30', '#5d3d28', '#7e5638']), [range(-1.9, 1.9), range(.5, .85), pick([-.815, .815])], [range(.15, .6), range(.06, .22), .02]);
  };
  // ---- meydan ve park
  function plane(x: number, z: number, h: number, spread: number) { // yaşlı çınar: benekli kalın gövde, yaprak kümeleri
    frame.makeTranslation(x, 0, z); const B = ['#8a7a62', '#7a6a54', '#9c8d74']; put(wood, new THREE.CylinderGeometry(.42, .72, h * .42, 9), B[0], [0, h * .21, 0]); for (let k = 0; k < 18; k++) { const a = rnd() * 6.3, y = range(.3, h * .38), q = .71 - .3 * y / (h * .42); put(wood, BALL, pick(['#b8aa8c', '#5f523f', '#a3947a']), [Math.cos(a) * q, y, Math.sin(a) * q], [.2, range(.2, .4), .03], [0, Math.PI / 2 - a, 0]); }
    const arms = 5; for (let k = 0; k < arms; k++) { const a = k * 6.28 / arms + rnd(), l = spread * range(.5, .8), e = [Math.cos(a) * l, h * range(.68, .86), Math.sin(a) * l]; bar(B[1], [0, h * .38, 0], e, .3); bar(B[2], e, [e[0] * 1.5, e[1] + h * .12, e[2] * 1.5], .15); for (let q = 0; q < 7; q++) { const s = range(2.4, 3.8); put(leaf, LEAF, pick(['#fff', '#e6e6d2', '#fff3d6', '#cfd6b8']), [e[0] * range(.6, 1.7) + range(-1.2, 1.2), e[1] + range(-.6, 2.2), e[2] * range(.6, 1.7) + range(-1.2, 1.2)], [s, s, s], [range(-1.1, 1.1), rnd() * 3.1, rnd() * 3]); } }
    for (let q = 0; q < 8; q++) { const s = range(2.6, 4); put(leaf, LEAF, '#f2f0dc', [range(-1.6, 1.6), h * range(.82, 1.04), range(-1.6, 1.6)], [s, s, s], [range(-1.2, 1.2), rnd() * 3.1, rnd() * 3]); }
  }
  function lowWall(x: number, z: number, w: number, d: number, h: number) { put(rough, uvBox([w * 2, h * 2, d * 2]), '#fff', [x, h / 2, z], [w, h, d]); put(limes, uvBox([w, .14, d]), '#e2dac8', [x, h + .06, z], [w + .16, .13, d + .16]); }
  function meydan() {
    dim = 1; for (const p of props) {
      frame.makeTranslation(p.x, 0, p.z); const w = p.w / 2, d = p.d / 2;
      if (p.t === 'lawn') {
        const g = new THREE.PlaneGeometry(p.w, p.d).rotateX(-Math.PI / 2), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, u.getX(i) * p.w / 3, u.getY(i) * p.d / 3); put(lawn, g, '#fff', [0, .42, 0]);
        lowWall(0, -d + .2, p.w, .4, .6); lowWall(0, d - .2, p.w, .4, .6); lowWall(-w + .2, 0, .4, p.d - .8, .6); lowWall(w - .2, 0, .4, p.d - .8, .6);
        for (const e of [-1, 1]) { put(wood, BOX, '#26302b', [0, 1.35, e * (d - .2)], [p.w, .04, .04]); put(wood, BOX, '#26302b', [e * (w - .2), 1.35, 0], [.04, .04, p.d]); for (let x = -w + .3; x < w; x += .32) put(wood, BOX, '#26302b', [x, 1.05, e * (d - .2)], [.03, .8, .03]); for (let z = -d + .3; z < d; z += .32) put(wood, BOX, '#26302b', [e * (w - .2), 1.05, z], [.03, .8, .03]); }
        for (let k = 0; k < 5; k++) put(leaf, LEAF, '#e2ead0', [range(-w + 1, w - 1), .9, range(-d + 1, d - 1)], [1.5, 1.1, 1.5], [0, rnd() * 3, 0]);
        const many = p.w > 15 ? [-.5, .5] : [0]; for (const k of many) plane(p.x + k * p.w * .62, p.z + range(-1, 1), range(9.5, 12), range(3.2, 4.2));
        frame.makeTranslation(p.x, 0, p.z); put(wood, BOX, '#8b8f8c', [w - 1.2, 3, 0], [.09, 5.2, .09]); put(flags, new THREE.PlaneGeometry(2.6, .95).rotateZ(-Math.PI / 2), '#fff', [w - .7, 4.2, 0]);
      } else if (p.t === 'pool') {
        for (let k = 0; k < 20; k++) { const a = k * Math.PI / 10; put(limes, uvBox([1.62, .7, .5]), '#ded6c4', [Math.cos(a) * 4.9, .35, Math.sin(a) * 4.9], [1.62, .7, .5], [0, Math.PI / 2 - a, 0]); } put(wood, new THREE.CylinderGeometry(4.8, 4.8, .1, 28), '#7fa3ad', [0, .46, 0]); put(limes, new THREE.CylinderGeometry(.8, 1, .8, 12), '#cfc7b4', [0, .7, 0]);
        const jet = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: '#f4f8f6', transparent: true, opacity: .34, depthWrite: false, side: THREE.DoubleSide }); for (const [r0, r1, h] of [[.12, .5, 6.4], [.3, 1.5, 4.6], [.6, 2.6, 2.7]]) { const pts: THREE.Vector2[] = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(V(r0 + (r1 - r0) * t ** 1.6, h * (1 - (t * 1.02) ** 2.2))); } const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 18), mat); m.position.y = .5; jet.add(m); } jet.name = 'fiskiye'; jet.position.set(p.x, .4, p.z); scene.add(jet);
      } else if (p.t === 'bench') { // sekizgen bank, ortada çiçeklik ve lamba
        for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; for (const y of [.55, .68, .81]) put(wood, BOX, '#3f5a44', [Math.cos(a) * 1.02, y + .12, Math.sin(a) * 1.02], [.84, .09, .06], [0, Math.PI / 2 - a, 0]); for (const q of [1.18, 1.33, 1.48]) put(wood, BOX, '#4a6a50', [Math.cos(a) * q, .45, Math.sin(a) * q], [.66 + (q - 1) * .9, .05, .12], [0, Math.PI / 2 - a, 0]); put(wood, BOX, '#8d8270', [Math.cos(a) * 1.3, .22, Math.sin(a) * 1.3], [.1, .44, .5], [0, Math.PI / 2 - a, 0]); }
        put(limes, new THREE.CylinderGeometry(.98, .98, .95, 8).rotateY(Math.PI / 8), '#a59a86', [0, .47, 0]); for (let k = 0; k < 6; k++) put(leaf, LEAF, '#d8e4c4', [range(-.5, .5), 1.2, range(-.5, .5)], [1.2, .8, 1.2], [range(-.4, .4), rnd() * 3, 0]); put(wood, BOX, '#2b2f2c', [0, 2.6, 0], [.12, 5, .12]); for (const a of [0, 1.57, 3.14, 4.71]) { bar('#2b2f2c', [0, 4.4, 0], [Math.cos(a) * .7, 4.7, Math.sin(a) * .7], .05); put(wood, BALL, '#dcd6c2', [Math.cos(a) * .7, 4.95, Math.sin(a) * .7], [.22, .22, .22]); }
        for (let k = 0; k < 5; k++) { const a = k * 1.3 + rnd(), q = range(2.1, 2.7), x = Math.cos(a) * q, z = Math.sin(a) * q; put(wood, BOX, '#8a5f3a', [x, .42, z], [.4, .05, .4], [0, a, 0]); for (const s of [-.15, .15]) for (const t of [-.15, .15]) put(wood, BOX, '#6d4829', [x + s, .2, z + t], [.045, .4, .045]); }
      } else if (p.t === 'canopy') { // ahşap saçaklı abdest çeşmeleri
        put(limes, uvBox([1.2, 1.3, p.d]), '#e4dccb', [0, .65, 0], [1.2, 1.3, p.d]); for (let z = -d + .6; z < d; z += 1.1) for (const s of [-1, 1]) { put(wood, BOX, '#b99a4a', [s * .68, .95, z], [.16, .05, .05]); put(wood, BOX, '#7a5638', [s * 1.15, .38, z], [.34, .06, .34]); put(wood, BOX, '#7a5638', [s * 1.15, .18, z], [.08, .36, .08]); }
        for (let z = -d + .2; z <= d; z += p.d / 4 - .1) { put(wood, BOX, '#4e2f1d', [0, 2.2, z], [.22, 2.4, .22]); for (const s of [-1, 1]) bar('#4e2f1d', [0, 2.5, z], [s * 1.7, 3.35, z], .14); } put(wood, BOX, '#4a2b1c', [0, 3.55, 0], [4.4, .46, p.d + 1.4]); put(lead, BOX, '#5f6260', [0, 3.82, 0], [4.7, .1, p.d + 1.7]);
      } else if (p.t === 'desk') { put(wood, BOX, '#7a5638', [0, .74, 0], [p.w, .08, p.d]); for (const x of [-1, 1]) for (const z of [-1, 1]) put(wood, BOX, '#5a3f28', [x * (w - .1), .36, z * (d - .1)], [.09, .72, .09]); for (let k = 0; k < 4; k++) put(wood, BOX, pick(['#c9bea2', '#54707a', '#8a4038']), [range(-w + .3, w - .3), .82, range(-d + .2, d - .2)], [.3, .08, .24], [0, rnd() * 3, 0]); }
      else if (p.t === 'closet') { put(wood, BOX, pick(['#5f4630', '#6d5238', '#54606a']), [0, 1.05, 0], [p.w, 2.1, p.d]); put(wood, BOX, '#2c2018', [0, 1.05, 0], [p.w > p.d ? .03 : p.w + .02, 1.95, p.w > p.d ? p.d + .02 : .03]); }
      else if (p.t === 'bed') { put(wood, BOX, '#5a3f28', [0, .25, 0], [p.w, .3, p.d]); put(wood, BOX, pick(['#cfc6b0', '#8fa0a8', '#b08a7a']), [0, .5, 0], [p.w - .1, .24, p.d - .1]); put(wood, BOX, '#e6e0d0', [p.w > p.d ? -w + .35 : 0, .66, p.w > p.d ? 0 : -d + .35], [.5, .14, .5]); put(wood, BOX, '#5c2320', [.1, .63, .2], [.5, .02, .4]); }
      else if (p.t === 'gen') { put(wood, BOX, '#c98a2a', [0, .75, 0], [2, 1.1, 1.3]); put(wood, BOX, '#2a2a28', [0, .15, 0], [2.1, .22, 1.4]); for (let k = 0; k < 6; k++) put(wood, BOX, '#3a2f1a', [-.6 + k * .16, .8, .66], [.07, .7, .03]); put(wood, ROLL, '#3a3d3c', [.7, 1.6, 0], [.09, .8, .09]); put(white, BALL, '#ff6a4a', [-.7, 1.4, .5], [.1, .1, .1]); bar('#1c1c1a', [-1, .1, 0], [-3.5, .06, 1.8], .06); }
      else if (p.t === 'tram') { if (!EXITS.some(e => e.tram && Math.hypot(e.x - p.x, e.z - p.z) < 8)) tram(p.x, p.z, p.w > p.d, false); } else if (p.t === 'oldtram') eskiTram(p.x, p.z, p.w > p.d); else if (p.t === 'pyramid') piramit(p.x, p.z);
      else if (p.t === 'car') { car(p.x, p.z, p.w > p.d ? 0 : Math.PI / 2, pick(['#8f8a74', '#7f8a80', '#94805e', '#6f7f8a'])); } else if (p.t === 'tree') plane(p.x, p.z, 12.5, 4.4);
      else if (p.t === 'wall') { lowWall(0, 0, p.w, .6, 1); const e = p.x < cx(15) ? 1 : -1; put(limes, uvBox([1, 2.7, 1]), '#cfc4ae', [e * (w - .4), 1.35, 0], [1, 2.7, 1]); put(limes, new THREE.ConeGeometry(.86, .5, 4).rotateY(Math.PI / 4), '#d9cfba', [e * (w - .4), 2.95, 0]); }
      else { put(limes, new THREE.CylinderGeometry(.98, .86, .8, 18), '#6f8268', [0, .4, 0]); for (let k = 0; k < 7; k++) put(leaf, LEAF, '#d4e0bc', [range(-.4, .4), 1.25, range(-.4, .4)], [1.5, 1.3, 1.5], [range(-.4, .4), rnd() * 3, 0]); }
    }
    for (const [c, r] of rooms.filter(q => kind(q.c, q.r) === 'p' && (q.c * 7 + q.r * 5) % 23 === 0).map(q => [q.c + .3, q.r + .3])) { frame.makeTranslation(cx(c), 0, cz(r)); put(wood, new THREE.CylinderGeometry(.3, .3, .9, 14), '#a5653a', [0, .48, 0]); for (const y of [.12, .52, .92]) put(wood, new THREE.CylinderGeometry(.32, .32, .05, 14), '#2a2826', [0, y, 0]); }
  }

  // ---- duvar gözleri
  let n = 0;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) DIRS.forEach(([dx, dz], i) => {
    const wallHere = !space(c, r), nc = c + dx, nr = r + dz; if (!space(nc, nr)) return;
    const near = kind(nc, nr), inHall = near === 'h' && dx !== 0;
    frame.makeRotationY([Math.PI, Math.PI / 2, 0, -Math.PI / 2][i]).setPosition(cx(c) + dx * 3, 0, cz(r) + dz * 3); dim = near === 'c' ? .66 : 1;
    if (!wallHere) { const mine = kind(c, r); if ((inHall && mine !== 'h') || (outdoors(near) && mine === 'c')) { put(rock, PASS, '#e9dfca', [0, 0, 0]); put(rock, BOX, '#c9bda4', [-2.86, 2.25, -.1], [.34, 4.5, .5]); put(rock, BOX, '#c9bda4', [2.86, 2.25, -.1], [.34, 4.5, .5]); } return; }
    if (isShop(c, r)) { const h = shelters.find(q => q.type === 'shop' && Math.hypot(q.door.x - cx(nc), q.door.z - cz(nr)) < 4); if (h) { shopRoom(outdoors(near), h.name); return; } }
    if (near === 'i') { icDuvar(c, r, i); return; }
    if (outdoors(near)) { n++; if (mosque(c, r)) mosqueWall(c, r, i); else if (emirHan(c, r)) hanWall(r, i); else { const y = building(c, r), evi = bolum.binalar?.find(b => b.c === c && b.r === r && b.yon === i), q = road(nc, nr)?.cephe, ada = Math.floor((dx ? r : c) / 3) + (dx ? c : r) * 7; if (y?.tur === 'sur') surWall(dx ? r : c); else if (evi) apartman(n, evi.kat + 1, evi.renk ?? '#b8a68e', evi.ad, true); else if (y) apartman(n, y.kat ?? 4, y.renk ?? '#c4b8a4', y.tabela); else if (q === 'apartman') apartman(n, 4 + (ada * 5) % 3, FLATS[ada % FLATS.length]); else if (q === 'karma') { if (n % 4 === 0) brickShop(n); else if (ada % 3 === 0) timberHouse(n); else apartman(n, 2 + ada % 2, FLATS[ada % FLATS.length]); } else if (q === 'ahsap' || kind(nc, nr) === 'p' || (nr - START.r > -14 && c < 17)) timberHouse(n); else brickShop(n); } return; }
    { const e = bolum.binalar?.find(b => b.c === c && b.r === r && b.yon === i); if (e) { apartman(n, 2, e.renk ?? '#b8a68e', e.ad, true); return; } }
    n++; const big = near === 'h';
    put(rock, BAY, '#fff', [0, 0, 0]); put(rock, TRIM, '#d9ceb6', [0, 0, 0]);
    const v = Math.floor(rnd() * FRONTS.length); put(front, FRONT_GEO[v], '#fff', [0, 1.52, -.42]); put(front, FAN_GEO[n % 4], '#fff', [0, 4.85, -.4]);
    put(wood, BOX, '#3b2619', [0, 3.38, -.16], [HALF * 2, .74, .36]); put(signs, signGeo(big && n % 3 ? n % 2 : 2 + n % 8, 3.7, .6), '#fff', [0, 3.38, .03]);
    for (const s of [-1, 1]) { put(rock, BOX, '#c9bda4', [s * 2.98, 3.2, .06], [.5, 6.4, .3]); put(rock, BOX, '#b3a78e', [s * 2.98, .35, .1], [.62, .7, .42]); put(rock, BOX, '#d3c8af', [s * 2.98, ARCH0 - .1, .12], [.6, .2, .42]); }
    // küre lamba: pirinç kol, ızgaralı cam
    if (n % 2 || big) {
      const g = [-2.98, 4.35, .95]; bar('#33261b', [-2.98, 4.02, .2], [-2.98, 4.02, 1.0], .06); bar('#33261b', [-2.98, 3.6, .2], [-2.98, 4.0, .7], .045); put(wood, ROLL, '#4d3826', [g[0], 4.08, g[2]], [.13, .1, .13]);
      const lit = !big && n % 3 === 0; put(lit ? white : wood, BALL, lit ? '#ffd59a' : '#cfc9b4', g, [.25, .25, .25]); for (const a of [0, Math.PI / 2]) put(wood, RING, '#3a2c1e', g, [.26, .26, .26], [0, a, 0]); put(wood, RING, '#3a2c1e', g, [.26, .26, .26], [Math.PI / 2, 0, 0]);
      if (lit) lamps.push(new THREE.Vector3(...g as [number, number, number]).applyMatrix4(frame));
    }
    if (big && n % 5 === 1) { bar('#5b4632', [2.98, 4.3, .2], [2.98, 5.3, 1.35], .045); put(flags, cloth(1.15, .78, n), '#fff', [2.98, 4.62, .92], [1, 1, 1], [0, Math.PI / 2, 0]); }
    if (n % 4 === 2) for (let k = 0; k < 4; k++) put(fabric, cloth(.34, 1.3, k), pick(['#a85f86', '#4d8a8e', '#b05a3c', '#7a6aa0', '#b8993f']), [-1.4 + k * .42, 2.3 - (k % 2) * .12, .2], [1, 1, 1]);
    // duvar dibi enkazı
    for (let k = 0; k < 5; k++) { const s = range(.06, .2); put(rock, ROCK, pick(['#8d816b', '#a3967d', '#756a57']), [range(-2.8, 2.8), s * .5, range(.2, 1.3)], [s * 1.3, s, s], [rnd() * 3, rnd() * 3, 0]); }
    if (rnd() < .3) { const x = range(-2, 2); bar(pick(['#6e5439', '#84684a']), [x, .05, range(.7, 1.1)], [x + range(-.5, .5), range(1.4, 2.2), .1], .17, .05); }
  });

  // ---- yerdeki kâğıt, kumaş, tahta
  dim = 1; for (const { c, r } of rooms) {
    frame.makeTranslation(cx(c), 0, cz(r)); dim = kind(c, r) === 'c' ? .7 : 1;
    if (kind(c, r) === 'p') { const g = new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, u.getX(i) * .75 + (c % 4) * .75, u.getY(i) * .75 + (r % 4) * .75); put(slabs, g, '#fff', [0, .006, 0]); }
    if (kind(c, r) === 'o') { const g = new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2), u = g.attributes.uv; const q = road(c, r)!, alongX = q.c1 - q.c0 > q.r1 - q.r0 && q.r1 > q.r0, half = (r - q.r0) % 2 ? .5 : 0; for (let i = 0; i < 4; i++) { const a = u.getX(i), b = u.getY(i); if (alongX) u.setXY(i, a * .5 + (c % 2) * .5, half + b * .5); else u.setXY(i, b * .5 + (r % 2) * .5, .25 + a * .5); } put(ground, g, '#fff', [0, .006, 0]); }
    for (let k = 0; k < 9; k++) { const w = range(.12, .34); put(wood, BOX, pick(['#b8ab8d', '#9c8f74', '#c9bea2', '#7d6b52', '#8a4038', '#54707a']), [range(-2.9, 2.9), .012, range(-2.9, 2.9)], [w, .016, w * range(.6, 1.4)], [0, rnd() * 3, 0]); }
    if (rnd() < .35) { const a = rnd() * 3, x = range(-2, 2), z = range(-2, 2); bar('#6e5439', [x - Math.cos(a) * .7, .04, z - Math.sin(a) * .7], [x + Math.cos(a) * .7, .05, z + Math.sin(a) * .7], .05, .14); }
  }

  // ---- el arabaları ve tezgâhlar
  for (const s of stalls) {
    frame.makeRotationY([0, -Math.PI / 2, Math.PI, Math.PI / 2][s.dir]).setPosition(s.x, 0, s.z); dim = 1; const cart = s.kind < 2;
    put(wood, BOX, '#6b4d33', [0, .66, 0], [2.3, .34, 1]); put(wood, BOX, '#7d5d40', [0, .84, 0], [2.4, .05, 1.1]);
    if (cart) for (const x of [-.75, .75]) for (const z of [-.52, .52]) { put(wood, RING, '#33241a', [x, .4, z], [.38, .38, .5]); put(wood, ROLL, '#4a3423', [x, .4, z], [.06, .14, .06], [Math.PI / 2, 0, 0]); for (let k = 0; k < 4; k++) put(wood, BOX, '#4a3423', [x, .4, z], [.74, .035, .035], [0, 0, k * Math.PI / 4]); }
    else for (const x of [-1.05, 1.05]) for (const z of [-.42, .42]) put(wood, BOX, '#4f3825', [x, .33, z], [.1, .66, .1]);
    if (s.kind % 2) for (let k = 0; k < 9; k++) put(wood, BOX, pick(['#8d4a52', '#4a7f9c', '#b7a988', '#a58d5c', '#7f8a92', '#b0564a']), [range(-.95, .95), .9 + rnd() * .09, range(-.32, .32)], [range(.35, .6), range(.05, .12), range(.3, .42)], [0, range(-.5, .5), 0]);
    else { put(wood, BOX, '#9aa39a', [0, .98, 0], [2.1, .02, .8], [.06, 0, .02]); for (let k = 0; k < 12; k++) put(wood, rnd() < .5 ? BALL : ROLL, pick(['#b08d45', '#9c6a3c', '#c4a85c', '#8d5a36']), [range(-1, 1), .93, range(-.35, .35)], [.07, .06, .07]); }
    for (let k = 0; k < 2; k++) put(fabric, cloth(.5, .62, k), pick(['#4a7f9c', '#a34a42', '#8d6a86']), [range(-.8, .8), .58, .56], [1, 1, 1]);
  }

  for (const { c, r } of rooms) if (debris(c, r)) {
    const both = debris(c === 26 ? 27 : 26, r), x = cx(c), z = cz(r); if (c === 26 || !both) car(x + (both ? .3 : 0), z + .6, both ? .25 : 1.2, pick(['#8f8a74', '#7f8a80', '#94805e'])); else car(x - .2, z - .3, -.5, '#80705a');
    frame.makeTranslation(x, 0, z);
    for (let k = 0; k < 26; k++) { const s = range(.12, .5); put(rock, ROCK, pick(['#9c8f77', '#b0a48b', '#7f745f']), [range(-2.8, 2.8), s * .4 + (k > 17 ? .4 : 0), range(-2.4, 2.4)], [s * 1.2, s * .8, s], [rnd() * 3, rnd() * 3, 0]); }
    for (let k = 0; k < 7; k++) { const a = range(-2.8, 2.8); bar(pick(['#6e5439', '#574330', '#4b4a42']), [a, .1, range(-2, 2.4)], [a + range(-1.8, 1.8), range(1.1, 2.7), range(-1.6, 1.6)], range(.09, .2), .1); }
    put(wood, BOX, '#8a5a34', [range(-2, 2), 1.02, 2.3], [2.3, .2, .05], [0, .1, .03]); put(wood, BOX, '#c9bea2', [range(-2, 2), .74, 2.32], [2.2, .16, .05], [0, .1, -.05]);
  }

  // ---- çıkış tabelaları
  const cellOf = (e: { x: number; z: number }) => ({ c: e.x / CELL + 26.5, r: e.z / CELL + START.r });
  dim = 1; const path = EXITS.length ? route(START, { c: Math.round(cellOf(EXITS[0]).c), r: Math.round(cellOf(EXITS[0]).r) }) : [];
  for (let i = 1; i < path.length - 4; i++) {
    const a = path[i - 1], b = path[i], d = path[i + 1], inX = b.c - a.c, inZ = b.r - a.r, side = hall(a.c, a.r) && hall(b.c, b.r) && hall(d.c, d.r), turn = side ? 0 : inX * (d.r - b.r) - inZ * (d.c - b.c); if (kind(b.c, b.r) === 'o' || (side && inX)) continue; if (!turn && i % 5) continue;
    frame.makeRotationY(Math.atan2(-inX, -inZ)).setPosition(side ? 0 : cx(b.c), side ? 3.7 : 3.1, cz(b.r)); put(wood, BOX, '#14301f', [0, 0, -.05], [2.1, .5, .07]); put(signs, signGeo(EXIT_SIGN + (turn > 0 ? 2 : turn < 0 ? 1 : 0), 2.06, .46), '#fff', [0, 0, 0]);
    for (const x of [-.85, .85]) put(wood, BOX, '#26221c', [x, side ? 1.65 : 1.45, -.05], [.025, side ? 2.9 : 2.5, .025]);
  }

  // ---- uç duvarlar: önde ışıklı kapı, arkada karanlık
  const lunette = (door: boolean) => { const p = [V(-6, 0)]; if (door) { p.push(V(-5.3, 0), V(-5.3, 2.6)); for (let i = 0; i <= 16; i++) { const a = Math.PI - i * Math.PI / 16; p.push(V(5.3 * Math.cos(a), 2.6 + 3.3 * Math.sin(a))); } p.push(V(5.3, 2.6), V(5.3, 0)); } p.push(V(6, 0), V(6, SPRING)); for (let i = 1; i < 20; i++) { const x = 6 - i * .6; p.push(V(x, arc(x))); } p.push(V(-6, SPRING)); return extrude(p, .6, 0); };
  if (hasHall) {
  frame.makeTranslation(0, 0, cz(H0) - 3); put(rock, lunette(true), '#c9bfa8', [0, 0, 0]); put(signs, signGeo(13, 5, .8), '#fff', [0, 6.7, .63]);
  frame.makeRotationY(Math.PI).setPosition(0, 0, cz(H0) - 3); put(signs, signGeo(0, 6, .95), '#fff', [0, 6.75, .04]);

  // ---- Ulu Cami: kurşun kubbeler, minare; caddenin sonu; ağaçlar; gökyüzü
  dim = 1; const DOME = new THREE.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), OCT = new THREE.CylinderGeometry(1, 1, 1, 8), CONE = new THREE.ConeGeometry(1, 1, 12), TUBE = new THREE.CylinderGeometry(1, 1, 1, 14);
  const cami = yapi('cami'); if (cami) {
  frame.identity(); put(limes, uvBox([66, .3, 66]), '#b9b2a2', [cx((cami.c0 + cami.c1) / 2), 13.1, cz(cami.r0 + 5)], [(cami.c1 - cami.c0 + 1) * 6, .3, 66]);
  for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) { const x = cx(cami.c0 + .4 + i * (cami.c1 - cami.c0 - .8) / 5), z = cz(cami.r0 + 1 + k * 2.7); put(limes, OCT, '#cfc7b4', [x, 13.9, z], [5.6, 1.5, 5.6]); put(lead, DOME, '#8f979a', [x, 14.6, z], [5.4, 4.3, 5.4]); }
  { const x = cx(cami.c1 + .3), z = cz(cami.r0) - .4; put(limes, OCT, '#efe9dc', [x, 6.5, z], [2.6, 13, 2.6]); put(limes, OCT, '#8a8478', [x, 11.2, z], [2.66, .5, 2.66]); put(limes, TUBE, '#d9a88c', [x, 24, z], [1.6, 22, 1.6]); put(limes, TUBE, '#efe9dc', [x, 31, z], [2.5, 1.3, 2.5]); put(limes, TUBE, '#d9a88c', [x, 36, z], [1.25, 9, 1.25]); put(lead, CONE, '#7f888c', [x, 44, z], [1.6, 8, 1.6]); }
  }
  for (const e of EXITS) { if (e.tram) continue; const mid = e.z / CELL + START.r, x = e.x - 3.6; for (const s of [-1, 1]) put(wood, BOX, '#4a4a46', [x + 3, 2.6, cz(mid) + s * 5.7], [.2, 5.2, .2]); put(wood, BOX, '#1e4f7a', [x + 3, 4.9, cz(mid)], [.12, 1.1, 11.4]); frame.makeRotationY(Math.PI / 2).setPosition(x + 3.07, 4.9, cz(mid)); put(signs, signGeo(NAMES.indexOf(e.ad), 7, .95), '#fff', [0, 0, 0]); frame.identity(); put(white, new THREE.PlaneGeometry(14, 13), '#fff8e2', [x - 5, 6, cz(mid)], [1, 1, 1], [0, Math.PI / 2, 0]); }
  meydan(); raylar(); icKat(); { const k = yapi('saatkulesi'); if (k) saatKulesi(k.c0, k.r0); }
  frame.identity();
  for (const [c, z, h] of [] as number[][]) { frame.makeTranslation(cx(c), 0, cz(z)); bar('#4f3d2c', [0, 0, 0], [.2, h * .62, .1], .3); for (let k = 0; k < 9; k++) put(lead, ROCK, pick(['#66703a', '#7c7f42', '#8d8344', '#57633a']), [range(-1.5, 1.7), h * range(.6, 1), range(-1.2, .9)], [range(.8, 1.4), range(.6, 1.1), range(.8, 1.3)], [rnd() * 3, rnd() * 3, 0]); }
  frame.makeRotationY(Math.PI).setPosition(0, 0, cz(H1) + 3); put(rock, lunette(false), '#6d6454', [0, 0, 0]);
  }

  const grupla = (kur: () => void) => { ayri = new Map(); kur(); const g = new THREE.Group(); for (const [b, q] of ayri) q.build(g, b === white ? new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75 }), b !== white); ayri = null; return g; };
  parca.tramvay = () => grupla(() => tram(0, 0, false, true));
  parca.araba = renk => grupla(() => { car(0, 0, -Math.PI / 2, renk); for (const s of [-1, 1]) { put(white, BALL, '#fff3c8', [-2.16, .72, s * .58], [.05, .1, .15]); put(wood, BOX, '#c4342c', [2.16, .74, s * .6], [.04, .12, .26]); } put(wood, BOX, '#d8d8d0', [-2.2, .5, 0], [.12, .14, 1.6]); put(wood, BOX, '#d8d8d0', [2.2, .5, 0], [.12, .14, 1.6]); put(wood, BOX, '#f0b429', [0, 1.56, 0], [.32, .2, .8]); });
  tavan.build(scene, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), false, 'tavan');
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, ...o });
  rock.build(scene, std({ map: stone }), true); wood.build(scene, std({ roughness: .8 }), true); front.build(scene, std({ map: frontAtlas }), false);
  ceil.build(scene, std({ map: tracery, side: THREE.DoubleSide }), false, 'tavan'); signs.build(scene, std({ map: signAtlas, emissiveMap: signAtlas, emissive: '#fff', emissiveIntensity: .12 }), false);
  slabs.build(scene, std({ map: slab }), false); lawn.build(scene, std({ map: grass }), false); rough.build(scene, std({ map: rubble }), true); han.build(scene, std({ map: stripe }), true); leaf.build(scene, std({ map: leaves, alphaTest: .5, side: THREE.DoubleSide }), true);
  bricks.build(scene, std({ map: brick }), true); limes.build(scene, std({ map: lime }), true); ground.build(scene, std({ map: cobble }), false); room.build(scene, std({}), false); lead.build(scene, std({ roughness: .7 }), true);
  { const d = new THREE.Mesh(new THREE.SphereGeometry(205, 32, 16, 0, Math.PI * 2, 0, Math.PI * .56), new THREE.MeshBasicMaterial({ map: clouds, side: THREE.BackSide, fog: false, depthWrite: false })); d.name = 'gok'; d.renderOrder = -1; d.frustumCulled = false; scene.add(d); }
  sky.build(scene, new THREE.MeshBasicMaterial({ map: glass, vertexColors: true, fog: false, side: THREE.DoubleSide }), false, 'tavan'); white.build(scene, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }), false);
  flags.build(scene, std({ map: flagTex, side: THREE.DoubleSide }), true); fabric.build(scene, std({ side: THREE.DoubleSide }), true);
  return lamps;
}
