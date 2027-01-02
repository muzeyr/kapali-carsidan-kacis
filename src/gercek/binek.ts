// Binilen araçlar: motosiklet, bisiklet, elektrikli skuter. Model models/binek.py'den gelir; sürüş ve sürücünün duruşu burada.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { Insan } from './insanlar';
import type { Engel } from './sokak';
import { itme } from './insanlar';
import { bacak } from './ik';
import { sapTut } from './silah';
import { duvar, duzYol, yukseklik } from './alan';

export type Tur = 'motor' | 'bisiklet' | 'skuter';
type V3 = [number, number, number];
/** hiz m/sn, el ve ayak model ölçüsünde; sol taraf +x. */
const BILGI: Record<Tur, { ad: string; hiz: number; ivme: number; fren: number; dingil: number; don: number; kalca: [number, number]; egim: number; el: V3; elY: V3; ayak: V3; R: [number, number]; kam: number }> = {
  motor: { ad: 'Motosiklet', hiz: 17, ivme: 6.5, fren: 13, dingil: 1.42, don: .62, kalca: [.9, -.2], egim: .3, el: [.31, 1.14, .28], elY: [-1, -.18, .3], ayak: [.2, .42, -.1], R: [.31, .31], kam: 4.6 },
  bisiklet: { ad: 'Bisiklet', hiz: 8.5, ivme: 2.8, fren: 7, dingil: 1.11, don: .75, kalca: [1.0, -.3], egim: .2, el: [.275, 1.03, .17], elY: [-.25, 0, 1], ayak: [.125, .17, -.1], R: [.345, .345], kam: 4 },
  skuter: { ad: 'Elektrikli skuter', hiz: 7, ivme: 3.4, fren: 8, dingil: 1, don: .6, kalca: [0, 0], egim: .03, el: [.19, 1.13, .26], elY: [-1, 0, 0], ayak: [.05, .3, 0], R: [.125, .125], kam: 3.8 },
};
export const binekBilgi = (t: Tur) => BILGI[t];
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), YUK = V(0, 1, 0);

export class Binek {
  g = new THREE.Group(); hiz = 0; dire = 0; yat = 0; egik = 0; private p: Record<string, THREE.Object3D> = {}; private donus = 0; private pedal = 0; /** Son adımda çarpmanın sertliği, m/sn. */ carpma = 0; ay = 0;
  constructor(public tur: Tur, model: THREE.Object3D, public x: number, public z: number, public yon: number) { const m = model.clone(true); this.g.add(m); for (const a of ['gidon', 'onteker', 'arkateker', 'krank']) { const o = m.getObjectByName(a); if (o) this.p[a] = o; } const on = this.p.onteker, gi = this.p.gidon; gi.attach(on); this.g.rotation.order = 'YXZ'; this.yerlestir(true); }
  get b() { return BILGI[this.tur]; }
  /** gaz ve don -1…1. Yön klavyeden, hız tutunmadan gelir. */
  sur(dt: number, gaz: number, don: number, engel: Engel[]) {
    const b = this.b, v = this.hiz; if (gaz > 0) this.hiz += b.ivme * gaz * (1 - Math.max(0, v) / b.hiz) * 1.25 * dt; else if (gaz < 0) this.hiz = v > .15 ? Math.max(0, v - b.fren * dt) : Math.max(-2, v - 2.5 * dt); else this.hiz -= Math.sign(v) * Math.min(Math.abs(v), (.55 + .05 * Math.abs(v)) * dt);
    const ek = Math.min(b.don, .07 + 5.2 / (3.5 + v * v * .55)); this.dire += (don * ek - this.dire) * Math.min(1, dt * 5.5); const w = this.hiz * Math.tan(this.dire) / b.dingil; this.yon += w * dt;
    const egY = (yukseklik(this.x + Math.sin(this.yon), this.z + Math.cos(this.yon)) - yukseklik(this.x - Math.sin(this.yon), this.z - Math.cos(this.yon))) / 2; this.hiz -= egY * 5 * dt; this.yat += (Math.max(-.62, Math.min(.62, -Math.atan(this.hiz * w / 9.8))) - this.yat) * Math.min(1, dt * 7); this.egik += (-Math.atan(egY) - this.egik) * Math.min(1, dt * 10);
    const s = Math.sin(this.yon), c = Math.cos(this.yon), ax = this.x + s * this.hiz * dt, az = this.z + c * this.hiz * dt; let x = ax, z = az; for (const k of [.52, -.4]) { const ux = x + s * k, uz = z + c * k, [nx, nz] = itme(ux, uz, .22, engel); const d = Math.hypot(nx - ux, nz - uz), e = d > .35 ? .35 / d : 1; x += (nx - ux) * e; z += (nz - uz) * e; if (d > .004) { const ic = ((nx - ux) * s + (nz - uz) * c) / d * Math.sign(k) * Math.sign(k * this.hiz || 1); if (k * this.hiz > 0) { const g = Math.max(0, -ic * Math.sign(this.hiz)); this.carpma = Math.max(this.carpma, Math.abs(this.hiz) * g); this.hiz *= 1 - Math.min(.9, g * .55); const y = (nx - ux) * c - (nz - uz) * s; this.yon += Math.sign(y) * Math.min(.05, .9 * dt * (1 - g * .5)); } } }
    this.x = x; this.z = z; this.ay = gaz; this.donus += this.hiz * dt; if (gaz > 0) this.pedal += Math.max(1.5, this.hiz) * dt * 1.35;
  }
  /** Görüntüyü konuma taşır; parkta ayaklık üstünde yana yatar. */
  yerlestir(park: boolean) { const g = this.g, b = this.b; if (park) { this.yat += (-.13 - this.yat) * .2; if (this.hiz === 0) this.egik = -Math.atan((yukseklik(this.x + Math.sin(this.yon), this.z + Math.cos(this.yon)) - yukseklik(this.x - Math.sin(this.yon), this.z - Math.cos(this.yon))) / 2); } g.position.set(this.x, yukseklik(this.x, this.z), this.z); g.rotation.set(this.egik, this.yon, this.yat); const { gidon, onteker, arkateker, krank } = this.p; gidon.rotation.y = this.dire + (park ? .35 : 0); onteker.rotation.x = this.donus / b.R[0]; arkateker.rotation.x = this.donus / b.R[1]; if (krank) krank.rotation.x = this.pedal; g.updateMatrixWorld(true); }
  /** Sürücüyü araca oturtur: kalça seleye, eller gidona, ayaklar pedala. */
  otur(i: Insan, t: number) {
    const b = this.b, g = this.g, N = (x: number, y: number, z: number) => g.localToWorld(V(x, y, z)), Y = (x: number, y: number, z: number) => V(x, y, z).transformDirection(g.matrixWorld), kok = i.kok, sk = this.tur === 'skuter'; kok.quaternion.copy(g.quaternion); kok.position.copy(g.position); kok.updateMatrixWorld(true);
    const kl = V().setFromMatrixPosition(i.kemik.get('Bip01_Pelvis')!.matrixWorld), sal = Math.sin(t * 7) * .006 * Math.min(1, this.hiz / 5); if (sk) kok.position.copy(N(0, .205 + sal, -.14)); else kok.position.add(N(0, b.kalca[0] + sal, b.kalca[1]).sub(kl)); kok.updateMatrixWorld(true);
    const ileri = b.egim + (this.ay > 0 ? .06 : 0); i.cevir('Bip01_Spine', 'Bip01_Neck', Y(-this.dire * .15, Math.cos(ileri), Math.sin(ileri)).addScaledVector(Y(1, 0, 0), this.yat * .25).normalize(), 1); i.cevir('Bip01_Neck', 'Bip01_Head', Y(-this.dire * .2, 1, .12).lerp(YUK, .3).normalize(), 1);
    const kr = this.p.krank; for (const [T, y] of [['L', 1], ['R', -1]] as const) { const a = kr ? kr.localToWorld(V(y * .115, y > 0 ? -.165 + .09 : .165 + .09, -.03)) : sk ? N(y > 0 ? .045 : -.05, .295, y > 0 ? .08 : -.2) : N(y * b.ayak[0], b.ayak[1] + .05, b.ayak[2]); bacak(i, T, a, Y(y * (sk ? .1 : .22), .25, 1).normalize(), Y(y * .08, kr ? -.25 : -.42, .9).normalize()); }
    const gi = this.p.gidon; for (const [T, y] of [['L', 1], ['R', -1]] as const) { const [hx, hy, hz] = b.el, H = gi.localToWorld(V(hx * y, hy, hz).sub(gi.position)), D = (v: V3) => V(v[0] * y, v[1], v[2]).transformDirection(gi.matrixWorld), A = D(b.elY), F0 = this.tur === 'bisiklet' ? D([.35, -.9, .1]) : D([0, -.55, .83]), F = F0.addScaledVector(A, -F0.dot(A)).normalize(); sapTut(i, T, H, A, F, Y(y * .75, -.7, -.35).normalize()); }
  }
}
/** Araçların park yerleri [tür, x, s, yön]. Yürünmez yere denk gelen kayar. */
const PARK: [Tur, number, number, number][] = [
  ['bisiklet', -4.6, 17, 3], ['skuter', 4.4, 118, 2.8], ['motor', -3.6, 262, 3.1], ['motor', 300, 372, 1], ['bisiklet', 286, 408, 2], ['skuter', 218, 150, 1], ['motor', 236, -58, 2], ['bisiklet', 226, -170, 2.6], ['motor', 200, -322, 2], ['motor', -232, -500, 1.5], ['skuter', -262, -596, 1.5], ['bisiklet', -318, -742, 1.6],
  ['motor', -392, -1112, 2], ['skuter', -410, -1118, 2], ['bisiklet', -520, -1040, .5], ['skuter', -726, -972, 1], ['motor', -716, -950, 1], ['bisiklet', -872, -860, .5], ['motor', -990, -540, .2], ['skuter', -1046, -600, 2], ['motor', -1070, -226, 1], ['bisiklet', -1066, -240, 1], ['skuter', -1072, -380, 1], ['motor', -884, -300, 2], ['bisiklet', -868, -310, 2], ['motor', -566, -250, 0], ['skuter', -470, -70, 1], ['motor', -372, 50, 2], ['bisiklet', -262, -60, 1], ['skuter', -240, -190, 2],
];
export async function binekler(scene: THREE.Scene, lm: THREE.LoadingManager, yerBul: (x: number, s: number, r?: number) => [number, number]) {
  const L = new GLTFLoader(lm), M = {} as Record<Tur, THREE.Object3D>; await Promise.all((Object.keys(BILGI) as Tur[]).map(async t => { const g = (await L.loadAsync(`./gercek/esya/${t}.glb?v=1`)).scene; g.traverse(o => { if (o instanceof THREE.Mesh) { o.castShadow = o.receiveShadow = true; const m = o.material as THREE.MeshStandardMaterial, ad = m.name.split('.')[0]; if (ad === 'boya') { const q = o.material = new THREE.MeshPhysicalMaterial({ name: ad, color: t === 'bisiklet' ? '#1c5a4a' : '#8e0d0f', roughness: .34, clearcoat: .9, clearcoatRoughness: .16, metalness: .15 }); void q; } else if (ad === 'far') { m.emissive.set('#ffe2a8'); m.emissiveIntensity = .8; } else if (ad === 'stop') { m.emissive.set('#ff1a10'); m.emissiveIntensity = .7; } m.envMapIntensity = 1.1; } }); M[t] = g; }));
  /** Burnu en açık yöne bakar, binince duvara sürülmez. */
  const acik = (x: number, z: number, y: number) => { let en = -1, o = y; for (let i = 0; i < 16; i++) { const a = y + i * .3927; let d = 0; while (d < 26 && duvar(x + Math.sin(a) * (d + 2), z + Math.cos(a) * (d + 2)) > .8 && duzYol(x, z, x + Math.sin(a) * (d + 2), z + Math.cos(a) * (d + 2))) d += 2; if (d > en) { en = d; o = a; } } return o; };
  const B = PARK.map(([t, x, s, y]) => { const [X, Z] = yerBul(x, s, .6), b = new Binek(t, M[t], X, Z, acik(X, Z, y)); scene.add(b.g); return b; }); return { B, diz: () => B.forEach((b, i) => { const [, x, s, y] = PARK[i], [X, Z] = yerBul(x, s, .6); b.x = X; b.z = Z; b.yon = acik(X, Z, y); b.hiz = b.dire = 0; b.yerlestir(true); }) };
}
