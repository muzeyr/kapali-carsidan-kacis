// Silahlar: elde tutuş, vuruş hareketi, yerden toplama, kan ve mermi izi. Her silah tek vuruşta düşürür.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { Insan } from './insanlar';

export type Silah = 'bicak' | 'sopa' | 'balta' | 'tabanca';
type Bilgi = { ad: string; dosya: string; boy: number; menzil: number; yay: number; sure: number; en: number; mermi?: number };
/** menzil metre, yay radyan (yarım açı), sure vuruş saniyesi, en: bir savuruşta en çok kaç zombi. */
export const SILAHLAR: Record<Silah, Bilgi> = {
  bicak: { ad: 'Bursa bıçağı', dosya: 'machete', boy: .62, menzil: 1.8, yay: 1.05, sure: .36, en: 1 },
  sopa: { ad: 'Beyzbol sopası', dosya: 'baseball_bat', boy: .86, menzil: 2.1, yay: 1.35, sure: .5, en: 3 },
  balta: { ad: 'Balta', dosya: 'hatchet', boy: .62, menzil: 1.9, yay: 1.15, sure: .52, en: 2 },
  tabanca: { ad: 'Tabanca', dosya: 'service_pistol', boy: .24, menzil: 28, yay: .3, sure: .3, en: 1, mermi: 10 },
};
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).normalize();
/** Duruşlar: x sağ, y yukarı, z ileri. Üst kol, ön kol, silahın ucu. */
type Duruş = [THREE.Vector3, THREE.Vector3, THREE.Vector3];
const DUR: Duruş = [V(.42, -1, -.12), V(.5, -.12, .8), V(.42, .9, .3)], KALDIR: Duruş = [V(.75, .5, -.1), V(.25, .9, -.35), V(.2, .35, -1)], VUR: Duruş = [V(.1, -.1, 1), V(-.45, -.25, .9), V(-.75, -.22, .7)], SAVUR: Duruş = [V(-.2, -.6, .8), V(-.9, -.35, .35), V(-.9, -.4, -.2)];
const NISAN: Duruş = [V(.12, -.55, .8), V(-.12, -.05, 1), V(-.03, -.12, 1)], ATES: Duruş = [V(.08, -.12, 1), V(-.1, .1, 1), V(-.02, .22, 1)], ATEŞ0: Duruş = [V(.08, -.16, 1), V(-.1, .03, 1), V(-.02, .02, 1)];
const kar = (a: Duruş, b: Duruş, t: number): Duruş => { const k = t * t * (3 - 2 * t); return [0, 1, 2].map(i => a[i].clone().lerp(b[i], k).normalize()) as Duruş; };
const poz = (s: Silah, t: number): Duruş => s === 'tabanca' ? (t < .18 ? kar(ATEŞ0, ATES, t / .18) : t < 1 ? kar(ATES, NISAN, (t - .18) / .82) : NISAN) : t < .26 ? kar(DUR, KALDIR, t / .26) : t < .5 ? kar(KALDIR, VUR, (t - .26) / .24) : t < .68 ? kar(VUR, SAVUR, (t - .5) / .18) : t < 1 ? kar(SAVUR, DUR, (t - .68) / .32) : DUR;

/** Sapı orijinde, ucu +y yönünde duran silah modelleri. */
export async function silahYukle(lm: THREE.LoadingManager) {
  const L = new GLTFLoader(lm), out = {} as Record<Silah, THREE.Group>;
  await Promise.all((Object.keys(SILAHLAR) as Silah[]).map(async ad => {
    const b = SILAHLAR[ad], g = (await L.loadAsync(`./gercek/esya/${b.dosya}.glb`)).scene, ic = new THREE.Group(), k = new THREE.Box3(); g.updateMatrixWorld(true); k.setFromObject(g); const s = k.getSize(new THREE.Vector3()), c = k.getCenter(new THREE.Vector3());
    if (ad === 'tabanca') { const o = b.boy / s.x; ic.rotation.z = Math.PI / 2; ic.scale.setScalar(o); g.position.set(-(k.min.x + s.x * .22), -(k.min.y + s.y * .42), -c.z); } else { const o = b.boy / s.y; ic.scale.setScalar(o); g.position.set(-c.x, -(k.min.y + s.y * .13), -c.z); }
    ic.add(g); g.traverse(q => { if (q instanceof THREE.Mesh) q.castShadow = true; }); const d = new THREE.Group(); d.add(ic); out[ad] = d;
  }));
  return out;
}

const el = new THREE.Vector3(), on = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), B = new THREE.Matrix4();
/** Kolu duruşa getirir, silahı ele yerleştirir. t: vuruşun 0-1 ilerlemesi, 1 ve üstü bekleme. */
export function silahPoz(i: Insan, s: Silah, model: THREE.Object3D, yaw: number, t: number, sol = false) {
  const f = Math.sin(yaw), c = Math.cos(yaw), y = sol ? -1 : 1, don = (v: THREE.Vector3) => new THREE.Vector3(-c * v.x * y + f * v.z, v.y, f * v.x * y + c * v.z), [u, o, w] = poz(s, t).map(don), T = sol ? 'L' : 'R';
  i.cevir(`Bip01_${T}_UpperArm`, `Bip01_${T}_Forearm`, u, 1); i.cevir(`Bip01_${T}_Forearm`, `Bip01_${T}_Hand`, o, 1);
  const h = i.kemik.get(`Bip01_${T}_Hand`)!; h.updateWorldMatrix(true, false); el.setFromMatrixPosition(h.matrixWorld).addScaledVector(o, .085); Y.copy(w); on.set(0, 1, 0); if (Math.abs(Y.y) > .9) on.set(f, 0, c); X.crossVectors(Y, on).normalize(); Z.crossVectors(X, Y); if (s === 'tabanca') B.makeBasis(Z.clone().negate(), Y, X); else B.makeBasis(X, Y, Z); model.quaternion.setFromRotationMatrix(B); model.position.copy(el);
}

const sira3 = (x: number, y: number, z: number) => V(x, y, z), BACAK = { on: [sira3(.08, -.5, .85), sira3(.02, -1, -.3)], arka: [sira3(.1, -1, -.2), sira3(.04, -.5, -1)] };
/** Havada bacakları toplar, sol kolu dengeler. k: 0 yerde, 1 havada. */
export function ziplaPoz(i: Insan, yaw: number, k: number) {
  const f = Math.sin(yaw), c = Math.cos(yaw), don = (v: THREE.Vector3, y: number) => new THREE.Vector3(-c * v.x * y + f * v.z, v.y, f * v.x * y + c * v.z);
  for (const [T, y, b] of [['L', -1, BACAK.on], ['R', 1, BACAK.arka]] as const) { i.cevir(`Bip01_${T}_Thigh`, `Bip01_${T}_Calf`, don(b[0], y), k); i.cevir(`Bip01_${T}_Calf`, `Bip01_${T}_Foot`, don(b[1], y), k); }
  i.cevir('Bip01_L_UpperArm', 'Bip01_L_Forearm', don(V(.85, -.25, .25), -1), k * .9); i.cevir('Bip01_L_Forearm', 'Bip01_L_Hand', don(V(.5, .1, .8), -1), k * .9);
}

/** Kan damlaları ve namlu alevi. */
export class Efekt {
  private n = 220; private p: { v: THREE.Vector3; o: number }[]; private g = new THREE.BufferGeometry(); private sira = 0; private alev = new THREE.PointLight('#ffc46a', 0, 9, 1.8); private gol: { m: THREE.Mesh; t: number }[] = []; private gs = 0;
  constructor(scene: THREE.Scene, leke: THREE.Material) {
    this.p = Array.from({ length: this.n }, () => ({ v: new THREE.Vector3(), o: 0 })); this.g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.n * 3).fill(-50), 3)); const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.beginPath(); x.arc(16, 16, 14, 0, 7); x.fill();
    const o = new THREE.Points(this.g, new THREE.PointsMaterial({ color: '#4a0806', size: .055, map: new THREE.CanvasTexture(c), alphaTest: .5 })); o.frustumCulled = false; scene.add(o, this.alev);
    const q = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * .5, u.getY(i) * .5); q.setAttribute('color', new THREE.BufferAttribute(new Float32Array(12).fill(1), 3)); for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(q, leke); m.visible = false; m.receiveShadow = true; scene.add(m); this.gol.push({ m, t: 0 }); }
  }
  kan(x: number, y: number, z: number, dx: number, dz: number, r: () => number) { const a = this.g.attributes.position; for (let k = 0; k < 34; k++) { const i = this.sira = (this.sira + 1) % this.n, h = 1.2 + r() * 3.4; a.setXYZ(i, x, y + (r() - .5) * .3, z); this.p[i].v.set(dx * h + (r() - .5) * 2, r() * 2.6, dz * h + (r() - .5) * 2); this.p[i].o = .9; } }
  golet(x: number, z: number, r: () => number) { const q = this.gol[this.gs = (this.gs + 1) % this.gol.length]; q.m.visible = true; q.m.position.set(x, .016 + this.gs * .0004, z); q.m.rotation.y = r() * 6; q.t = 0; }
  ates(p: THREE.Vector3) { this.alev.position.copy(p); this.alev.intensity = 40; }
  adim(dt: number) { const a = this.g.attributes.position; for (let i = 0; i < this.n; i++) { const q = this.p[i]; if (q.o <= 0) continue; q.o -= dt; q.v.y -= 9.8 * dt; const y = a.getY(i) + q.v.y * dt; if (y < .02 || q.o <= 0) { a.setY(i, -50); q.o = 0; } else a.setXYZ(i, a.getX(i) + q.v.x * dt, y, a.getZ(i) + q.v.z * dt); } a.needsUpdate = true; this.alev.intensity *= Math.exp(-dt * 26); for (const q of this.gol) if (q.m.visible) { q.t = Math.min(1, q.t + dt * .5); q.m.scale.setScalar(.5 + 1.3 * Math.sqrt(q.t)); } }
  kanda(x: number, z: number) { return this.gol.some(q => q.m.visible && Math.hypot(q.m.position.x - x, q.m.position.z - z) < .55 * q.m.scale.x); }
  sil() { this.gol.forEach(q => { q.m.visible = false; }); }
}

/** Yerde dönen, üstünden geçince alınan nesne. */
export class Yerde {
  kok = new THREE.Group(); alindi = false; private t = 0;
  constructor(public tur: Silah | 'figur' | 'seker' | 'parca', public x: number, public z: number, model: THREE.Object3D, scene: THREE.Scene) {
    const m = model.clone(); if (tur in SILAHLAR) { m.rotation.z = tur === 'tabanca' ? -Math.PI / 2 : -.9; m.scale.setScalar(tur === 'tabanca' ? 1.9 : 1.25); } m.position.y = .95; this.kok.add(m); m.name = 'don';
    const h = new THREE.Mesh(new THREE.RingGeometry(.42, .5, 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: tur === 'parca' ? '#ffffff' : tur === 'seker' ? '#ffc24a' : '#dc1818', transparent: true, opacity: .95, side: THREE.DoubleSide })); h.position.y = .03; h.name = 'halka'; this.kok.add(h); this.kok.position.set(x, 0, z); scene.add(this.kok);
  }
  adim(dt: number, px: number, pz: number) { if (this.alindi) return false; this.t += dt; const m = this.kok.getObjectByName('don')!; m.position.y = .95 + Math.sin(this.t * 2.2) * .07; this.kok.children[0].rotation.y = this.t * 1.5; this.kok.getObjectByName('halka')!.scale.setScalar(1 + .12 * Math.sin(this.t * 4)); if (Math.hypot(px - this.x, pz - this.z) < 1.05) { this.alindi = true; this.kok.visible = false; return true; } return false; }
  sil(scene: THREE.Scene) { scene.remove(this.kok); }
}
