// Zipline ve halatla iniş: Tophane'den Cumhuriyet Caddesi'ne iki ayak, surdan aşağı iki ip.
import * as THREE from 'three';
import type { Insan } from './insanlar';
import { uzan, sapTut } from './silah';
import { bacak } from './ik';
import { yukseklik, type P2 } from './alan';
import { Kit } from './kit';
import type { Engel } from './sokak';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** Kablo noktaları [x, s, kablo yüksekliği]. Binalar bu hattın altında alçak tutulur (sehir.ts). */
export const KABLO: [number, number, number][] = [[-31, -430, 29.5], [0, -27, 12.5], [0, 66, 3.1]];
/** Kablonun bu noktadaki yüksekliği; hattan 5 m uzaktaysa sonsuz. */
export function kabloBoyu(x: number, s: number) { let en = 1e9; for (let i = 0; i + 1 < KABLO.length; i++) { const [a, b, h] = KABLO[i], [c, d, g] = KABLO[i + 1], ux = c - a, us = d - b, l = ux * ux + us * us, t = ((x - a) * ux + (s - b) * us) / l; if (t < 0 || t > 1 || Math.hypot(x - a - ux * t, s - b - us * t) > 7) continue; en = Math.min(en, h + (g - h) * t - sarkma(i, t)); } return en; }
const sarkma = (i: number, t: number) => Math.sin(t * Math.PI) * (i ? .8 : 3.2);
export type Inis = { tur: 'zip' | 'ip'; ad: string; /** Binilen yer. */ x: number; z: number; boy: number; /** t metre sonra ayak ya da kablo noktası. */ nokta: (t: number, o: THREE.Vector3) => THREE.Vector3; hiz: (t: number) => number };
function inis(tur: 'zip' | 'ip', ad: string, P: THREE.Vector3[], hiz: (t: number, boy: number) => number, bin: P2): Inis { const B = [0]; for (let i = 1; i < P.length; i++) B.push(B[i - 1] + P[i].distanceTo(P[i - 1])); const boy = B[B.length - 1]; return { tur, ad, x: bin[0], z: -bin[1], boy, hiz: t => hiz(t, boy), nokta: (t, o) => { t = Math.max(0, Math.min(boy, t)); let i = 0; while (i + 2 < B.length && B[i + 1] < t) i++; return o.lerpVectors(P[i], P[i + 1], (t - B[i]) / (B[i + 1] - B[i])); } }; }
/** Surdan inilen ipler: üstte bağlı yer, altta varış [x, s]. */
const IPLER: [P2, P2][] = [[[-150, -440], [-206, -486]], [[-120, -386], [-196, -392]]];

export function halatKur(scene: THREE.Scene, M: Record<string, THREE.Material>, engel: Engel[]): Inis[] {
  const k = new Kit(), L: Inis[] = [], Z: THREE.Vector3[] = []; KABLO.slice(0, -1).forEach(([x, s, h], i) => { const [a, b, g] = KABLO[i + 1]; for (let n = i ? 1 : 0; n <= 40; n++) { const t = n / 40; Z.push(V(x + (a - x) * t, h + (g - h) * t - sarkma(i, t), -(s + (b - s) * t))); } });
  for (let i = 1; i < Z.length; i++) for (const d of [-.05, .05]) k.boru('celik', [Z[i - 1].x + d, Z[i - 1].y, Z[i - 1].z], [Z[i].x + d, Z[i].y, Z[i].z], .014, '#6a6a68', 5);
  // kalkış iskelesi: Tophane'de ahşap kule
  { const [x, s] = KABLO[0], y = yukseklik(x, -s), ust = KABLO[0][2] - 2.35; for (const a of [-1.3, 1.3]) for (const b of [-1.3, 1.3]) { k.boru('ahsap', [x + a, y - .3, -s + b + 1.6], [x + a, ust + (b > 0 ? 3.1 : 1.1), -s + b + 1.6], .11, '#8a6a4a', 8); } for (let i = 0; i < 9; i++) k.kutu('ahsap', x - 1.4 + i * .35, ust - .05, -s + 1.6, .32, .07, 2.9, i % 2 ? '#9a7a58' : '#8a6a4a', 1); for (const [a, b] of [[-1.3, 1.3], [1.3, -1.3]]) k.boru('ahsap', [x + a, y + .3, -s + 1.6 - 1.3], [x + b, ust - .2, -s + 1.6 - 1.3], .05, '#7a5a3c', 6); k.boru('ahsap', [x - 1.5, ust + 2.5, -s + 2.9], [x + 1.5, ust + 2.5, -s + 2.9], .1, '#7a5a3c', 8); for (let i = 0; i < 16; i++) k.boru('ahsap', [x - .35, y + .2 + i * .32, -s + 3.15], [x + .35, y + .2 + i * .32, -s + 3.15], .025, '#9a7a58', 6); for (const a of [-.35, .35]) k.boru('ahsap', [x + a, y, -s + 3.15], [x + a, ust + .3, -s + 3.15], .04, '#7a5a3c', 6); for (const a of [-1.2, 0, 1.2]) for (const b of [-1.2, 1.2]) engel.push({ x: x + a, z: -s + 1.6 + b, r: .45 }); }
  // ara direk: caddenin batı ucunda çelik ayak
  { const [x, s, h] = KABLO[1]; for (const a of [-3.1, 3.1]) { k.boru('demir', [x + a, 0, -s], [x + a * .12, h + .5, -s], .13, '#7a2a24', 10); engel.push({ x: x + a * .97, z: -s, r: .3 }); } for (const t of [.35, .65]) k.boru('demir', [x - 3.1 * (1 - t * .88), h * t, -s], [x + 3.1 * (1 - t * .88), h * t, -s], .07, '#7a2a24', 8); k.kutu('demir', x, h + .3, -s, 1.1, .3, .4, '#3a3d40'); }
  { const [x, s, h] = KABLO[2]; k.boru('demir', [x, 0, -s - 2.2], [x, h + .3, -s - 2.2], .12, '#7a2a24', 10); k.boru('celik', [x, h, -s], [x, h, -s - 2.2], .014, '#6a6a68', 5); for (let i = 0; i < 3; i++) k.geo('kumas', new THREE.CylinderGeometry(.42, .42, .28, 16), new THREE.Matrix4().makeTranslation(x, .14 + i * .29, -s - 1.6), ['#1d1b1a', '#c4161c', '#1d1b1a'][i]); engel.push({ x, z: -s - 1.9, r: .55 }); }
  L.push(inis('zip', 'Zipline', Z, (t, b) => { const kalan = b - t - .4; return Math.max(1.2, Math.min(3 + t * .35, 19, 1.5 + Math.sqrt(Math.max(0, kalan)) * 2.6)); }, [KABLO[0][0] - 2.6, KABLO[0][1] - .5]));
  for (const [a, b] of IPLER) { const P: THREE.Vector3[] = [], n = 40; for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, s = a[1] + (b[1] - a[1]) * i / n; P.push(V(x, yukseklik(x, -s), -s)); } for (let i = 1; i <= n; i++) k.boru('kumas', [P[i - 1].x, P[i - 1].y + .95 * Math.min(1, i / 3) * Math.min(1, (n - i + 1) / 4) + .05, P[i - 1].z], [P[i].x, P[i].y + .95 * Math.min(1, (i + 1) / 3) * Math.min(1, (n - i) / 4) + .05, P[i].z], .018, '#c9a24a', 5); k.boru('demir', [a[0], P[0].y - .2, -a[1]], [a[0], P[0].y + 1.1, -a[1]], .07, '#7a2a24', 8); engel.push({ x: a[0], z: -a[1], r: .2 }); const ux = b[0] - a[0], us = b[1] - a[1], l = Math.hypot(ux, us); L.push(inis('ip', 'Halatla iniş', P, (t, by) => Math.min(1.5 + t * .9, 6.5, 1.4 + (by - t) * 1.2), [a[0] + ux / l * -1, a[1] + us / l * -1])); }
  const g = new THREE.Group(); k.kur(g, M, ['celik']); for (const o of [...g.children]) { o.userData.kes = 0; o.name = ''; scene.add(o); } return L;
}
/** Ellerin tuttuğu makara: teker, kanca ve tutamak. */
export function makara() { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#8f8f8c', metalness: .9, roughness: .3 }), k = new THREE.MeshStandardMaterial({ color: '#c4161c', roughness: .5 }), ek = (o: THREE.BufferGeometry, n: THREE.Material, x: number, y: number, z: number) => { const q = new THREE.Mesh(o, n); q.position.set(x, y, z); q.castShadow = true; g.add(q); }; for (const z of [-.09, .09]) ek(new THREE.CylinderGeometry(.05, .05, .05, 16).rotateZ(Math.PI / 2), m, 0, .045, z); for (const x of [-.04, .04]) ek(new THREE.BoxGeometry(.012, .16, .3), k, x, 0, 0); ek(new THREE.CylinderGeometry(.012, .012, .2, 8), m, 0, -.14, 0); ek(new THREE.CylinderGeometry(.017, .017, .56, 10).rotateZ(Math.PI / 2), m, 0, -.24, 0); g.visible = false; return g; }
/** Kabloya asılı duruş: eller makarada, bacaklar salınır. */
export function zipPoz(i: Insan, yon: number, t: number, hiz: number, kablo: THREE.Vector3) {
  const s = Math.sin(yon), c = Math.cos(yon), D = (x: number, y: number, z: number) => V(c * x + s * z, y, -s * x + c * z), sal = Math.sin(t * 2.1) * .12, arka = Math.min(.6, hiz * .035); i.cevir('Bip01_Spine', 'Bip01_Neck', D(sal * .3, 1, -.05).normalize(), 1);
  for (const [T, y] of [['L', 1], ['R', -1]] as const) { sapTut(i, T, kablo.clone().add(D(y * .2, -.24, 0)), D(-y, 0, 0), D(0, .5, .87).normalize(), D(y * .8, -.3, .5).normalize()); const u = V(0, 0, 0).setFromMatrixPosition(i.kemik.get(`Bip01_${T}_Thigh`)!.matrixWorld); bacak(i, T, u.add(D(y * .05 + sal, -.72 - (y > 0 ? .03 : 0), y > 0 ? .28 - arka * .4 : -.1 - arka * .5)), D(0, .2, 1), D(0, -.75, .5).normalize()); }
}
/** İpten iniş: gövde geriye yaslanır, ayaklar yamaçta geri geri yürür. */
export function ipPoz(i: Insan, yon: number, t: number) { const s = Math.sin(yon), c = Math.cos(yon), D = (x: number, y: number, z: number) => V(c * x + s * z, y, -s * x + c * z); i.cevir('Bip01_Spine', 'Bip01_Neck', D(0, 1, -.42).normalize(), 1); i.cevir('Bip01_Neck', 'Bip01_Head', D(0, 1, .1).normalize(), .8); const g = V(0, 0, 0).setFromMatrixPosition(i.kemik.get('Bip01_Spine2')!.matrixWorld); uzan(i, 'L', g.clone().add(D(.03, .12 + .08 * Math.sin(t * 5), .46)), D(.9, -.5, 0)); uzan(i, 'R', g.clone().add(D(-.06, -.3 - .05 * Math.sin(t * 5), .22)), D(-.9, -.4, -.3)); }
