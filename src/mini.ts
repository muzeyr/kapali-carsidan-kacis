// Sağ alttaki harita: baktığın yön yukarıda, sarı çizgi hedefe götürür, kırmızı bölgeler kalabalıktır.
import { bolum } from './bolum';
import { CELL, COLS, ROWS, cx, cz, debris, emirHan, kind, mosque, props } from './harita';

type P = { x: number; z: number };
const S = 3, X0 = cx(0) - 3, Z0 = cz(0) - 3;
const base = document.createElement('canvas'); base.width = COLS * CELL * S; base.height = ROWS * CELL * S;
{
  const g = base.getContext('2d')!; g.fillStyle = '#2b2620'; g.fillRect(0, 0, base.width, base.height); const q = CELL * S;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const k = kind(c, r); g.fillStyle = k === '#' ? mosque(c, r) ? '#5f6b62' : emirHan(c, r) ? '#7a5644' : '#3d352b' : debris(c, r) ? '#6b4a33' : k === 'h' ? '#d8c9a4' : k === 'c' ? '#b3a485' : k === 'p' ? '#cfc8b4' : k === 'i' ? '#bfae90' : '#c5c2b6'; g.fillRect(c * q, r * q, q + .5, q + .5); }
  for (const p of props) { g.fillStyle = p.t === 'lawn' ? '#7f9a5c' : p.t === 'pool' ? '#7fb0c4' : p.t === 'tree' ? '#56733f' : p.t === 'car' ? '#6b5844' : p.t === 'tram' ? '#c23a34' : p.t === 'oldtram' ? '#8c2f2a' : p.t === 'pyramid' ? '#7fb3b8' : '#8d8067'; g.fillRect((p.x - p.w / 2 - X0) * S, (p.z - p.d / 2 - Z0) * S, p.w * S, p.d * S); }
  g.strokeStyle = '#77716488'; g.lineWidth = 5; for (const q of bolum.raylar ?? []) { g.beginPath(); g.moveTo((cx(q.c0) - X0) * S, (cz(q.r0) - Z0) * S); g.lineTo((cx(q.c1) - X0) * S, (cz(q.r1) - Z0) * S); g.stroke(); }
  g.fillStyle = '#9a8a6a'; for (const y of bolum.yapilar) if (y.tur === 'sur') g.fillRect((cx(y.c0) - 3 - X0) * S, (cz(y.r1) + 1 - Z0) * S, (y.c1 - y.c0 + 1) * CELL * S, 2 * S);
  const cami = bolum.yapilar.find(y => y.tur === 'cami'), han = bolum.yapilar.find(y => y.tur === 'emirhan'); if (cami && han) {
  g.fillStyle = '#eef0e6'; g.font = '700 34px Georgia, serif'; g.textAlign = 'center'; g.save(); g.translate((cx((cami.c0 + cami.c1) / 2) - X0) * S, (cz((cami.r0 + cami.r1) / 2) - Z0) * S); g.rotate(Math.PI / 2); g.fillText('ULU CAMİ', 0, 12); g.restore(); g.font = '700 22px Georgia, serif'; g.save(); g.translate((cx((han.c0 + han.c1) / 2) - X0) * S, (cz((han.r0 + han.r1) / 2) - Z0) * S); g.rotate(Math.PI / 2); g.fillText('EMİR HAN', 0, 8); g.restore();
  }
}
export function drawMini(el: HTMLCanvasElement, p: P, yaw: number, foes: P[], path: P[], goal: P | null, spots: (P & { state: string })[], esya: P[] = []) {
  const dpr = Math.min(devicePixelRatio, 2), W = 260, H = 190; if (el.width !== W * dpr) { el.width = W * dpr; el.height = H * dpr; }
  const g = el.getContext('2d')!; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#2b2620'; g.fillRect(0, 0, W, H);
  const cy = H * .66, z = 2.1, sin = Math.sin(yaw), cos = Math.cos(yaw), at = (q: P) => { const x = (q.x - p.x) * z, y = (q.z - p.z) * z; return [W / 2 + x * cos - y * sin, cy + x * sin + y * cos]; };
  g.save(); g.translate(W / 2, cy); g.rotate(yaw); g.scale(z / S, z / S); g.drawImage(base, -(p.x - X0) * S, -(p.z - Z0) * S); g.restore();
  for (const f of foes) { const [x, y] = at(f); if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue; const r = g.createRadialGradient(x, y, 0, x, y, 15); r.addColorStop(0, 'rgba(200,24,16,.42)'); r.addColorStop(1, 'rgba(200,24,16,0)'); g.fillStyle = r; g.fillRect(x - 15, y - 15, 30, 30); }
  for (const f of foes) { const [x, y] = at(f); g.fillStyle = '#7e0f0a'; g.fillRect(x - 1.2, y - 1.2, 2.4, 2.4); }
  if (path.length > 1) for (const [w, c] of [[7, '#1c1510'], [4, '#f0b429']] as const) { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.beginPath(); for (const q of path) { const [x, y] = at(q); g.lineTo(x, y); } g.stroke(); }
  const pin = (q: P, c: string, on: boolean) => { let [x, y] = at(q); x = Math.min(W - 13, Math.max(13, x)); y = Math.min(H - 13, Math.max(13, y)); g.fillStyle = c; g.strokeStyle = '#1c1510'; g.lineWidth = 2.5; g.beginPath(); if (on) { g.arc(x, y, 8, 0, 7); } else { g.moveTo(x, y - 8); g.lineTo(x + 8, y - 1); g.lineTo(x + 6, y + 7); g.lineTo(x - 6, y + 7); g.lineTo(x - 8, y - 1); g.closePath(); } g.fill(); g.stroke(); if (on) { g.fillStyle = '#1c1510'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); } };
  for (const s of spots) { const [x, y] = at(s); if (x > 0 && y > 0 && x < W && y < H) pin(s, s.state === 'clear' || s.state === 'broken' ? '#8b8674' : '#4fae78', false); }
  for (const q of esya) { const [x, y] = at(q); if (x < 0 || y < 0 || x > W || y > H) continue; g.fillStyle = '#7dffb0'; g.strokeStyle = '#1c1510'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); g.stroke(); }
  if (goal) pin(goal, '#f0b429', true);
  g.fillStyle = '#fff'; g.strokeStyle = '#1c1510'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(W / 2, cy - 10); g.lineTo(W / 2 + 7, cy + 8); g.lineTo(W / 2, cy + 4); g.lineTo(W / 2 - 7, cy + 8); g.closePath(); g.stroke(); g.fill();
}
