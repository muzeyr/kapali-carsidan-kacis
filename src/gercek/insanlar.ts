// Microsoft Rocketbox (MIT) insanları: ortak iskelet, ortak hareketler, zombi davranışı.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SU from 'three/addons/utils/SkeletonUtils.js';
import { zar } from './kit';
import { KUZEY, type Engel } from './sokak';
import { AV, duzYol, it, yukseklik } from './alan';
import { Dusus, type Darbe } from './dusus';

/** Hareketin doğal yürüyüş hızı (m/sn), Blender betiğinin ölçtüğü değerler. */
const HIZ: Record<string, number> = { yuru: 1.4, kos: 3.08, z_sarhos: .82, z_ezik: .71, z_yarali: 1.15, z_kos: 3.45 };
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), a = new THREE.Vector3(), b = new THREE.Vector3();

export class Insan {
  kok: THREE.Object3D; mik: THREE.AnimationMixer; private ey = new Map<string, THREE.AnimationAction>(); private su = ''; kemik = new Map<string, THREE.Object3D>(); /** Hareketsiz kemik dönüşleri. */ bag = new Map<string, THREE.Quaternion>();
  constructor(model: THREE.Object3D, klip: THREE.AnimationClip[], faz: number) { this.kok = SU.clone(model); this.mik = new THREE.AnimationMixer(this.kok); for (const c of klip) { const e = this.mik.clipAction(c); e.time = faz * c.duration; this.ey.set(c.name, e); } this.kok.traverse(o => { if ((o as THREE.Bone).isBone) { this.kemik.set(o.name, o); this.bag.set(o.name, o.quaternion.clone()); } }); }
  oyna(ad: string, hiz: number, gecis = .25) { const e = this.ey.get(ad)!; e.timeScale = HIZ[ad] ? hiz / HIZ[ad] : 1; if (ad === this.su) return; const o = this.ey.get(this.su); e.enabled = true; e.play(); e.setEffectiveWeight(1); if (o) { e.crossFadeFrom(o, gecis, false); } this.su = ad; }
  sure(ad: string) { return this.ey.get(ad)!.getClip().duration; }
  /** Canlandırmayı tek bir ana getirir; sürü dokusu böyle pişer. */
  zaman(ad: string, t: number) { this.mik.stopAllAction(); const e = this.ey.get(ad)!; e.reset().play(); e.timeScale = 1; e.time = t; e.setEffectiveWeight(1); this.mik.update(0); }
  private ilk = new Map<THREE.Object3D, THREE.Quaternion>();
  /** Elle çevrilecek kemiğin animasyondaki hâlini saklar, yoksa dönüşler her karede üst üste biner. */
  sakla(o: THREE.Object3D) { if (!this.ilk.has(o)) this.ilk.set(o, o.quaternion.clone()); }
  /** Saklanan dönüşleri unutur; bundan sonra kemikleri fizik yönetir. */
  birak() { this.ilk.clear(); }
  guncelle(dt: number) { for (const [o, q] of this.ilk) o.quaternion.copy(q); this.ilk.clear(); this.mik.update(dt); }
  /** Kemiği dünya yönüne çevirir: zombi kolları öne uzanır. */
  cevir(ad: string, uc: string, yon: THREE.Vector3, k: number) { const o = this.kemik.get(ad), u = this.kemik.get(uc); if (!o || !u) return; this.sakla(o); o.updateWorldMatrix(true, false); u.updateWorldMatrix(true, false); a.setFromMatrixPosition(o.matrixWorld); b.setFromMatrixPosition(u.matrixWorld).sub(a).normalize(); q1.setFromUnitVectors(b, yon); q1.slerp(q2.identity(), 1 - k); const p = o.parent!.getWorldQuaternion(new THREE.Quaternion()), w = o.getWorldQuaternion(new THREE.Quaternion()); o.quaternion.copy(p.invert().multiply(q1.multiply(w))); }
}

export type Zombi = { i: Insan; x: number; z: number; yon: number; hedef: number; hizi: number; kovala: number; yuru: string; r: () => number; bekle: number; sal: number; taraftar?: boolean; /** Oyuncunun kokusunu aldı, uzaktan da gelir. */ koku?: boolean; uyku: boolean; olu: number; dx: number; dz: number; vurus: number; model?: THREE.Object3D; dus?: Dusus; golge?: boolean; /** Bina arkasındaysa gidilecek ara nokta. */ ara?: [number, number] | null; yolT?: number };
const KOL = (ad: string) => ['Bip01_' + ad + '_UpperArm', 'Bip01_' + ad + '_Forearm', 'Bip01_' + ad + '_Hand'] as const, yon = new THREE.Vector3();

export async function insanlar(scene: THREE.Scene, lm: THREE.LoadingManager, adet: number, taraftar: number) {
  const L = new GLTFLoader(lm), al = (ad: string) => L.loadAsync(`./gercek/insan/${ad}.glb?v=2`), [h, bicakci, itfaiyeci, doktor, ...z] = await Promise.all([al('hareket'), al('kahraman'), al('itfaiyeci'), al('doktor'), ...Array.from({ length: 9 }, (_, i) => al('zombi' + (i + 1))), al('taraftar1'), al('taraftar2')]);
  const klip = h.animations.map(c => { c.tracks = c.tracks.filter(t => t.name.endsWith('.quaternion') || /Pelvis\.position/.test(t.name)); return c; });
  for (const g of [bicakci, itfaiyeci, doktor, ...z]) g.scene.traverse(o => { if (o instanceof THREE.Mesh) { o.castShadow = o.receiveShadow = true; const m = o.material as THREE.MeshStandardMaterial; if (m.transparent || /opacity/.test(m.name)) { m.transparent = false; m.alphaTest = .45; m.side = THREE.DoubleSide; m.depthWrite = true; } m.envMapIntensity = .9; } });
  const roller = { bicakci, itfaiyeci, doktor }, oyuncular = Object.fromEntries(Object.entries(roller).map(([ad, g]) => { const i = new Insan(g.scene, klip, 0); i.oyna('dur', 1); i.kok.visible = false; scene.add(i.kok); return [ad, i]; })) as Record<keyof typeof roller, Insan>; const r = zar(4242);
  const Z: Zombi[] = Array.from({ length: adet }, (_, i) => { const g = z[i % 3 === 2 ? 9 + (i % 2) : i % 9], n = new Insan(g.scene, klip, r()), s = .96 + r() * .09; n.kok.scale.setScalar(s); scene.add(n.kok); const q = { i: n, x: 0, z: 0, yon: 0, hedef: 0, hizi: .6, kovala: 0, yuru: ['z_sarhos', 'z_ezik', 'z_yarali'][i % 3], r: zar(i * 31 + 7), bekle: 0, sal: r() * 9, uyku: false, olu: 0, dx: 0, dz: 0, vurus: 0 }; n.oyna(q.yuru, .6); return q; });
  const T: Zombi[] = Array.from({ length: taraftar }, (_, i) => { const g = z[9 + i % 2], n = new Insan(g.scene, klip, r()), s = .98 + r() * .07; n.kok.scale.setScalar(s); n.kok.visible = false; scene.add(n.kok); const q: Zombi = { i: n, x: 0, z: 0, yon: 0, hedef: 0, hizi: 1.2, kovala: 0, yuru: i % 3 ? 'z_yarali' : 'z_kos', r: zar(i * 17 + 501), bekle: 0, sal: r() * 9, taraftar: true, uyku: true, olu: 0, dx: 0, dz: 0, vurus: 0 }; n.oyna(q.yuru, 1.2); return q; });
  const suruIcin = [z[0], z[3], z[4], z[9]].map((g, i) => new Insan(g.scene, klip, i * .2));
  return { suruIcin, oyuncular, Z, T, diz: () => { Z.forEach((q, i) => diril(q, KUZEY + 1.6 + q.r() * 12, -(38 + (i + q.r() * .7) * (232 / adet)))); T.forEach(q => { q.uyku = true; q.olu = 0; q.i.kok.visible = false; }); } };
}
/** Zombiyi ayağa kaldırıp verilen yere koyar. */
export function diril(q: Zombi, x: number, z: number) { q.x = x; q.z = z; q.yon = q.hedef = q.r() * 6.28; q.kovala = 0; q.bekle = q.r() * 4; q.olu = 0; q.uyku = false; q.koku = false; q.vurus = 0; q.dus = undefined; q.i.kok.visible = true; q.i.kok.quaternion.identity(); q.i.kok.position.set(x, yukseklik(x, z), z); }
/** Tek vuruş: dx, dz yönünde, silahına göre devrilir. */
export function oldur(q: Zombi, dx: number, dz: number, darbe: Darbe) { q.olu = .001; q.dx = dx; q.dz = dz; q.kovala = 0; q.dus = new Dusus(q.i, darbe, new THREE.Vector3(dx, 0, dz), q.hizi, q.r); }
const YUK = new THREE.Vector3(0, 1, 0);
function dusme(q: Zombi, dt: number) { q.olu += dt; q.dus?.adim(dt); if (q.dus && q.olu < 3) { q.x = q.dus.merkez.x; q.z = q.dus.merkez.z; } if (q.olu > 17) q.i.kok.position.y -= dt * .12; if (q.olu > 21) { q.uyku = true; q.i.kok.visible = false; } }

/** Bir zombiyi dt kadar ilerletir. Oyuncuya değerse true döner. */
export function zombiAdim(q: Zombi, hepsi: Zombi[], engel: Engel[], px: number, pz: number, ses: number, dt: number) {
  if (q.uyku) return false; if (q.olu) { dusme(q, dt); return false; } q.vurus = Math.max(0, q.vurus - dt);
  const dx = px - q.x, dz = pz - q.z, d = Math.hypot(dx, dz), gor = d < 7 + ses * 9 || ((!!q.taraftar || !!q.koku) && d < 90); q.kovala = gor ? 5 : Math.max(0, q.kovala - dt); q.sal += dt; const kos = q.kovala > 0;
  if (kos) { if ((q.yolT = (q.yolT ?? 0) - dt) < 0) { q.yolT = .35; q.ara = d > 1.5 && !duzYol(q.x, q.z, px, pz) ? AV.ileri(q.x, q.z, 9) : null; } q.hedef = q.ara ? Math.atan2(q.ara[0] - q.x, q.ara[1] - q.z) : Math.atan2(dx, dz); } else if ((q.bekle -= dt) < 0) { q.bekle = 3 + q.r() * 5; q.hedef = q.r() * 6.28; }
  let f = q.hedef - q.yon; f = Math.atan2(Math.sin(f), Math.cos(f)); q.yon += Math.max(-dt * 2.2, Math.min(dt * 2.2, f)); const hiz = q.vurus > .7 ? .1 : kos ? (q.yuru === 'z_kos' ? 2.3 : q.yuru === 'z_yarali' ? 2 : 1.45) : .55; q.hizi += (hiz - q.hizi) * Math.min(1, dt * 2);
  let x = q.x + Math.sin(q.yon) * q.hizi * dt, z = q.z + Math.cos(q.yon) * q.hizi * dt; for (const o of hepsi) if (o !== q && !o.olu && !o.uyku) { const ex = x - o.x, ez = z - o.z, e = Math.hypot(ex, ez); if (e < .75 && e > .001) { x += ex / e * (.75 - e) * .5; z += ez / e * (.75 - e) * .5; } } { const ex = x - px, ez = z - pz, e = Math.hypot(ex, ez); if (e < .58 && e > .001) { x = px + ex / e * .58; z = pz + ez / e * .58; } } [x, z] = itme(x, z, .3, engel); q.x = x; q.z = z;
  q.i.kok.position.set(x, yukseklik(x, z), z); q.i.kok.quaternion.setFromAxisAngle(YUK, q.yon); q.i.oyna(q.yuru, q.hizi); return d < .7 && !q.vurus;
}
/** Kol, çene ve baş: canlandırmanın üstüne eklenen zombi duruşu. */
export function zombiPoz(q: Zombi) {
  if (q.olu) return;
  const k = q.kovala > 0 ? .88 : .3; for (const [ad, s] of [['L', 1], ['R', -1]] as const) { const [u, f, h] = KOL(ad), e = Math.sin(q.sal * 1.7 + s) * .12, y = q.yon + s * .2 + e * .5; yon.set(Math.sin(y), -.12 + e + (s > 0 ? .1 : -.1), Math.cos(y)).normalize(); q.i.cevir(u, f, yon, k); yon.y += .16; yon.normalize(); q.i.cevir(f, h, yon, k * .85); }
}
export function itme(x: number, z: number, r: number, engel: Engel[], y = 0): [number, number] { for (const e of engel) { if (e.y && y > e.y - .12) continue; const dx = x - e.x, dz = z - e.z, d = Math.hypot(dx, dz), m = e.r + r; if (d < m && d > .001) { x = e.x + dx / d * m; z = e.z + dz / d * m; } } return it(x, z, r + .28); }
