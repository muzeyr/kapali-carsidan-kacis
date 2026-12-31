// Gerçek sokak düzenine göre plan (kaynak: OpenStreetMap katkıcıları, ODbL), 6 metrelik karelere yuvarlandı.
// Oyunda yukarı (-z) batı, sol (-x) güneydir: Kapalı Çarşı Caddesi'nden batıya, sonra Ulucami Caddesi'nden güneye.
// h ana hol, c kapalı yan sokak, o açık sokak, p meydan ve park, B enkaz (geçilmez ama görünür), # yapı
import { bolum, type Tur, type Yapi, type Yol } from './bolum';

// Girilen binaların katları, haritanın görünmeyen altına yan yana dizilir: her kat 5 x 3 karedir, merdivenler aralarında ışınlar.
const EVLER = bolum.binalar ?? [], KW = 5, KH = 3;
export const CELL = 6, SEHIR = bolum.boyut.r, ROWS = SEHIR + (EVLER.length ? 3 + Math.max(...EVLER.map(b => b.kat)) * (KH + 2) : 0), COLS = Math.max(bolum.boyut.c, EVLER.length * (KW + 2) + 1);
export type Kind = 'h' | 'c' | 'o' | 'p' | 'i' | '#';
export type Cell = { c: number; r: number };
export type Box = { x: number; z: number; w: number; d: number };
export const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
const HARF: Record<Tur, Kind> = { hol: 'h', kapali: 'c', sokak: 'o', meydan: 'p', bina: '#' };
const kinds: Kind[][] = Array.from({ length: ROWS }, () => Array<Kind>(COLS).fill('#'));
const roads: (Yol | null)[][] = Array.from({ length: ROWS }, () => Array<Yol | null>(COLS).fill(null));
const names: string[][] = Array.from({ length: ROWS }, () => Array<string>(COLS).fill(''));
for (const y of bolum.yollar) for (let r = Math.max(1, y.r0); r <= Math.min(SEHIR - 2, y.r1); r++) for (let c = Math.max(1, y.c0); c <= Math.min(bolum.boyut.c - 2, y.c1); c++) if (kinds[r][c] === '#' || y.ustune) { kinds[r][c] = HARF[y.tur]; names[r][c] = y.ad; roads[r][c] = y.tur === 'bina' ? null : y; }
const katKare = (b: number, k: number) => ({ c0: 1 + b * (KW + 2), r0: SEHIR + 2 + k * (KH + 2) });
EVLER.forEach((b, i) => { for (let k = 0; k < b.kat; k++) { const { c0, r0 } = katKare(i, k); for (let r = 0; r < KH; r++) for (let c = 0; c < KW; c++) if (!(r === 1 && (c === 1 || c === 3))) { kinds[r0 + r][c0 + c] = 'i'; names[r0 + r][c0 + c] = `${b.ad} · ${k + 1}. kat`; } } });
const blocked = new Set(bolum.enkaz.map(e => e.join()));
export const kind = (c: number, r: number): Kind => kinds[r]?.[c] ?? '#';
export const streetName = (x: number, z: number) => { const { c, r } = cellAt(x, z); return names[r]?.[c] ?? ''; };
export const debris = (c: number, r: number) => blocked.has(`${c},${r}`);
/** Mimaride boşluk olan hücre: yürünemese de duvar değildir. */
export const space = (c: number, r: number) => kind(c, r) !== '#';
export const open = (c: number, r: number) => space(c, r) && !debris(c, r);
export const hall = (c: number, r: number) => kind(c, r) === 'h';
/** Ulu Cami'nin oturduğu ada. */
const inside = (tur: string) => { const y = bolum.yapilar.find(q => q.tur === tur); return (c: number, r: number) => !!y && c >= y.c0 && c <= y.c1 && r >= y.r0 && r <= y.r1; };
export const mosque = inside('cami');
/** Yapı türüne göre konum. */
export const yapi = (tur: string) => bolum.yapilar.find(q => q.tur === tur);
export const building = (c: number, r: number): Yapi | undefined => bolum.yapilar.find(y => (y.tur === 'bina' || y.tur === 'sur') && c >= y.c0 && c <= y.c1 && r >= y.r0 && r <= y.r1);
/** Karenin sokağı: cephe tarzı ve döşemenin yönü. */
export const road = (c: number, r: number) => roads[r]?.[c] ?? null;
/** Emir Han'ın cephesi. */
export const emirHan = inside('emirhan');
export const outdoors = (k: Kind) => k === 'o' || k === 'p';
const HOME = bolum.baslangic.r;
export const cx = (c: number) => (c - 26.5) * CELL;
export const cz = (r: number) => (r - HOME) * CELL;
export const cellAt = (x: number, z: number): Cell => ({ c: Math.round(x / CELL + 26.5), r: Math.round(z / CELL) + HOME });
export const solid = (x: number, z: number) => { const { c, r } = cellAt(x, z); return !open(c, r); };
export const streets: Cell[] = [], rooms: Cell[] = [];
for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { if (open(c, r) && kind(c, r) !== 'i') streets.push({ c, r }); if (space(c, r)) rooms.push({ c, r }); }
export const START: Cell = { c: bolum.baslangic.c, r: HOME }, EXITS = bolum.cikislar.map(e => ({ x: cx(e.c), z: cz(e.r), ad: e.ad, tram: e.tur === 'tramvay' }));
export const startX = hall(START.c, START.r) ? 0 : cx(START.c);

/** Bina katları ve geçitler. Bir geçit iki ucu birbirine bağlar: a aşağıda ya da dışarıda, b yukarıda ya da içeride. */
export type Kat = { bina: number; kat: number; x: number; z: number; ad: string };
export type Gecit = { bina: number; kat: number; a: { x: number; z: number }; b: { x: number; z: number }; ay: number; by: number };
export const katlar: Kat[] = [], gecitler: Gecit[] = [];
EVLER.forEach((b, i) => { const [dx, dz] = DIRS[b.yon]; for (let k = 0; k < b.kat; k++) {
  const { c0, r0 } = katKare(i, k); katlar.push({ bina: i, kat: k, x: cx(c0 + 2), z: cz(r0 + 1), ad: b.ad }); const giris = { x: cx(c0), z: cz(r0 + 2) + .6 };
  if (!k) gecitler.push({ bina: i, kat: 0, a: { x: cx(b.c) + dx * 4.1, z: cz(b.r) + dz * 4.1 }, b: giris, ay: Math.atan2(-dx, -dz), by: -Math.PI / 2 });
  else { const alt = katKare(i, k - 1); gecitler.push({ bina: i, kat: k, a: { x: cx(alt.c0 + 4), z: cz(alt.r0) - .6 }, b: giris, ay: Math.PI / 2, by: -Math.PI / 2 }); }
} });
/** Noktanın bulunduğu kat; dışarıda null. */
export const katAt = (x: number, z: number) => { const { c, r } = cellAt(x, z); if (r < SEHIR + 1) return null; return katlar.find(k => Math.abs(k.x - x) <= KW * 3 + 1 && Math.abs(k.z - z) <= KH * 3 + 1 && c >= 0) ?? null; };
/** Başka bir kattaki hedefe giderken önce varılacak geçidin ucu. */
export function kapidan(from: { x: number; z: number }, to: { x: number; z: number }) {
  const f = katAt(from.x, from.z), t = katAt(to.x, to.z); if (f === t) return to; const bul = (b: number, k: number) => gecitler.find(g => g.bina === b && g.kat === k)!;
  if (!f) return bul(t!.bina, 0).a; if (t && t.bina === f.bina && t.kat > f.kat) return bul(f.bina, f.kat + 1).a; return bul(f.bina, f.kat).b;
}
/** Meydandaki engeller; hem gövde hem yol bulma bunları bilir. */
export type Prop = Box & { t: 'lawn' | 'pool' | 'tree' | 'bench' | 'canopy' | 'wall' | 'planter' | 'car' | 'tram' | 'oldtram' | 'pyramid' | 'desk' | 'closet' | 'bed' | 'gen'; h: number };
/** Nesne adı -> [oyundaki tür, en, boy, yükseklik] */
export const NESNE: Record<string, [Prop['t'], number, number, number]> = {
  cim: ['lawn', 10, 6, 1.7], havuz: ['pool', 10, 10, 1.7], bank: ['bench', 3.4, 3.4, .9], cesme: ['canopy', 1.4, 12, 1.3], agac: ['tree', 1.1, 1.1, 3], duvar: ['wall', 4, .7, 1.7], ciceklik: ['planter', 2, 2, .9], araba: ['car', 2, 4.6, 1.5], ipekbocegi: ['tram', 2.7, 24, 3.4], nostalji: ['oldtram', 2.3, 9.4, 3.3], piramit: ['pyramid', 12, 12, 8], masa: ['desk', 2, 1, .8], dolap: ['closet', 1.8, .7, 2.1], yatak: ['bed', 1.6, 2.3, .6], jenerator: ['gen', 2, 1.3, 1.4],
};
export const props: Prop[] = bolum.nesneler.filter(n => NESNE[n.tur]).map(n => { const [t, w, d, h] = NESNE[n.tur], q = n.yon ? [d, w] : [w, d]; return { t, x: cx(n.c), z: cz(n.r), w: n.w ?? q[0], d: n.d ?? q[1], h }; });
{ // katların eşyası: duvar diplerine, geçitlerden uzağa
  const rnd = rng(41), T = ['masa', 'dolap', 'yatak', 'masa', 'dolap']; for (const k of katlar) for (let n = 0; n < 7; n++) { const tur = T[Math.floor(rnd() * T.length)], [t, w, d, h] = NESNE[tur], yan = rnd() < .5, ust = rnd() < .5, x = k.x + (rnd() - .5) * 22, z = k.z + (ust ? -1 : 1) * (9 - (yan ? w : d) / 2 - .35); if (gecitler.some(g => [g.a, g.b].some(q => Math.hypot(q.x - x, q.z - z) < 4.2)) || props.some(p => Math.hypot(p.x - x, p.z - z) < 3)) continue; props.push({ t, x, z, w: yan ? d : w, d: yan ? w : d, h }); }
}

/** Sığınaklar. dir: dükkânda cephenin baktığı yön; door: dışarıda durulan nokta. */
export type Shelter = { type: 'shop' | 'bus'; name: string; x: number; z: number; dir: number; hw: number; hd: number; floor: number; door: { x: number; z: number }; inside: { x: number; z: number }; group: { x: number; z: number; rx: number; rz: number; n: number }; out: { x: number; z: number } };
const shop = (name: string, c: number, r: number, dir: number, group: Shelter['group']): Shelter => {
  const [dx, dz] = DIRS[dir], fx = cx(c) + dx * 3, fz = cz(r) + dz * 3; // oda, cephenin 0.3 - 4.7 m gerisinde
  return { type: 'shop', name, x: fx - dx * 2.5, z: fz - dz * 2.5, dir, hw: dx ? 2.2 : 2.1, hd: dx ? 2.1 : 2.2, floor: 0, door: { x: fx + dx * 1, z: fz + dz * 1 }, inside: { x: fx - dx * 1, z: fz - dz * 1 }, out: { x: dx, z: dz }, group };
};
const bus = (ad: string, x: number, z: number, group: Shelter['group']): Shelter => ({ type: 'bus', name: ad, x, z, dir: 0, hw: 4.3, hd: 1.08, floor: .32, door: { x: x + 2.6, z: z - 2.7 }, inside: { x: x + 1.6, z }, out: { x: 0, z: -1 }, group });
export const shelters: Shelter[] = bolum.siginaklar.map(s => { const g = { x: cx(s.grup.c), z: cz(s.grup.r), rx: s.grup.rx, rz: s.grup.rz, n: s.grup.sayi }; return s.tur === 'otobus' ? bus(s.ad, cx(s.c), cz(s.r), g) : shop(s.ad, s.c, s.r, s.yon ?? 0, g); });
export const isShop = (c: number, r: number) => bolum.siginaklar.some(s => s.tur === 'dukkan' && s.c === c && s.r === r);

export function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Duvar diplerindeki tezgâhlar. dir: arkasındaki duvarın yönü. */
export const stalls: (Box & { dir: number; kind: number })[] = [];
{
  const rnd = rng(16), bos = [...(bolum.arabalar ?? []), ...(bolum.kozalar ?? []), ...(bolum.yanGorevler ?? []).map(g => g.veren)].map(q => ({ x: cx(q.c), z: cz(q.r) })).concat(gecitler.map(g => g.a), props.filter(p => ['car', 'tram', 'oldtram', 'gen'].includes(p.t))); // arabaların, kapıların ve kişilerin önü açık kalır
  for (const { c, r } of streets) {
    if (kind(c, r) === 'p' || Math.hypot(cx(c) - cx(START.c), cz(r)) < 16 || EXITS.some(e => Math.hypot(cx(c) - e.x, cz(r) - e.z) < 12) || shelters.some(h => Math.hypot(cx(c) - h.x, cz(r) - h.z) < 11)) continue;
    const walls = DIRS.map((_, i) => i).filter(i => !space(c + DIRS[i][0], r + DIRS[i][1]) && !mosque(c + DIRS[i][0], r + DIRS[i][1]));
    if (!walls.length || rnd() > (kind(c, r) === 'c' ? 0.25 : road(c, r)?.cephe && road(c, r)?.cephe !== 'ahsap' ? 0.16 : 0.55)) continue; // ana caddeler araba geçecek kadar açık
    const dir = walls[Math.floor(rnd() * walls.length)], [dx, dz] = DIRS[dir];
    const side = (rnd() - 0.5) * 1.6; if (bos.some(q => Math.hypot(q.x - cx(c) - dx * 2.2, q.z - cz(r) - dz * 2.2) < 4.5)) continue;
    stalls.push({ x: cx(c) + dx * 2.2 + (dx ? 0 : side), z: cz(r) + dz * 2.2 + (dz ? 0 : side), w: dx ? 1.1 : 2.4, d: dx ? 2.4 : 1.1, dir, kind: Math.floor(rnd() * 4) });
  }
}

// ---- yol bulma: 1.5 m aralıklı ızgara ------------------------------------------------
const N = 4, S = CELL / N, GW = COLS * N, GH = ROWS * N;
const X0 = cx(0) - CELL / 2 + S / 2, Z0 = cz(0) - CELL / 2 + S / 2;
const free = new Uint8Array(GW * GH);
for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
  const x = X0 + i * S, z = Z0 + j * S;
  free[j * GW + i] = Number(!solid(x, z)
    && !shelters.some(h => h.type === 'bus' && Math.abs(x - h.x) < 5.1 && Math.abs(z - h.z) < 1.85)
    && !props.some(b => Math.abs(x - b.x) < b.w / 2 + 0.45 && Math.abs(z - b.z) < b.d / 2 + 0.45)
    && !stalls.some(b => Math.abs(x - b.x) < b.w / 2 + 0.4 && Math.abs(z - b.z) < b.d / 2 + 0.4));
}
const node = (x: number, z: number) => Math.min(GH - 1, Math.max(0, Math.round((z - Z0) / S))) * GW + Math.min(GW - 1, Math.max(0, Math.round((x - X0) / S)));

/** Park etmiş arabaların kapladığı düğümler; arabalar yer değiştirince yenilenir. */
const dolu = new Uint8Array(GW * GH);
export function arabaDolu(l: { x: number; z: number; yaw: number }[]) { dolu.fill(0); for (const a of l) { const s = Math.sin(a.yaw), c = Math.cos(a.yaw); for (let u = -2.7; u <= 2.7; u += .6) for (const w of [-1.3, -.6, 0, .6, 1.3]) dolu[node(a.x - s * u + c * w, a.z - c * u - s * w)] = 1; } }

export class Field {
  dist = new Float32Array(GW * GH);
  private queue = new Int32Array(GW * GH);
  update(x: number, z: number, more: { x: number; z: number }[] = []) {
    const { dist, queue } = this;
    dist.fill(Infinity);
    let head = 0, tail = 0;
    const s = node(x, z); dist[s] = 0; queue[tail++] = s;
    for (const m of more) { const n = node(m.x, m.z); dist[n] = 0; queue[tail++] = n; }
    while (head < tail) {
      const n = queue[head++];
      for (const [dx, dz] of DIRS) { const m = n + dx + dz * GW; if (free[m] && (!dolu[m] || dolu[n]) && dist[m] === Infinity) { dist[m] = dist[n] + 1; queue[tail++] = m; } }
    }
    return this;
  }
  /** Hedefe kalan yaklaşık yol, metre. */
  at(x: number, z: number) { const n = node(x, z); let d = this.dist[n]; if (d === Infinity) for (const m of [n - 1, n + 1, n - GW, n + GW, n - GW - 1, n - GW + 1, n + GW - 1, n + GW + 1]) d = Math.min(d, this.dist[m] ?? Infinity); return d * S; }
  /** Hedefe doğru birim yön. */
  toward(x: number, z: number, out: { x: number; z: number }) {
    const n = node(x, z); let best = this.dist[n], bi = 0, bj = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const m = n + i + j * GW, d = this.dist[m];
      if (d === undefined || d === Infinity || (i && j && (!free[n + i] || !free[n + j * GW]))) continue;
      const cost = d - (i && j ? 0.1 : 0);
      if (cost < best || best === Infinity) { best = cost; bi = i; bj = j; }
    }
    const gx = X0 + (n % GW + bi) * S - x, gz = Z0 + (Math.floor(n / GW) + bj) * S - z, l = Math.hypot(gx, gz) || 1;
    out.x = gx / l; out.z = gz / l;
  }
}

/** Hedefe giden yolun noktaları (harita çizgisi için). */
export function trace(f: Field, x: number, z: number, max = 90) { const pts = [{ x, z }], d = { x: 0, z: 0 }; for (let i = 0; i < max && f.at(x, z) > 2; i++) { f.toward(x, z, d); x += d.x * 1.7; z += d.z * 1.7; pts.push({ x, z }); } return pts; }

/** İki nokta arasında duvar yoksa true. */
export function sees(ax: number, az: number, bx: number, bz: number) {
  const n = Math.ceil(Math.hypot(bx - ax, bz - az));
  for (let i = 1; i < n; i++) if (solid(ax + (bx - ax) * i / n, az + (bz - az) * i / n)) return false;
  return true;
}

/** Hücre hücre en kısa yol; çıkış tabelaları için. */
export function route(from: Cell, to: Cell) {
  const key = (p: Cell) => p.r * COLS + p.c, prev = new Map<number, Cell | null>([[key(to), null]]), q = [to];
  for (const p of q) for (const [dx, dz] of DIRS) {
    const n = { c: p.c + dx, r: p.r + dz };
    if (open(n.c, n.r) && !prev.has(key(n))) { prev.set(key(n), p); q.push(n); }
  }
  const path: Cell[] = []; let p: Cell | null | undefined = from;
  while (p) { path.push(p); p = prev.get(key(p)); }
  return path;
}
