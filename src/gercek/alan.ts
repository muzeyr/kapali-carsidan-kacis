// Yürünebilir alan, duvar mesafesi, zemin yüksekliği ve görev rotası. Veri: merkez.json (© OpenStreetMap katkıcıları, ODbL).
import HAM from './merkez.json';
type Ham = { sinir: number[]; rota: number[]; yol: [number[], number, string][]; meydan: number[][]; cadde: number[][]; kule: number[]; bina: [number[], number, string, string][]; yuk: { adim: number; nx: number; ns: number; v: string }; dis: [number[], number][]; /** Meydan zemini: 2 plak, 3 yeşil. */ mtur: number[]; rota2: number[]; tram: number[]; durak: Record<string, [number, number]>; metro: [number, number]; yesil: number[][] };
export const MERKEZ = HAM as unknown as Ham;
export const [X0, X1, S0, S1] = MERKEZ.sinir, Q = .5, NX = Math.round((X1 - X0) / Q), NS = Math.round((S1 - S0) / Q);
export type P2 = [number, number];
/** [x, s, x, s, ...] dizisini noktalara çevirir. */
export const nokta = (d: number[]): P2[] => Array.from({ length: d.length / 2 }, (_, i) => [d[i * 2], d[i * 2 + 1]]);
export const ROTA = nokta(MERKEZ.rota), ROTA2 = nokta(MERKEZ.rota2), TRAM = nokta(MERKEZ.tram), KULE = MERKEZ.kule as P2;
/** oyna: 1 yürünür alan. bina: 1 bina. zem: 0 parke, 1 asfalt, 2 plak, 3 yeşil. */
export const oyna = new Uint8Array(NX * NS), bina = new Uint8Array(NX * NS), zem = new Uint8Array(NX * NS).fill(3);

const kis = (v: number, n: number) => Math.max(0, Math.min(n, v));
function serit(h: Uint8Array, p: P2[], r: number, d: number) { for (let n = 0; n + 1 < p.length; n++) { const [ax, as] = p[n], [bx, bs] = p[n + 1], ux = bx - ax, us = bs - as, l = ux * ux + us * us + 1e-9, i0 = kis(Math.floor((Math.min(ax, bx) - r - X0) / Q), NX), i1 = kis(Math.ceil((Math.max(ax, bx) + r - X0) / Q), NX), j0 = kis(Math.floor((Math.min(as, bs) - r - S0) / Q), NS), j1 = kis(Math.ceil((Math.max(as, bs) + r - S0) / Q), NS); for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) { const x = X0 + (i + .5) * Q - ax, s = S0 + (j + .5) * Q - as, t = kis((x * ux + s * us) / l, 1), e = x - ux * t, f = s - us * t; if (e * e + f * f < r * r) h[i * NS + j] = d; } } }
export function cokgen(h: Uint8Array, p: P2[], d: number) { let a = 1e9, b = -1e9, e = 1e9, f = -1e9; for (const [x, s] of p) { a = Math.min(a, x); b = Math.max(b, x); e = Math.min(e, s); f = Math.max(f, s); } const i0 = kis(Math.floor((a - X0) / Q), NX), i1 = kis(Math.ceil((b - X0) / Q), NX), j0 = kis(Math.floor((e - S0) / Q), NS), j1 = kis(Math.ceil((f - S0) / Q), NS); for (let j = j0; j < j1; j++) { const s = S0 + (j + .5) * Q, k: number[] = []; for (let n = 0; n < p.length; n++) { const [ax, as] = p[n], [bx, bs] = p[(n + 1) % p.length]; if (as > s !== bs > s) k.push((bx - ax) * (s - as) / (bs - as) + ax); } k.sort((u, v) => u - v); for (let n = 0; n + 1 < k.length; n += 2) for (let i = Math.max(i0, Math.ceil((k[n] - X0) / Q - .5)); i < i1 && X0 + (i + .5) * Q < k[n + 1]; i++) h[i * NS + j] = d; } }
const dik = (h: Uint8Array, a: number, b: number, c: number, e: number, d: number) => cokgen(h, [[a, c], [b, c], [b, e], [a, e]], d);

for (const y of MERKEZ.yesil) cokgen(zem, nokta(y), 3); for (const [p, g] of MERKEZ.dis) { serit(zem, nokta(p), g, 2); serit(zem, nokta(p), Math.max(2, g - 2.6), 1); }
for (const [p, r] of MERKEZ.yol) serit(oyna, nokta(p), r, 1); for (const m of MERKEZ.meydan) cokgen(oyna, nokta(m), 1);
MERKEZ.meydan.forEach((m, i) => cokgen(zem, nokta(m), MERKEZ.mtur[i] ?? 2)); for (const [p, r, t] of MERKEZ.yol) { serit(zem, nokta(p), r + .6, t === 'parke' ? 0 : 2); } for (const [p, r, t] of MERKEZ.yol) if (t !== 'parke') serit(zem, nokta(p), t === 'sokak' ? r - 1.15 : r - 3.2, 1);
dik(oyna, -8, 7, -30, 330, 1); dik(zem, -8, 7, -60, 350, 2); for (const [s, g] of [[0, 6], [73.7, 6.5], [182, 8], [287.5, 7]]) { dik(oyna, 6, 24, s - g / 2, s + g / 2, 1); dik(zem, -75, 75, s - g / 2 - .5, s + g / 2 + .5, 0); }
for (const [a, b, c, d] of MERKEZ.cadde) dik(bina, a, b, c, d, 1); for (const b of MERKEZ.bina) cokgen(bina, nokta(b[0]), 1); { const [x, s] = KULE; dik(bina, x - 3.2, x + 3.2, s - 3.2, s + 3.2, 1); }
for (let i = 0; i < oyna.length; i++) if (bina[i]) oyna[i] = 0;
{ // yalnız rotaya bağlı alan yürünür; arada kalan boşluklar kapanır
  const y = new Uint8Array(NX * NS), q = new Int32Array(NX * NS); let a = 0, b = 0; const o = Math.floor((0 - X0) / Q) * NS + Math.floor((20 - S0) / Q); q[b++] = o; y[o] = 1; while (a < b) { const n = q[a++]; for (const m of [n + 1, n - 1, n + NS, n - NS]) if (m >= 0 && m < y.length && oyna[m] && !y[m]) { y[m] = 1; q[b++] = m; } } oyna.set(y); }

let UZGECICI = new Float32Array(NX * NS);
/** Santimetre olarak saklanır; şehir on milyon hücreden fazla. Tam uzaklık dönüşümü (Felzenszwalb): her hücrenin en yakın kapalı hücreye uzaklığı, metre. */
function uzaklik(h: Uint8Array, ters: boolean) {
  const D = UZGECICI, n = Math.max(NX, NS), f = new Float32Array(n), v = new Int32Array(n), z = new Float32Array(n + 1); for (let i = 0; i < D.length; i++) D[i] = (h[i] ? 1 : 0) === (ters ? 1 : 0) ? 0 : 1e6;
  const tek = (bas: number, adim: number, m: number) => { for (let i = 0; i < m; i++) f[i] = D[bas + i * adim]; let k = 0; v[0] = 0; z[0] = -1e9; z[1] = 1e9; for (let q = 1; q < m; q++) { let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); } v[++k] = q; z[k] = s; z[k + 1] = 1e9; } k = 0; for (let q = 0; q < m; q++) { while (z[k + 1] < q) k++; const e = q - v[k]; D[bas + q * adim] = e * e + f[v[k]]; } };
  for (let i = 0; i < NX; i++) tek(i * NS, 1, NS); for (let j = 0; j < NS; j++) tek(j, NS, NX); const o = new Uint16Array(NX * NS); for (let i = 0; i < D.length; i++) o[i] = Math.min(65000, Math.sqrt(D[i]) * Q * 100); return o;
}
const DUVAR = uzaklik(oyna, false); /** Yürünür alana uzaklık; içeride 0. */ export const DISI = uzaklik(oyna, true); UZGECICI = new Float32Array(0);
const ornek = (D: Uint16Array, x: number, z: number) => { const a = (x - X0) / Q - .5, b = (-z - S0) / Q - .5, i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j; if (i < 0 || j < 0 || i >= NX - 1 || j >= NS - 1) return 0; const n = i * NS + j; return ((D[n] * (1 - v) + D[n + 1] * v) * (1 - u) + (D[n + NS] * (1 - v) + D[n + NS + 1] * v) * u) * .01; };
/** Duvara uzaklık, metre. Kapalı yerde 0. */
export const duvar = (x: number, z: number) => ornek(DUVAR, x, z) - .25;
export const disi = (x: number, z: number) => { const a = Math.floor((x - X0) / Q), b = Math.floor((-z - S0) / Q); return a < 0 || b < 0 || a >= NX || b >= NS ? 99 : DISI[a * NS + b] * .01; };
const hucre = (h: Uint8Array, x: number, z: number) => { const a = Math.floor((x - X0) / Q), b = Math.floor((-z - S0) / Q); return a < 0 || b < 0 || a >= NX || b >= NS ? 0 : h[a * NS + b]; };
export const binada = (x: number, z: number) => hucre(bina, x, z), yurunur = (x: number, z: number) => hucre(oyna, x, z), zeminTuru = (x: number, z: number) => hucre(zem, x, z);
/** Noktayı duvarlardan r kadar uzağa iter. */
export function it(x: number, z: number, r: number): P2 {
  for (let n = 0; n < 3; n++) { const d = duvar(x, z); if (d >= r) break; const e = .5, gx = ornek(DUVAR, x + e, z) - ornek(DUVAR, x - e, z) - (ornek(DISI, x + e, z) - ornek(DISI, x - e, z)), gz = ornek(DUVAR, x, z + e) - ornek(DUVAR, x, z - e) - (ornek(DISI, x, z + e) - ornek(DISI, x, z - e)), l = Math.hypot(gx, gz); if (l < 1e-4) { x += .31; continue; } const k = r - d + ornek(DISI, x, z); x += gx / l * k; z += gz / l * k; } return [x, z]; }
/** İki nokta arasında bina yok mu? */
export function gorur(ax: number, az: number, bx: number, bz: number) { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d); for (let i = 1; i < n; i++) if (binada(ax + (bx - ax) * i / n, az + (bz - az) * i / n)) return false; return true; }

const Y = MERKEZ.yuk, YV = Uint8Array.from(atob(Y.v), c => c.charCodeAt(0));
/** Zemin yüksekliği. Tophane tepesi dışında sıfırdır. */
export function yukseklik(x: number, z: number) { const a = (x - X0) / Y.adim, b = (-z - S0) / Y.adim, i = Math.floor(a), j = Math.floor(b); if (i < 0 || j < 0 || i >= Y.nx - 1 || j >= Y.ns - 1) return 0; const n = i * Y.ns + j, u = a - i, v = b - j; return ((YV[n] * (1 - v) + YV[n + 1] * v) * (1 - u) + (YV[n + Y.ns] * (1 - v) + YV[n + Y.ns + 1] * v) * u) * .1; }

export type Hat = { boy: number; /** Hattaki en yakın yerin baştan uzaklığı. */ rotada: (x: number, s: number) => number; nokta: (t: number) => P2 };
/** Çizgi boyunca ölçen yardımcı: görev rotaları ve tramvay hattı. */
export function hat(R: P2[]): Hat { const B = R.reduce<number[]>((a, p, i) => { a.push(i ? a[i - 1] + Math.hypot(p[0] - R[i - 1][0], p[1] - R[i - 1][1]) : 0); return a; }, []), boy = B[B.length - 1];
  return { boy, rotada: (x, s) => { let en = 1e9, t = 0; for (let i = 0; i + 1 < R.length; i++) { const [ax, as] = R[i], ux = R[i + 1][0] - ax, us = R[i + 1][1] - as, l = ux * ux + us * us + 1e-9, q = kis(((x - ax) * ux + (s - as) * us) / l, 1), d = Math.hypot(x - ax - ux * q, s - as - us * q); if (d < en) { en = d; t = B[i] + Math.sqrt(l) * q; } } return t; },
    nokta: t => { t = kis(t, boy); let i = 0; while (i + 2 < B.length && B[i + 1] < t) i++; const k = (t - B[i]) / (B[i + 1] - B[i] || 1); return [R[i][0] + (R[i + 1][0] - R[i][0]) * k, R[i][1] + (R[i + 1][1] - R[i][1]) * k]; } }; }
const H1 = hat(ROTA); export const H2 = hat(ROTA2), HT = hat(TRAM), ROTABOY = H1.boy, rotada = H1.rotada, rotaNokta = H1.nokta;
// ---- yol bulma: 1 metrelik ızgarada hedeften dışarı yayılan uzaklık
const YX = NX >> 1, YS = NS >> 1, GEC = new Uint8Array(YX * YS); for (let i = 0; i < YX; i++) for (let j = 0; j < YS; j++) { const n = i * 2 * NS + j * 2; GEC[i * YS + j] = Math.min(DUVAR[n], DUVAR[n + 1], DUVAR[n + NS], DUVAR[n + NS + 1]) >= 75 ? 1 : 0; }
/** Araç, ağaç gibi engelleri yol bulmaya işler. */
export function engelIsle(E: { x: number; z: number; r: number }[]) { for (const e of E) { const R = e.r + .28; for (let i = Math.floor(e.x - R - X0); i <= e.x + R - X0; i++) for (let j = Math.floor(-e.z - R - S0); j <= -e.z + R - S0; j++) if (i >= 0 && j >= 0 && i < YX && j < YS && Math.hypot(X0 + i + .5 - e.x, S0 + j + .5 + e.z) < R) GEC[i * YS + j] = 0; } }
export class YolAlani {
  private d = new Uint16Array(YX * YS); private q = new Int32Array(YX * YS); private dolu = 0; private ken = 0; private kx = 1e9; private ks = 0;
  /** Hedef yer değiştirdiyse alanı yeniden yayar. en: en çok kaç metre. */
  kur(x: number, z: number, en = 65000, esik = .9) { if (en <= this.ken && Math.hypot(x - this.kx, z - this.ks) < esik) return; this.ken = en; this.kx = x; this.ks = z; const { d, q } = this; for (let i = 0; i < this.dolu; i++) d[q[i]] = 0; let a = 0, b = 0; const I = Math.floor(x - X0), J = Math.floor(-z - S0); for (let R = 0; R < 9 && !b; R++) for (let i = I - R; i <= I + R; i++) for (let j = J - R; j <= J + R; j++) if (Math.max(Math.abs(i - I), Math.abs(j - J)) === R && i > 0 && j > 0 && i < YX - 1 && j < YS - 1 && GEC[i * YS + j] && !d[i * YS + j]) { d[i * YS + j] = 1; q[b++] = i * YS + j; }
    while (a < b) { const n = q[a++], v = d[n] + 1; if (v > en) break; for (const m of [n + 1, n - 1, n + YS, n - YS]) if (GEC[m] && !d[m]) { d[m] = v; q[b++] = m; } } this.dolu = b; }
  private deger(i: number, j: number) { return i < 0 || j < 0 || i >= YX || j >= YS ? 0 : this.d[i * YS + j]; }
  private bas(x: number, z: number): [number, number] | null { const I = Math.floor(x - X0), J = Math.floor(-z - S0); let en = 1e9, o: [number, number] | null = null; for (let R = 0; R < 4 && !o; R++) for (let i = I - R; i <= I + R; i++) for (let j = J - R; j <= J + R; j++) { const v = this.deger(i, j); if (v && v < en) { en = v; o = [i, j]; } } return o; }
  gecer(x: number, z: number) { const i = Math.floor(x - X0), j = Math.floor(-z - S0); return i >= 0 && j >= 0 && i < YX && j < YS && !!GEC[i * YS + j]; }
  /** Hedefe inen komşu hücrenin yönü; kalabalık bunu izler. Yol yoksa false. */
  akis(x: number, z: number, o: { x: number; z: number; d: number }) { const I = Math.floor(x - X0), J = Math.floor(-z - S0), v = this.deger(I, J); if (!v) return false; let gx = 0, gz = 0; for (let u = -1; u < 2; u++) for (let w = -1; w < 2; w++) { const k = this.deger(I + u, J + w); if ((u || w) && k) { const f = (v - k) / (u && w ? 2 : 1); gx += u * f; gz -= w * f; } } const l = Math.hypot(gx, gz); o.d = v; if (l < .01) { o.x = o.z = 0; return true; } o.x = gx / l; o.z = gz / l; return true; }
  /** Buradan hedefe yürüyüş uzaklığı; ulaşılmıyorsa 0. */
  uzaklik(x: number, z: number) { const b = this.bas(x, z); return b ? this.deger(...b) : 0; }
  /** Hedefe giden yolda, düz görülen en ileri nokta [x, z]. */
  ileri(x: number, z: number, adim: number): [number, number] | null { const b = this.bas(x, z); if (!b) return null; let [i, j] = b, son: [number, number] = [X0 + i + .5, -(S0 + j + .5)]; for (let n = 0; n < adim; n++) { let v = this.deger(i, j), I = i, J = j; if (v <= 1) break; for (let u = -1; u < 2; u++) for (let w = -1; w < 2; w++) { if (u && w && !(this.deger(i + u, j) && this.deger(i, j + w))) continue; const k = this.deger(i + u, j + w); if (k && k < v) { v = k; I = i + u; J = j + w; } } if (I === i && J === j) break; i = I; j = J; const p: [number, number] = [X0 + i + .5, -(S0 + j + .5)]; if (n > 1 && !duzYol(x, z, p[0], p[1])) break; son = p; } return son; }
}
/** Araç ve bina olmadan düz yürünür mü? */
export function duzYol(ax: number, az: number, bx: number, bz: number) { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d * 1.6); for (let i = 1; i < n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; if (Math.hypot(x - ax, z - az) > .8 && Math.hypot(bx - x, bz - z) > .6 && !GEC[Math.floor(x - X0) * YS + Math.floor(-z - S0)]) return false; } return true; }
const HEDEF = new YolAlani(); /** Oyuncuya giden yol; zombiler kullanır. */ export const AV = new YolAlani();
/** Hedefe giden yolda görülen ara nokta; hedef açıkça görülüyorsa kendisi. */
export function yonlen(px: number, pz: number, h: P2): P2 { if (Math.hypot(h[0] - px, -h[1] - pz) < 3 || Math.hypot(h[0] - px, -h[1] - pz) < 34 && duzYol(px, pz, h[0], -h[1])) return h; HEDEF.kur(h[0], -h[1], 65000, 2.5); const n = HEDEF.ileri(px, pz, 30); return n ? [n[0], -n[1]] : h; }
export function yolBoyu(px: number, pz: number, h: P2) { HEDEF.kur(h[0], -h[1], 65000, 2.5); return HEDEF.uzaklik(px, pz) * .8; }
