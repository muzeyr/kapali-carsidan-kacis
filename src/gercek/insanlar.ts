// Microsoft Rocketbox (MIT) insanları: ortak iskelet, ortak hareketler, zombi davranışı.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SU from 'three/addons/utils/SkeletonUtils.js';
import { zar } from './kit';
import { GUNEY, KUZEY, type Engel } from './sokak';

/** Hareketin doğal yürüyüş hızı (m/sn), Blender betiğinin ölçtüğü değerler. */
const HIZ: Record<string, number> = { yuru: 1.4, kos: 3.08, z_sarhos: .82, z_ezik: .71, z_yarali: 1.15, z_kos: 3.45 };
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), a = new THREE.Vector3(), b = new THREE.Vector3();

export class Insan {
  kok: THREE.Object3D; mik: THREE.AnimationMixer; private ey = new Map<string, THREE.AnimationAction>(); private su = ''; kemik = new Map<string, THREE.Object3D>();
  constructor(model: THREE.Object3D, klip: THREE.AnimationClip[], faz: number) { this.kok = SU.clone(model); this.mik = new THREE.AnimationMixer(this.kok); for (const c of klip) { const e = this.mik.clipAction(c); e.time = faz * c.duration; this.ey.set(c.name, e); } this.kok.traverse(o => { if ((o as THREE.Bone).isBone) this.kemik.set(o.name, o); }); }
  oyna(ad: string, hiz: number, gecis = .25) { const e = this.ey.get(ad)!; e.timeScale = HIZ[ad] ? hiz / HIZ[ad] : 1; if (ad === this.su) return; const o = this.ey.get(this.su); e.enabled = true; e.play(); e.setEffectiveWeight(1); if (o) { e.crossFadeFrom(o, gecis, false); } this.su = ad; }
  /** Kemiği dünya yönüne çevirir: zombi kolları öne uzanır. */
  cevir(ad: string, uc: string, yon: THREE.Vector3, k: number) { const o = this.kemik.get(ad), u = this.kemik.get(uc); if (!o || !u) return; o.updateWorldMatrix(true, false); u.updateWorldMatrix(true, false); a.setFromMatrixPosition(o.matrixWorld); b.setFromMatrixPosition(u.matrixWorld).sub(a).normalize(); q1.setFromUnitVectors(b, yon); q1.slerp(q2.identity(), 1 - k); const p = o.parent!.getWorldQuaternion(new THREE.Quaternion()), w = o.getWorldQuaternion(new THREE.Quaternion()); o.quaternion.copy(p.invert().multiply(q1.multiply(w))); }
}

export type Zombi = { i: Insan; x: number; z: number; yon: number; hedef: number; hizi: number; kovala: number; yuru: string; r: () => number; bekle: number; sal: number };
const KOL = (ad: string) => ['Bip01_' + ad + '_UpperArm', 'Bip01_' + ad + '_Forearm', 'Bip01_' + ad + '_Hand'] as const, yon = new THREE.Vector3();

export async function insanlar(scene: THREE.Scene, lm: THREE.LoadingManager, adet: number) {
  const L = new GLTFLoader(lm), al = (ad: string) => L.loadAsync(`./gercek/insan/${ad}.glb`), [h, k, ...z] = await Promise.all([al('hareket'), al('kahraman'), ...Array.from({ length: 9 }, (_, i) => al('zombi' + (i + 1)))]);
  const klip = h.animations.map(c => { c.tracks = c.tracks.filter(t => t.name.endsWith('.quaternion') || /Pelvis\.position/.test(t.name)); return c; });
  for (const g of [k, ...z]) g.scene.traverse(o => { if (o instanceof THREE.Mesh) { o.castShadow = o.receiveShadow = true; const m = o.material as THREE.MeshStandardMaterial; if (m.transparent || /opacity/.test(m.name)) { m.transparent = false; m.alphaTest = .45; m.side = THREE.DoubleSide; m.depthWrite = true; } m.envMapIntensity = .9; } });
  const oyuncu = new Insan(k.scene, klip, 0); oyuncu.oyna('dur', 1); scene.add(oyuncu.kok); const r = zar(4242);
  const Z: Zombi[] = Array.from({ length: adet }, (_, i) => { const g = z[i % 9], n = new Insan(g.scene, klip, r()), s = .96 + r() * .09; n.kok.scale.setScalar(s); scene.add(n.kok); const q = { i: n, x: 0, z: 0, yon: 0, hedef: 0, hizi: .6, kovala: 0, yuru: ['z_sarhos', 'z_ezik', 'z_yarali'][i % 3], r: zar(i * 31 + 7), bekle: 0, sal: r() * 9 }; n.oyna(q.yuru, .6); return q; });
  return { oyuncu, Z, diz: () => Z.forEach((q, i) => { q.x = KUZEY + 1.6 + q.r() * 12; q.z = -(34 + (i + q.r() * .7) * (238 / adet)); q.yon = q.hedef = q.r() * 6.28; q.kovala = 0; q.bekle = q.r() * 4; }) };
}

/** Bir zombiyi dt kadar ilerletir. Oyuncuya değerse true döner. */
export function zombiAdim(q: Zombi, hepsi: Zombi[], engel: Engel[], px: number, pz: number, ses: number, dt: number) {
  const dx = px - q.x, dz = pz - q.z, d = Math.hypot(dx, dz), gor = d < 7 + ses * 9; q.kovala = gor ? 5 : Math.max(0, q.kovala - dt); q.sal += dt; const kos = q.kovala > 0;
  if (kos) q.hedef = Math.atan2(dx, dz); else if ((q.bekle -= dt) < 0) { q.bekle = 3 + q.r() * 5; q.hedef = q.r() * 6.28; }
  let f = q.hedef - q.yon; f = Math.atan2(Math.sin(f), Math.cos(f)); q.yon += Math.max(-dt * 2.2, Math.min(dt * 2.2, f)); const hiz = kos ? (q.yuru === 'z_yarali' ? 2 : 1.45) : .55; q.hizi += (hiz - q.hizi) * Math.min(1, dt * 2);
  let x = q.x + Math.sin(q.yon) * q.hizi * dt, z = q.z + Math.cos(q.yon) * q.hizi * dt; for (const o of hepsi) if (o !== q) { const ex = x - o.x, ez = z - o.z, e = Math.hypot(ex, ez); if (e < .75 && e > .001) { x += ex / e * (.75 - e) * .5; z += ez / e * (.75 - e) * .5; } } [x, z] = itme(x, z, .3, engel); q.x = x; q.z = z;
  q.i.kok.position.set(x, 0, z); q.i.kok.rotation.y = q.yon; q.i.oyna(q.yuru, q.hizi); return d < .62;
}
/** Kol, çene ve baş: canlandırmanın üstüne eklenen zombi duruşu. */
export function zombiPoz(q: Zombi) {
  const k = q.kovala > 0 ? .88 : .3; for (const [ad, s] of [['L', 1], ['R', -1]] as const) { const [u, f, h] = KOL(ad), e = Math.sin(q.sal * 1.7 + s) * .12, y = q.yon + s * .2 + e * .5; yon.set(Math.sin(y), -.12 + e + (s > 0 ? .1 : -.1), Math.cos(y)).normalize(); q.i.cevir(u, f, yon, k); yon.y += .16; yon.normalize(); q.i.cevir(f, h, yon, k * .85); }
}
export function itme(x: number, z: number, r: number, engel: Engel[]): [number, number] { for (const e of engel) { const dx = x - e.x, dz = z - e.z, d = Math.hypot(dx, dz), m = e.r + r; if (d < m && d > .001) { x = e.x + dx / d * m; z = e.z + dz / d * m; } } return [Math.max(KUZEY + .7, Math.min(GUNEY - .7, x)), z]; }
