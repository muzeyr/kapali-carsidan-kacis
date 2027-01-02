// Sağ üstteki küçük harita: binalar, yollar, hedef ve sen. Yukarı, baktığın yöndür.
import { bina, NS, NX, oyna, Q, S0, X0, zem } from './alan';
const K = 2, W = NS / K | 0, H = NX / K | 0;
let T: HTMLCanvasElement | null = null;
function taban() { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d')!, d = x.createImageData(W, H); for (let i = 0; i < H; i++) for (let j = 0; j < W; j++) { const n = i * K * NS + j * K, k = (i * W + j) * 4, [r, g, b] = oyna[n] ? [236, 232, 224] : bina[n] ? [92, 84, 74] : zem[n] === 3 ? [52, 74, 38] : [112, 108, 98]; d.data[k] = r; d.data[k + 1] = g; d.data[k + 2] = b; d.data[k + 3] = 255; } x.putImageData(d, 0, 0); return c; }
/** hedef [x, s] görüş dışındaysa kenarda gösterilir. */
export function miniCiz(c: HTMLCanvasElement, px: number, pz: number, bak: number, hedef: [number, number] | null, zombi: { x: number; z: number; olu: number; uyku: boolean }[]) {
  T ??= taban(); const x = c.getContext('2d')!, B = c.width, o = B / 2, olc = B / 120; x.save(); x.fillStyle = '#26301c'; x.fillRect(0, 0, B, B); x.translate(o, o * 1.25); x.rotate(bak + Math.PI / 2 + Math.PI); x.scale(olc, olc); // harita: sağ doğu (s), aşağı güney (x)
  x.imageSmoothingEnabled = true; x.drawImage(T, S0 + pz, X0 - px, W * K * Q, H * K * Q); x.fillStyle = '#7d1512'; for (const q of zombi) if (!q.olu && !q.uyku && Math.hypot(q.x - px, q.z - pz) < 45) { x.beginPath(); x.arc(-q.z + pz, q.x - px, 1.5, 0, 7); x.fill(); } x.restore();
  if (hedef) { const a = bak + Math.PI * 1.5, ds = (hedef[1] + pz) * olc, dx = (hedef[0] - px) * olc; let X = ds * Math.cos(a) - dx * Math.sin(a), Y = ds * Math.sin(a) + dx * Math.cos(a); const m = Math.min(1, (o - 13) / Math.max(Math.abs(X), 1), Y < 0 ? (o * 1.25 - 13) / Math.max(-Y, 1) : (B - o * 1.25 - 13) / Math.max(Y, 1)); X *= m; Y *= m; x.fillStyle = '#dc1818'; x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); for (let i = 0; i < 6; i++) { const w = i * Math.PI / 3 + Math.PI / 6; x.lineTo(o + X + Math.cos(w) * 9, o * 1.25 + Y + Math.sin(w) * 9); } x.closePath(); x.fill(); x.stroke(); }
  x.fillStyle = '#fff'; x.strokeStyle = '#131313'; x.lineWidth = 3; x.beginPath(); x.moveTo(o, o * 1.25 - 11); x.lineTo(o + 8, o * 1.25 + 8); x.lineTo(o, o * 1.25 + 3); x.lineTo(o - 8, o * 1.25 + 8); x.closePath(); x.stroke(); x.fill();
}
