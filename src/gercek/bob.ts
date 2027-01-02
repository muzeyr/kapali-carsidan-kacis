// Sokak eşyası: modelleri Bob 2.0 (github.com/Bndrwe/bob, MIT) üretir, models/bob/paketle.py tek dosyada toplar. Moloz, devrik masa ve branda Bob'un fiziğiyle yerine oturdu; duvarın yıkılışı kare kare kayıtlıdır.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { zar } from './kit';
import { sarmasik } from './bitki';
import { binada, duvar, HT, H2, KULE, MERKEZ, nokta, rotaNokta, ROTABOY, yukseklik, yurunur, type P2 } from './alan';
import { kabloBoyu, type Inis } from './halat';
import type { Engel } from './sokak';
import type { Liste } from './yapi';

/** Köşedeki mr: metal, pürüz, tür (0 boyalı sac, 1 taş, 2 ahşap, 3 kumaş). Pas, yosun, damar ve kir gölgelendiricide eklenir; üstünü sarmaşık sarar. */
export function bobMalzeme() {
  const m = sarmasik(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide }), .2, s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 mr; varying vec3 vMr, vYer, vYn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMr = mr.xyz; vYer = position; vYn = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMr, vYer, vYn; float bPas = 0., bK = 0.; vec3 bG(vec3 p, vec3 n, float k) { vec3 w = abs(n); w /= w.x + w.y + w.z; return texture2D(uGr, p.zy * k).rgg * w.x + texture2D(uGr, p.xz * k).rgg * w.y + texture2D(uGr, p.xy * k).rgg * w.z; }')
      .replace('#include <color_fragment>', `{ vec3 yp = vYer + floor(vSw * .25) * .37; float tur = floor(vMr.z * 4. + .5); vec3 a = bG(yp, vYn, .22), b = bG(yp, vYn, .9); float kir = .5 * a.x + .5 * b.y; vec3 c = pow(vColor.rgb, vec3(2.2)); bK = b.y;
          if (tur < .5) { bPas = smoothstep(.5, .62, kir + .14 * smoothstep(.5, .0, vYer.y) + .07 * vYn.y); c = mix(c * (.72 + .5 * a.y), mix(vec3(.16, .06, .025), vec3(.36, .15, .06), b.y), bPas); }
          else if (tur < 1.5) { c *= .68 + .62 * b.y; c = mix(c, vec3(.13, .16, .07), smoothstep(.52, .7, a.x + .16 * vYn.y) * .75); c *= mix(.6, 1., smoothstep(0., .35, vYer.y)); }
          else if (tur < 2.5) { float d = texture2D(uGr, vec2(yp.x + yp.z, yp.y) * vec2(.35, .35) + vec2(0., (yp.x - yp.z) * 1.7)).g; c = mix(c, vec3(dot(c, vec3(.33))) * 1.15, .45) * (.62 + .75 * d); }
          else c = mix(c, vec3(dot(c, vec3(.33))), .22) * (.66 + .6 * kir);
          diffuseColor.rgb = mix(c, diffuseColor.rgb, sM); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(clamp(vMr.y + (bK - .5) * .3, .15, 1.), .95, bPas);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vMr.x * (1. - bPas);')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n{ vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition); float h = (bK + bPas * .25) * .014, hx = dFdx(h), hy = dFdy(h); vec3 r1 = cross(dy, normal), r2 = cross(normal, dx); float d = dot(dx, r1); normal = normalize(abs(d) * normal - sign(d) * (hx * r1 + hy * r2)); }'); });
  m.customProgramCacheKey = () => 'bobesya'; return m;
}
export type BobParca = Map<string, THREE.BufferGeometry>;
let PAKET: Promise<BobParca> | null = null;
export const bobYukle = (lm: THREE.LoadingManager) => PAKET ??= new GLTFLoader(lm).loadAsync('./gercek/esya/sokak.glb').then(g => { const P: BobParca = new Map(); g.scene.traverse(o => { if (o instanceof THREE.Mesh) { const q = o.geometry as THREE.BufferGeometry; q.setAttribute('mr', q.attributes._mr); q.deleteAttribute('_mr'); q.computeBoundingBox(); P.set(o.name, q); } }); return P; });

/** ad: yarıçap, engel yüksekliği (üstünden atlanır), birden çok daire için boy. */
const TUR: Record<string, { r: number; y?: number; boy?: number }> = { bank: { r: .36, y: .55, boy: 1.2 }, bariyer: { r: .34, y: .85, boy: 1.3 }, bufe: { r: 1.35 }, cesme: { r: .7, boy: 1.2 }, cop: { r: .75, boy: .8 }, fener: { r: .25 }, isik: { r: .15 }, kum: { r: .42, y: .62, boy: 1.9 }, masa: { r: .6, y: .7, boy: 1 }, moloz: { r: .7, y: .3 }, ortu: { r: .62, boy: 1.2 }, simit: { r: .55, boy: .8 }, varil: { r: .55, boy: .6 } };
export const BOB_ADLAR = Object.keys(TUR);

/** Eşyayı bulvarlara, sokaklara ve meydanlara dağıtır. Rota, ray, zipline ve görev yerleri boş kalır. */
export function bobDagit(engel: Engel[], inis: Inis[], ekle: (x: number, z: number, f: (es: Liste) => void) => void, az: boolean) {
  const r = zar(2066), IZ = new Map<string, Engel[]>(), kare = (x: number, z: number) => `${Math.floor(x / 8)}|${Math.floor(z / 8)}`, yaz = (e: Engel) => { const a = kare(e.x, e.z), l = IZ.get(a); if (l) l.push(e); else IZ.set(a, [e]); }; engel.forEach(yaz);
  const dolu = (x: number, z: number, R: number) => { const I = Math.floor(x / 8), J = Math.floor(z / 8); for (let i = I - 1; i < I + 2; i++) for (let j = J - 1; j < J + 2; j++) for (const e of IZ.get(`${i}|${j}`) ?? []) if (Math.hypot(e.x - x, e.z - z) < e.r + R) return true; return false; };
  // geçiş hattı: görev rotaları ve ray
  const hat = new Map<string, P2[]>(), hatEk = (p: P2) => { const a = `${Math.floor(p[0] / 8)}|${Math.floor(p[1] / 8)}`, l = hat.get(a); if (l) l.push(p); else hat.set(a, [p]); }; for (let t = 0; t < ROTABOY; t++) hatEk(rotaNokta(t)); for (let t = 0; t < H2.boy; t++) hatEk(H2.nokta(t)); for (let t = HT.rotada(-325, -760); t < HT.boy; t++) hatEk(HT.nokta(t));
  const hatta = (x: number, s: number, R: number) => { const I = Math.floor(x / 8), J = Math.floor(s / 8); for (let i = I - 1; i < I + 2; i++) for (let j = J - 1; j < J + 2; j++) for (const p of hat.get(`${i}|${j}`) ?? []) if (Math.hypot(p[0] - x, p[1] - s) < R) return true; return false; };
  const BOS: [number, number, number][] = [[312, 388, 7], [244, 12, 7], [KULE[0] + 8, KULE[1] + 9, 9], [-980, -872, 7], [-1072, -300, 8], [-872, -312, 7], [-429, -82, 6], [-283, -6, 9], [-1052, -640, 8], [-402, -1114, 6], ...inis.map(i => [i.x, -i.z, 5] as [number, number, number]), ...inis.map(i => { const q = i.nokta(i.boy, new THREE.Vector3()); return [q.x, -q.z, 6] as [number, number, number]; })];
  const say: Record<string, number> = {}, yer: [string, number, number, number][] = []; let n = 0;
  /** a: ön yüzün baktığı yön (radyan, three dönüşü). gec: yanında kalması gereken boşluk. */
  const koy = (ad: string, x: number, s: number, a: number, duvarPay = .12, b = 1) => {
    const t = TUR[ad], z = -s, L = (t.boy ?? 0) * b, R = t.r * b, tam = R + L / 2, c = Math.cos(a), q = Math.sin(a); if (!yurunur(x, z) || hatta(x, s, tam + (ad === 'moloz' ? .9 : 1.5)) || BOS.some(o => Math.hypot(o[0] - x, o[1] - s) < o[2] + tam) || (ad === 'isik' || ad === 'bufe' || ad === 'fener') && kabloBoyu(x, s) < 20) return false;
    const D: Engel[] = []; for (let i = 0, k = L ? Math.max(2, Math.ceil(L / .7) + 1) : 1; i < k; i++) { const u = k > 1 ? (i / (k - 1) - .5) * L : 0; D.push({ x: x + c * u, z: z - q * u, r: R, y: t.y && t.y * b + Math.max(0, yukseklik(x, z)) * 0 }); } if (D.some(e => duvar(e.x, e.z) < R * .8 + duvarPay || dolu(e.x, e.z, R + .5))) return false;
    if (ad === 'bufe' || ad === 'simit' || ad === 'cesme') { const y0 = yukseklik(x, z); for (const e of D) if (Math.abs(yukseklik(e.x, e.z) - y0) > .15) return false; }
    const E = .6, dy = (u: number, v: number) => (yukseklik(x + u * E, z + v * E) - yukseklik(x - u * E, z - v * E)) / 2 / E, N = new THREE.Vector3(-dy(1, 0), 1, -dy(0, 1)).normalize(), Q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), N).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a)), M = new THREE.Matrix4().compose(new THREE.Vector3(x, yukseklik(x, z) - .015, z), ad === 'fener' || ad === 'isik' ? new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a) : Q, new THREE.Vector3(b, b, b));
    for (const e of D) { engel.push(e); yaz(e); } ekle(x, z, es => { (es['b_' + ad] ??= []).push(M); }); say[ad] = (say[ad] ?? 0) + 1; yer.push([ad, x, s, a]); n++; return true; };
  const sec = (T: [string, number][]) => { let t = r() * T.reduce((a, q) => a + q[1], 0); for (const [a, p] of T) if ((t -= p) < 0) return a; return T[0][0]; };
  // ---- bulvar kaldırımı ve dar sokaklar
  for (const [dz, R, t] of MERKEZ.yol) { const p = nokta(dz), dar = R < 6, adim = (dar ? 15 : 8.5) * (az ? 1.7 : 1); for (const yan of [-1, 1]) { let top = 5 + r() * adim, fen = 0; for (let i = 0; i + 1 < p.length; i++) { const [ax, as] = p[i], [bx, bs] = p[i + 1], l = Math.hypot(bx - ax, bs - as), ux = (bx - ax) / l, us = (bs - as) / l; if (l < .01) continue; const boyu = Math.atan2(us, ux);
    for (; top < l; top += adim * (.6 + r() * .9)) { const cx = ax + ux * top, cs = as + us * top, nx = -us * yan, ns = ux * yan, on = Math.atan2(-nx, ns); // ön yüz yola bakar: three yönü (-nx, +ns)
      // cephe ne kadar uzakta?
      let d = .5; while (d < R + 9 && yurunur(cx + nx * d, -(cs + ns * d))) d += .25; if (dar) { if (d < 2.4) continue; const ad = sec([['moloz', 30], ['cop', 14], ['varil', 12], ['masa', 12], ['bank', 5], ['simit', 3], ['ortu', 7], ['cesme', 2]]), o = TUR[ad]; const k = ad === 'moloz' ? .8 + r() * .5 : ad === 'cesme' ? .5 : o.r + .25; koy(ad, cx + nx * (d - k - .1), cs + ns * (d - k - .1), ad === 'moloz' || ad === 'masa' || ad === 'varil' ? r() * 6.28 : on + (r() - .5) * .16, ad === 'cesme' ? -.35 : 0); continue; }
      if (t === 'asfalt' && (fen += 1) % 3 === 0 && koy('fener', cx + nx * (R - 2.75), cs + ns * (R - 2.75), boyu + Math.PI / 2)) continue;
      const ad = sec([['bank', 22], ['cop', 11], ['moloz', 16], ['varil', 9], ['kum', 9], ['bariyer', 13], ['simit', 6], ['ortu', 8], ['bufe', 4], ['cesme', 3], ['masa', 10], ['isik', 4]]); let e = d - TUR[ad].r - .35; if (ad === 'bariyer' || ad === 'kum') e = R - 3.6 - r() * 2; if (ad === 'isik' || ad === 'bufe') e = R - 2.1; if (ad === 'cesme') e = d - .5; if (ad === 'bank' && r() < .6) e = R - 2.4;
      koy(ad, cx + nx * e, cs + ns * e, ad === 'moloz' || ad === 'masa' || ad === 'varil' ? r() * 6.28 : ad === 'bariyer' ? boyu + (r() - .5) * .7 : on + (r() - .5) * .14, ad === 'cesme' ? -.35 : .05); } top -= l; } } }
  // ---- meydanlar: öbek öbek
  for (const m of MERKEZ.meydan) { const p = nokta(m), x0 = Math.min(...p.map(q => q[0])), x1 = Math.max(...p.map(q => q[0])), s0 = Math.min(...p.map(q => q[1])), s1 = Math.max(...p.map(q => q[1])), al = (x1 - x0) * (s1 - s0), k = Math.min(150, al / (az ? 150 : 70)); for (let i = 0; i < k; i++) { const x = x0 + r() * (x1 - x0), s = s0 + r() * (s1 - s0); if (binada(x, -s)) continue; const ad = sec([['bank', 22], ['masa', 14], ['bariyer', 16], ['kum', 10], ['simit', 7], ['ortu', 10], ['bufe', 5], ['moloz', 8], ['varil', 9], ['cop', 6], ['fener', 10]]), a = Math.round(r() * 8) * Math.PI / 4 + (r() - .5) * .2; if (koy(ad, x, s, a) && (ad === 'bariyer' || ad === 'kum')) for (let q = 1; q < 2 + r() * 3; q++) koy(ad, x + Math.cos(a) * 2.9 * q, s + Math.sin(a) * 2.9 * q, a + (r() - .5) * .25); } }
  return { n, say, yer };
}

/** Yıkılan barikat: 81 taşın 2,5 saniyelik düşüşü Bob'da hesaplandı, burada oynar. */
export class Yikim {
  private F = 0; private K = 0; private d!: Int16Array; private D: { o: THREE.InstancedMesh; t: number; kare: number; x: number; z: number }[] = []; private M = new THREE.Matrix4(); private p = new THREE.Vector3(); private q = new THREE.Quaternion(); private q2 = new THREE.Quaternion(); private b = new THREE.Vector3(1, 1, 1); ses: (x: number, z: number) => void = () => {};
  constructor(private scene: THREE.Scene, private mal: THREE.Material) {}
  async yukle(lm: THREE.LoadingManager) { const L = new THREE.FileLoader(lm).setResponseType('arraybuffer'), [P, a] = await Promise.all([bobYukle(lm), L.loadAsync('./gercek/esya/duvar.bin') as Promise<ArrayBuffer>]); const h = new Uint16Array(a, 0, 2); this.F = h[0]; this.K = h[1]; this.d = new Int16Array(a.slice(4)); this.g = P.get('blok')!; }
  private g!: THREE.BufferGeometry;
  /** Duvarı diker; gecikme saniye sonra yon yönüne (x, z) yıkılır. */
  dik(x: number, z: number, yon: number, gecikme: number) { const o = new THREE.InstancedMesh(this.g, this.mal, this.K); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.position.set(x, yukseklik(x, z) - .02, z); o.rotation.y = yon; o.layers.set(1); this.scene.add(o); const k = { o, t: -gecikme, kare: -1, x, z }; this.D.push(k); this.poz(k, 0); }
  sil() { for (const k of this.D) { this.scene.remove(k.o); k.o.dispose(); } this.D = []; }
  private poz(k: { o: THREE.InstancedMesh; kare: number }, f: number) { if (Math.abs(f - k.kare) < 1e-4) return; k.kare = f; const a = Math.min(this.F - 1, Math.floor(f)), c = Math.min(this.F - 1, a + 1), u = f - a, s = 1 / 32767, D = this.d; for (let i = 0; i < this.K; i++) { const A = (a * this.K + i) * 7, C = (c * this.K + i) * 7, v = (j: number) => (D[A + j] + (D[C + j] - D[A + j]) * u) * .001; this.p.set(v(0), v(1), v(2)); this.q.set(D[A + 3] * s, D[A + 4] * s, D[A + 5] * s, D[A + 6] * s).slerp(this.q2.set(D[C + 3] * s, D[C + 4] * s, D[C + 5] * s, D[C + 6] * s), u); k.o.setMatrixAt(i, this.M.compose(this.p, this.q.normalize(), this.b)); } k.o.instanceMatrix.needsUpdate = true; }
  /** Yıkılmakta olan duvarın yeri; toz için. */
  adim(dt: number): { x: number; z: number } | null { let y = null; for (const k of this.D) { const o = k.t; k.t += dt; if (o < .3 && k.t >= .3) this.ses(k.x, k.z); if (k.t > 0 && o < 2.5) { this.poz(k, Math.min(this.F - 1, k.t * 30)); if (k.t > .3 && k.t < 1.5) y = { x: k.x, z: k.z }; } } return y; }
  get durum() { return this.D.map(k => +k.t.toFixed(1)); }
}
