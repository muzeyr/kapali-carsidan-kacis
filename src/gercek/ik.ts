// Ters kinematik: ayak hedefe basar, diz açısı hesaplanır. Yokuşta yürürken ve araç üstünde kullanılır.
import * as THREE from 'three';
import type { Insan } from './insanlar';
const V = () => new THREE.Vector3(), yer = (o: THREE.Object3D) => { o.updateWorldMatrix(true, false); return V().setFromMatrixPosition(o.matrixWorld); };
/** Bilek hedefe gider, diz verilen yöne bükülür. ayak: parmak ucunun yönü. */
export function bacak(i: Insan, T: 'L' | 'R', hedef: THREE.Vector3, diz: THREE.Vector3, ayak?: THREE.Vector3, k = 1) {
  const [u, c, f] = ['Thigh', 'Calf', 'Foot'].map(a => i.kemik.get(`Bip01_${T}_${a}`)!), S = yer(u), a = S.distanceTo(yer(c)), b = yer(c).distanceTo(yer(f)), y = hedef.clone().sub(S), d = Math.max(.2, Math.min(y.length(), (a + b) * .995)); y.normalize(); const q = Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))), x = diz.clone().addScaledVector(y, -diz.dot(y)).normalize(), E = S.clone().addScaledVector(y, a * q).addScaledVector(x, a * Math.sqrt(1 - q * q)), W = S.clone().addScaledVector(y, d);
  i.cevir(u.name, c.name, E.clone().sub(S).normalize(), k); i.cevir(c.name, f.name, W.sub(E).normalize(), k); if (ayak) i.cevir(f.name, `Bip01_${T}_Toe0`, ayak, k);
}
/** Yokuşta iki ayağı da zemine oturtur, kalçayı alçak ayağa göre indirir. */
export function yokus(i: Insan, yon: number, zemin: (x: number, z: number) => number) {
  const kok = i.kok.position, y0 = kok.y, A = (['L', 'R'] as const).map(T => { const p = yer(i.kemik.get(`Bip01_${T}_Foot`)!); return { T, p, fark: zemin(p.x, p.z) - y0 }; }); if (A.every(q => Math.abs(q.fark) < .012)) return; const in_ = Math.max(-.35, Math.min(0, ...A.map(q => q.fark))); kok.y += in_; i.kok.updateMatrixWorld(true);
  const diz = new THREE.Vector3(Math.sin(yon), .15, Math.cos(yon)); for (const q of A) { const h = q.p.clone(); h.y += q.fark; const ex = .14, e = zemin(q.p.x + diz.x * ex, q.p.z + diz.z * ex) - zemin(q.p.x, q.p.z), kalk = Math.max(0, 1 - (q.p.y - y0 - .09) / .12); bacak(i, q.T, h, diz, kalk > .5 ? new THREE.Vector3(diz.x, e / ex - .28, diz.z).normalize() : undefined); }
}
