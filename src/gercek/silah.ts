// Silahlar: elde tutuş, vuruş hareketi, yerden toplama, kan ve mermi izi. Her silah tek vuruşta düşürür.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { Insan } from './insanlar';
import { yukseklik } from './alan';

export type Silah = 'bicak' | 'sopa' | 'balta' | 'tabanca';
type Bilgi = { ad: string; dosya: string; boy: number; menzil: number; yay: number; sure: number; en: number; mermi?: number };
/** menzil metre, yay radyan (yarım açı), sure vuruş saniyesi. Her vuruş yalnız bir zombi düşürür. */
export const SILAHLAR: Record<Silah, Bilgi> = {
  bicak: { ad: 'Bursa bıçağı', dosya: 'machete', boy: .62, menzil: 1.8, yay: 1.05, sure: .36, en: 1 },
  sopa: { ad: 'Beyzbol sopası', dosya: 'baseball_bat', boy: .86, menzil: 2.1, yay: 1.35, sure: .5, en: 1 },
  balta: { ad: 'Balta', dosya: 'hatchet', boy: .5, menzil: 1.9, yay: 1.15, sure: .52, en: 1 },
  tabanca: { ad: 'Tabanca', dosya: 'tabanca', boy: .222, menzil: 28, yay: .3, sure: .3, en: 1, mermi: 10 },
};
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).normalize(), N = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** Duruş: bileğin omuz ortasına göre yeri (x sağ, y yukarı, z ileri, metre), silahın ucu ya da namlusu, gövdenin sağa (eksi) sola (artı) dönüşü. */
type Duruş = [THREE.Vector3, THREE.Vector3, number];
const TEK: Duruş[] = [[N(.27, -.4, .2), V(-.1, .8, .6), 0], [N(.3, .12, .02), V(.15, .6, -.8), -.55], [N(.06, -.1, .47), V(-.35, .3, .9), .2], [N(-.2, -.36, .32), V(-.85, -.3, .45), .6]];
const CIFT: Duruş[] = [[N(.13, -.36, .27), V(.3, .9, -.15), -.12], [N(.24, -.04, .1), V(.45, .65, -.6), -.7], [N(.02, -.2, .44), V(-.1, .25, .96), .2], [N(-.24, -.12, .24), V(-.75, .5, -.4), .8]];
const NISAN: Duruş = [N(.05, -.1, .43), V(0, 0, 1), 0], ATES: Duruş = [N(.05, -.05, .38), V(0, .3, .95), -.05];
const kar = (a: Duruş, b: Duruş, t: number): Duruş => { const k = t * t * (3 - 2 * t); return [a[0].clone().lerp(b[0], k), a[1].clone().lerp(b[1], k).normalize(), a[2] + (b[2] - a[2]) * k]; };
const poz = (s: Silah, t: number, tek: boolean): Duruş => { if (s === 'tabanca') return t < .18 ? kar(NISAN, ATES, t / .18) : t < 1 ? kar(ATES, NISAN, (t - .18) / .82) : NISAN; const [D, K, W, S] = s === 'sopa' && !tek ? CIFT : TEK; return t < .26 ? kar(D, K, t / .26) : t < .5 ? kar(K, W, (t - .26) / .24) : t < .68 ? kar(W, S, (t - .5) / .18) : t < 1 ? kar(S, D, (t - .68) / .32) : D; };

/** Tutulan yeri orijinde olan silahlar. +y sap boyunca başparmak tarafı, +z keskin yüz ya da namlu. */
export async function silahYukle(lm: THREE.LoadingManager) {
  const L = new GLTFLoader(lm), out = {} as Record<Silah, THREE.Group>, TUT: Record<Silah, number> = { bicak: .1, sopa: .19, balta: .15, tabanca: .34 };
  await Promise.all((Object.keys(SILAHLAR) as Silah[]).map(async ad => {
    const b = SILAHLAR[ad], g = (await L.loadAsync(`./gercek/esya/${b.dosya}.glb`)).scene, ic = new THREE.Group(), k = new THREE.Box3(); g.updateMatrixWorld(true); k.setFromObject(g); const s = k.getSize(new THREE.Vector3()), tab = ad === 'tabanca', N3: THREE.Vector3[] = [];
    g.traverse(q => { if (q instanceof THREE.Mesh) { q.castShadow = true; const p = q.geometry.attributes.position; for (let i = 0; i < p.count; i++) N3.push(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(q.matrixWorld)); } });
    const y0 = k.min.y + s.y * TUT[ad], orta = (f: (v: THREE.Vector3) => boolean) => { const q = new THREE.Box3().setFromPoints(N3.filter(f)); return q.getCenter(new THREE.Vector3()); }, sap = orta(v => Math.abs(v.y - y0) < s.y * (tab ? .12 : .05)), uc = orta(v => v.y > k.min.y + s.y * .72), o = b.boy / (tab ? s.x : s.y);
    g.position.set(-sap.x, -y0, -sap.z); ic.add(g); ic.scale.setScalar(o); ic.rotation.y = tab ? -Math.PI / 2 : s.x > s.z ? (uc.x >= sap.x ? -1 : 1) * Math.PI / 2 : uc.z >= sap.z ? 0 : Math.PI; const d = new THREE.Group(); d.add(ic); out[ad] = d;
  }));
  return out;
}

const yuk = new THREE.Vector3(0, 1, 0), AV = new THREE.Vector3(.088, .027, 0), dq = () => new THREE.Quaternion(), dv = () => new THREE.Vector3();
/** Kemiğin dünya dönüşünü verir. */
const dunyaDon = (i: Insan, o: THREE.Object3D, q: THREE.Quaternion) => { i.sakla(o); o.parent!.updateWorldMatrix(true, false); o.quaternion.copy(o.parent!.getWorldQuaternion(dq()).invert().multiply(q)); o.updateWorldMatrix(false, true); };
const yer = (o: THREE.Object3D) => { o.updateWorldMatrix(true, false); return dv().setFromMatrixPosition(o.matrixWorld); };
/** Kol iki parçalı: bilek hedefe gider, dirsek aşağı ve dışa bakar. Önkol yönünü döndürür. */
export function uzan(i: Insan, T: 'L' | 'R', hedef: THREE.Vector3, dirsek: THREE.Vector3) {
  const [u, f, h] = ['UpperArm', 'Forearm', 'Hand'].map(a => i.kemik.get(`Bip01_${T}_${a}`)!), S = yer(u), a = S.distanceTo(yer(f)), b = yer(f).distanceTo(yer(h)), y = hedef.clone().sub(S), d = Math.min(y.length(), (a + b) * .985); y.normalize(); const c = (a * a + d * d - b * b) / (2 * a * d), x = dirsek.clone().addScaledVector(y, -dirsek.dot(y)).normalize(), E = S.clone().addScaledVector(y, a * c).addScaledVector(x, a * Math.sqrt(Math.max(0, 1 - c * c))), W = S.clone().addScaledVector(y, d);
  i.cevir(`Bip01_${T}_UpperArm`, `Bip01_${T}_Forearm`, E.clone().sub(S).normalize(), 1); const o = W.sub(E).normalize(); i.cevir(`Bip01_${T}_Forearm`, `Bip01_${T}_Hand`, o, 1); return o;
}
/** Parmaklar sapı sarar. Hazır kemikte x parmak boyu, y avuç içi, z yan. */
function kavra(i: Insan, T: 'L' | 'R', tetik: boolean) {
  const B = i.bag; const don = (ad: string, x: number, y: number, z: number) => { const o = i.kemik.get(`Bip01_${T}_Finger${ad}`), r = B.get(`Bip01_${T}_Finger${ad}`); if (o) i.sakla(o); if (o && r) o.quaternion.copy(r).multiply(dq().setFromEuler(new THREE.Euler(x, y, z))); };
  for (const n of [1, 2, 3, 4]) { const t = tetik && n === 1; don(String(n), 0, 0, t ? .25 : .72 + n * .04); don(n + '1', 0, 0, t ? .5 : 1.42); don(n + '2', 0, 0, t ? .35 : .85); } const m = T === 'R' ? 1 : -1; don('0', .35 * m, .15 * m, .1); don('01', 0, 0, .35); don('02', 0, 0, .65);
}
/** Boş el: parmaklar doğal, hafif kıvrık durur; serçeye doğru daha çok kapanır. */
function gevsek(i: Insan, T: 'L' | 'R', ac = 0) { const don = (ad: string, x: number, y: number, z: number) => { const o = i.kemik.get(`Bip01_${T}_Finger${ad}`), r = i.bag.get(`Bip01_${T}_Finger${ad}`); if (o && r) { i.sakla(o); o.quaternion.copy(r).multiply(dq().setFromEuler(new THREE.Euler(x, y, z))); } }; for (const n of [1, 2, 3, 4]) { const k = 1 - ac * .65; don(String(n), 0, 0, (.22 + n * .05) * k); don(n + '1', 0, 0, (.42 + n * .06) * k); don(n + '2', 0, 0, (.28 + n * .04) * k); } const m = T === 'R' ? 1 : -1; don('0', .15 * m, .1 * m, .05); don('01', 0, 0, .16); don('02', 0, 0, .22); }
/** Eli verilen sap yönüne (A) ve parmak yönüne (F) çevirir, bükülmenin yarısını önkola verir. */
function el(i: Insan, T: 'L' | 'R', A: THREE.Vector3, F: THREE.Vector3, o: THREE.Vector3) {
  const h = i.kemik.get(`Bip01_${T}_Hand`)!, f = i.kemik.get(`Bip01_${T}_Forearm`)!, yan = T === 'R' ? 1 : -1, Z = A.clone().multiplyScalar(yan), Y = dv().crossVectors(Z, F), Q = dq().setFromRotationMatrix(new THREE.Matrix4().makeBasis(F, Y, Z)), rest = i.bag.get(h.name)!, fq = f.getWorldQuaternion(dq()), duz = fq.clone().multiply(rest), D = Q.clone().multiply(duz.invert()); let a = 2 * Math.atan2(D.x * o.x + D.y * o.y + D.z * o.z, D.w); a = Math.atan2(Math.sin(a), Math.cos(a));
  dunyaDon(i, f, dq().setFromAxisAngle(o, a * .6).multiply(fq)); dunyaDon(i, h, Q); return AV.clone().applyQuaternion(Q).multiplyScalar(h.getWorldScale(dv()).x).add(yer(h));
}
const dik = (v: THREE.Vector3, A: THREE.Vector3, yedek: THREE.Vector3): THREE.Vector3 => { const r = v.clone().addScaledVector(A, -v.dot(A)); return r.lengthSq() < .02 ? dik(yedek, A, yuk) : r.normalize(); };
/** Silahı ele oturtur. t: vuruşun 0-1 ilerlemesi, 1 ve üstü bekleme. tek: sopayı tek elle tutar. */
export function silahPoz(i: Insan, s: Silah, model: THREE.Object3D, yaw: number, t: number, sol = false, tek = false, hava = 0) {
  const m = sol ? -1 : 1, f = Math.sin(yaw), c = Math.cos(yaw), don = (v: THREE.Vector3, y = m) => new THREE.Vector3(-c * v.x * y + f * v.z, v.y, f * v.x * y + c * v.z), [p0, w0, burul] = poz(s, t, tek), hv = hava * Math.max(0, 1 - Math.max(0, 1 - t) * 4), p = hv > 0 ? p0.clone().lerp(s === 'sopa' ? N(.1, -.16, .36) : s === 'tabanca' ? N(.16, -.1, .38) : N(.36, -.14, .2), hv) : p0, w = hv > 0 && s !== 'tabanca' ? w0.clone().lerp(s === 'sopa' ? V(.5, .8, .1) : V(.25, .9, .1), hv).normalize() : w0, T = sol ? 'L' : 'R', O = sol ? 'R' : 'L', tab = s === 'tabanca';
  const g = i.kemik.get('Bip01_Spine1')!; if (burul) { const bas = i.kemik.get('Bip01_Head')!, q = g.getWorldQuaternion(dq()), b = bas.getWorldQuaternion(dq()); dunyaDon(i, g, dq().setFromAxisAngle(yuk, burul * m).multiply(q)); dunyaDon(i, bas, b); }
  const M = yer(i.kemik.get('Bip01_L_UpperArm')!).add(yer(i.kemik.get('Bip01_R_UpperArm')!)).multiplyScalar(.5), W = don(w), bilek = don(p).multiplyScalar(i.kok.scale.x).add(M), o = uzan(i, T, bilek, don(N(.55, -1, -.25))), ileri = don(N(0, 0, 1));
  const A = tab ? dik(yuk, W, ileri) : W, F = tab ? W : dik(o, W, ileri), G = el(i, T, A, F, o); kavra(i, T, tab); model.position.copy(G); model.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(dv().crossVectors(A, F), A, F));
  if (tek || (s !== 'sopa' && !tab)) { if (!tek) gevsek(i, O); return; } // öbür el: sopada sapın altı, tabancada tutan elin üstü
  const H = tab ? G.clone().addScaledVector(don(N(-.022, -.03, -.012)), 1) : G.clone().addScaledVector(A, -.088), ds = don(N(-.6, -1, -.1)); let F2 = tab ? W.clone().lerp(don(N(1, 0, 0)), .45).normalize() : dik(H.clone().sub(yer(i.kemik.get(`Bip01_${O}_UpperArm`)!)), A, ileri), o2 = F2;
  for (let n = 0; n < 2; n++) { const A2 = dik(A, F2, yuk), yan = O === 'R' ? 1 : -1, Q = dq().setFromRotationMatrix(new THREE.Matrix4().makeBasis(F2, dv().crossVectors(A2.clone().multiplyScalar(yan), F2), A2.clone().multiplyScalar(yan))); o2 = uzan(i, O, H.clone().sub(AV.clone().applyQuaternion(Q)), ds); if (!tab) F2 = dik(o2, A, ileri); }
  el(i, O, dik(A, F2, yuk), F2, o2); kavra(i, O, false);
}
/** Sabit bir sapı tutar: kol ters kinematikle uzanır, parmaklar sarar. H sapın yeri, A başparmak yönü, F parmakların sardığı yön. */
export function sapTut(i: Insan, T: 'L' | 'R', H: THREE.Vector3, A: THREE.Vector3, F: THREE.Vector3, dirsek: THREE.Vector3) { const yan = T === 'R' ? 1 : -1, Z = A.clone().multiplyScalar(yan), Q = dq().setFromRotationMatrix(new THREE.Matrix4().makeBasis(F, dv().crossVectors(Z, F), Z)), o = uzan(i, T, H.clone().sub(AV.clone().applyQuaternion(Q)), dirsek); el(i, T, A, F, o); kavra(i, T, false); }
/** Namlunun ucu. */
export const namlu = (m: THREE.Object3D) => new THREE.Vector3(0, .05, .2).applyQuaternion(m.quaternion).add(m.position);

const sira3 = (x: number, y: number, z: number) => V(x, y, z), BACAK = { on: [sira3(.08, -.5, .85), sira3(.02, -1, -.3)], arka: [sira3(.1, -1, -.2), sira3(.04, -.5, -1)] };
/** Havada bacaklar toplanır, boş kol sıçrarken yukarı savrulur, tepede açılır, inerken öne gelip dengeler. k: 0 yerde 1 havada, v: -1 iniyor 1 çıkıyor. */
export function ziplaPoz(i: Insan, yaw: number, k: number, v = 0, kol = true) {
  const f = Math.sin(yaw), c = Math.cos(yaw), don = (v: THREE.Vector3, y: number) => new THREE.Vector3(-c * v.x * y + f * v.z, v.y, f * v.x * y + c * v.z), in_ = Math.max(0, -v), cik = Math.max(0, v);
  for (const [T, y, b] of [['L', -1, BACAK.on], ['R', 1, BACAK.arka]] as const) { const u = don(b[0].clone().lerp(V(.06, -.9, .42), in_ * .7).normalize(), y), a = don(b[1].clone().lerp(V(.02, -1, -.12), in_ * .8).normalize(), y); i.cevir(`Bip01_${T}_Thigh`, `Bip01_${T}_Calf`, u, k); i.cevir(`Bip01_${T}_Calf`, `Bip01_${T}_Foot`, a, k); i.cevir(`Bip01_${T}_Foot`, `Bip01_${T}_Toe0`, don(V(.05, -.55 + in_ * .35, .8), y), k * .6); }
  if (!kol) return; const u = i.kemik.get('Bip01_L_UpperArm')!, S = yer(u), b = i.kok.scale.x, h = N(.2, -.3, .3).lerp(N(.24, .12, .34), cik).lerp(N(.34, -.16, .3), in_), es = yer(i.kemik.get('Bip01_L_Hand')!), hedef = S.add(don(h, -1).multiplyScalar(b)), o = uzan(i, 'L', es.lerp(hedef, k), don(N(.8, -.7, -.45), -1)); const A = dik(don(N(.35, .2, 1), -1), o, yuk), e = i.kemik.get('Bip01_L_Hand')!; if (k > .5) { const q = e.getWorldQuaternion(dq()); el(i, 'L', A, o.clone().add(don(N(0, .25, 0), -1)).normalize(), o); const q2 = e.getWorldQuaternion(dq()); dunyaDon(i, e, q.slerp(q2, (k - .5) * 1.2)); } gevsek(i, 'L', .5 * k);
}

/** Kan damlaları ve namlu alevi. */
export class Efekt {
  private n = 220; private p: { v: THREE.Vector3; o: number }[]; private g = new THREE.BufferGeometry(); private sira = 0; private alev = new THREE.PointLight('#ffc46a', 0, 9, 1.8); private gol: { m: THREE.Mesh; t: number }[] = []; private gs = 0;
  constructor(scene: THREE.Scene, leke: THREE.Material) {
    this.p = Array.from({ length: this.n }, () => ({ v: new THREE.Vector3(), o: 0 })); this.g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.n * 3).fill(-50), 3)); const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.beginPath(); x.arc(16, 16, 14, 0, 7); x.fill();
    const o = new THREE.Points(this.g, new THREE.PointsMaterial({ color: '#4a0806', size: .034, map: new THREE.CanvasTexture(c), alphaTest: .5 })); o.frustumCulled = false; scene.add(o, this.alev);
    const q = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * .5, u.getY(i) * .5); q.setAttribute('color', new THREE.BufferAttribute(new Float32Array(12).fill(1), 3)); for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(q, leke); m.visible = false; m.receiveShadow = true; scene.add(m); this.gol.push({ m, t: 0 }); }
  }
  kan(x: number, y: number, z: number, dx: number, dz: number, r: () => number) { const a = this.g.attributes.position; for (let k = 0; k < 46; k++) { const i = this.sira = (this.sira + 1) % this.n, h = 1.2 + r() * 3.4; a.setXYZ(i, x, y + (r() - .5) * .3, z); this.p[i].v.set(dx * h + (r() - .5) * 2, r() * 2.6, dz * h + (r() - .5) * 2); this.p[i].o = .9; } }
  golet(x: number, z: number, r: () => number) { const q = this.gol[this.gs = (this.gs + 1) % this.gol.length]; q.m.visible = true; q.m.position.set(x, .016 + this.gs * .0004 + yukseklik(x, z), z); q.m.rotation.y = r() * 6; q.t = 0; }
  ates(p: THREE.Vector3) { this.alev.position.copy(p); this.alev.intensity = 40; }
  adim(dt: number, yer0 = 0) { const a = this.g.attributes.position; for (let i = 0; i < this.n; i++) { const q = this.p[i]; if (q.o <= 0) continue; q.o -= dt; q.v.y -= 9.8 * dt; const y = a.getY(i) + q.v.y * dt; if (y < yer0 + .02 || q.o <= 0) { a.setY(i, -50); q.o = 0; } else a.setXYZ(i, a.getX(i) + q.v.x * dt, y, a.getZ(i) + q.v.z * dt); } a.needsUpdate = true; this.alev.intensity *= Math.exp(-dt * 26); for (const q of this.gol) if (q.m.visible) { q.t = Math.min(1, q.t + dt * .5); q.m.scale.setScalar(.5 + 1.3 * Math.sqrt(q.t)); } }
  kanda(x: number, z: number) { return this.gol.some(q => q.m.visible && Math.hypot(q.m.position.x - x, q.m.position.z - z) < .55 * q.m.scale.x); }
  sil() { this.gol.forEach(q => { q.m.visible = false; }); }
}

export type Esya = 'figur' | 'seker' | 'ilac' | 'disli' | 'sigorta' | 'erzak';
/** Yerde dönen, üstünden geçince alınan nesne. */
export class Yerde {
  kok = new THREE.Group(); alindi = false; private t = 0;
  constructor(public tur: Silah | Esya | 'parca', public x: number, public z: number, model: THREE.Object3D, scene: THREE.Scene) {
    const m = model.clone(); if (tur in SILAHLAR) { m.rotation.z = tur === 'tabanca' ? 0 : -.9; m.scale.setScalar(tur === 'tabanca' ? 1.9 : 1.25); } m.position.y = .95; this.kok.add(m); m.name = 'don';
    const h = new THREE.Mesh(new THREE.RingGeometry(.42, .5, 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: tur === 'parca' ? '#ffffff' : tur === 'seker' ? '#ffc24a' : '#dc1818', transparent: true, opacity: .95, side: THREE.DoubleSide })); h.position.y = .03; h.name = 'halka'; this.kok.add(h); this.kok.position.set(x, yukseklik(x, z), z); scene.add(this.kok);
  }
  adim(dt: number, px: number, pz: number) { if (this.alindi) return false; this.t += dt; const m = this.kok.getObjectByName('don')!; m.position.y = .95 + Math.sin(this.t * 2.2) * .07; this.kok.children[0].rotation.y = this.t * 1.5; this.kok.getObjectByName('halka')!.scale.setScalar(1 + .12 * Math.sin(this.t * 4)); if (Math.hypot(px - this.x, pz - this.z) < 1.05) { this.alindi = true; this.kok.visible = false; return true; } return false; }
  sil(scene: THREE.Scene) { scene.remove(this.kok); }
}
