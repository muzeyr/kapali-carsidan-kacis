// Vurulan zombinin fizikli devrilmesi: 16 noktalı gövde, çubuk bağlar, yer ve duvar teması. Her silah başka yere başka güçle vurur.
import * as THREE from 'three';
import type { Insan } from './insanlar';
import { duvar, it, yukseklik } from './alan';

export type Darbe = 'bicak' | 'sopa' | 'balta' | 'tabanca' | 'ayak' | 'carp';
const AD = ['Pelvis', 'Spine2', 'Neck', 'Head', 'L_UpperArm', 'L_Forearm', 'L_Hand', 'R_UpperArm', 'R_Forearm', 'R_Hand', 'L_Thigh', 'L_Calf', 'L_Foot', 'R_Thigh', 'R_Calf', 'R_Foot'], CAP = [.13, .13, .1, .12, .1, .06, .05, .1, .06, .05, .12, .08, .07, .12, .08, .07];
/** [a, b, sertlik, enAz]: enAz verilirse uzunluk bu oranın altına inmez ama kısalabilir. */
const BAG: [number, number, number, number?][] = [[0, 1, 1], [1, 2, 1], [0, 2, 1], [0, 4, 1], [0, 7, 1], [4, 7, 1], [2, 4, 1], [2, 7, 1], [1, 4, 1], [1, 7, 1], [0, 10, 1], [0, 13, 1], [10, 13, 1], [10, 4, 1], [13, 7, 1], [10, 7, 1], [13, 4, 1], [2, 3, 1], [3, 4, .22], [3, 7, .22], [4, 5, 1], [5, 6, 1], [7, 8, 1], [8, 9, 1], [10, 11, 1], [11, 12, 1], [13, 14, 1], [14, 15, 1], [4, 6, 1, .4], [7, 9, 1, .4], [10, 12, 1, .5], [13, 15, 1, .5], [11, 14, .6, .55], [6, 10, .4, .25], [9, 13, .4, .25]];
const V = () => new THREE.Vector3(), q1 = new THREE.Quaternion(), m4 = new THREE.Matrix4(), A = V(), B = V(), C = V();

export class Dusus {
  private p: THREE.Vector3[]; private o: THREE.Vector3[]; private L: number[]; private ilk = new Map<THREE.Object3D, THREE.Quaternion>(); private kal: THREE.Object3D; private kq = new THREE.Quaternion(); private b0 = new THREE.Quaternion(); t = 0; private art = 0; /** Yere ilk çarpma anı, ses için. */ carpti = false;
  constructor(private i: Insan, darbe: Darbe, yon: THREE.Vector3, hiz: number, r: () => number) {
    i.kok.updateWorldMatrix(true, true); i.birak(); for (const k of i.kemik.values()) this.ilk.set(k, k.quaternion.clone()); this.p = AD.map(a => V().setFromMatrixPosition((i.kemik.get('Bip01_' + a) ?? i.kemik.get('Bip01_Spine1'))!.matrixWorld)); { const kafa = this.p[3], n = kafa.clone().sub(this.p[2]).normalize(); kafa.addScaledVector(n, .1); } this.o = this.p.map(q => q.clone()); this.L = BAG.map(([a, b]) => this.p[a].distanceTo(this.p[b])); this.kal = i.kemik.get('Bip01_Pelvis')!; this.kal.getWorldQuaternion(this.kq); this.taban(this.b0);
    const yan = V().set(-yon.z, 0, yon.x).multiplyScalar(r() < .5 ? 1 : -1), h = (n: number, ileri: number, yukari: number, y = 0) => this.o[n].addScaledVector(yon, -ileri / 60).addScaledVector(yan, -y / 60).add(A.set(0, -yukari / 60, 0)), on = V().set(Math.sin(i.kok.rotation.y), 0, Math.cos(i.kok.rotation.y)); void on;
    for (let n = 0; n < 16; n++) this.o[n].addScaledVector(yon, hiz * .35 / 60);
    if (darbe === 'sopa') { h(3, 5.2, .6, 4.2); h(2, 3.4, .6, 2.6); h(4, 2.6, .3, 1.8); h(7, 2.6, .3, 1.8); h(1, 1.9, 0, 1); h(11, -1.1, .4); h(14, -.8, .2); }
    else if (darbe === 'balta') { h(3, 2.4, -3.6, .8); h(2, 2, -2.4); h(4, 1.4, -2.2); h(7, 1.2, -1.6); h(11, 1.6, .6); h(14, 1.5, .6); h(0, -.9, -1); }
    else if (darbe === 'bicak') { h(1, 1.9, -.2, .6); h(3, -1.6, -.6, .9); h(2, .6, -.5); h(0, 1.1, -.9); h(11, 1.2, .5, .5); h(14, 1, .5, .5); h(6, 1, -.5); h(9, 1, -.5); }
    else if (darbe === 'tabanca') { h(3, 4.6, 1.1, .5); h(1, 3.6, .7); h(2, 3.8, .8); h(4, 3.4, .4); h(7, 2.2, .4); h(6, -.8, .8); h(9, -.8, .8); h(0, .9, 0); }
    else if (darbe === 'ayak') { h(3, 3, -2.4); h(2, 2.4, -2.6); h(1, 2, -2.6); h(4, 2, -2.4); h(7, 2, -2.4); }
    else for (let n = 0; n < 16; n++) h(n, 4 + r() * 1.5, 2.6 + r(), r() - .5);
  }
  /** Gövdenin yönü: kalça çizgisi ve omurga. */
  private taban(q: THREE.Quaternion) { const y = A.subVectors(this.p[2], this.p[0]).normalize(), x = B.subVectors(this.p[7], this.p[4]).add(C.subVectors(this.p[13], this.p[10])).normalize(); const z = C.crossVectors(x, y).normalize(); x.crossVectors(y, z); q.setFromRotationMatrix(m4.makeBasis(x, y, z)); }
  private coz() {
    for (let n = 0; n < 16; n++) { const p = this.p[n], o = this.o[n], y = yukseklik(p.x, p.z) + CAP[n], yerde = p.y < y + .012, s = yerde ? .78 : .992, vx = (p.x - o.x) * s, vy = (p.y - o.y) * .995, vz = (p.z - o.z) * s; o.copy(p); p.x += vx; p.y += vy - 9.8 / 3600; p.z += vz; }
    for (let k = 0; k < 7; k++) { BAG.forEach(([a, b, s, az], n) => { const p = this.p[a], q = this.p[b], l = p.distanceTo(q) || 1e-4; let h = this.L[n]; if (az) { h *= az; if (l > h) return; } const f = (l - h) / l * .5 * s; A.subVectors(q, p).multiplyScalar(f); p.add(A); q.sub(A); }); for (let n = 0; n < 16; n++) { const p = this.p[n], y = yukseklik(p.x, p.z) + CAP[n]; if (p.y < y) { if (!this.carpti && n < 5 && this.t > .15) this.carpti = true; p.y = y; } } }
    for (const n of [0, 2, 3, 6, 9, 12, 15]) { const p = this.p[n]; if (duvar(p.x, p.z) < .12) { const [x, z] = it(p.x, p.z, .14); p.x = x; p.z = z; } }
  }
  /** dt kadar ilerletir, kemikleri noktalara uydurur. Durulunca hiçbir şey yapmaz. */
  adim(dt: number) {
    this.t += dt; if (this.t > 2.6) return; this.art += Math.min(.05, dt); while (this.art > 1 / 60) { this.coz(); this.art -= 1 / 60; }
    for (const [k, q] of this.ilk) k.quaternion.copy(q); const K = this.kal; this.taban(q1); q1.multiply(this.b0.clone().invert()).multiply(this.kq); K.parent!.updateWorldMatrix(true, false); K.position.copy(K.parent!.worldToLocal(A.copy(this.p[0]))); K.quaternion.copy(K.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q1));
    const c = (a: string, b: string, n: number, m: number) => this.i.cevir('Bip01_' + a, 'Bip01_' + b, A.subVectors(this.p[m], this.p[n]).normalize().clone(), 1); c('Neck', 'Head', 2, 3); for (const [T, a, b] of [['L', 4, 10], ['R', 7, 13]] as const) { c(T + '_UpperArm', T + '_Forearm', a, a + 1); c(T + '_Forearm', T + '_Hand', a + 1, a + 2); c(T + '_Thigh', T + '_Calf', b, b + 1); c(T + '_Calf', T + '_Foot', b + 1, b + 2); } this.i.birak();
  }
  get merkez() { return this.p[1]; }
}
