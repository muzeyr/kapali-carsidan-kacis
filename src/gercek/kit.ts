// Geometri toplayıcı: aynı malzemeyi kullanan her şey tek parçada birleşir, doku ölçüsü metre cinsindendir.
import * as THREE from 'three';

export type V3 = [number, number, number];
type Top = { p: number[]; n: number[]; u: number[]; c: number[]; i: number[] };
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3(), renk = new THREE.Color(), nm = new THREE.Matrix3();

/** Tohumlu rastgelelik: sokak her açılışta aynıdır. */
export const zar = (s: number) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

export class Kit {
  frame = new THREE.Matrix4(); private top = new Map<string, Top>();
  private al(m: string) { let t = this.top.get(m); if (!t) this.top.set(m, t = { p: [], n: [], u: [], c: [], i: [] }); return t; }
  /** Köşeler saat yönünün tersine: sol alt, sağ alt, sağ üst, sol üst. uv: metre/karo ya da [u0,v0,u1,v1]. golge: alt ve üst koyuluğu. */
  quad(m: string, q: [V3, V3, V3, V3], uv: number | [number, number, number, number] = 1, col = '#fff', golge: [number, number] = [1, 1]) {
    const t = this.al(m), k = t.p.length / 3; renk.set(col);
    A.set(...q[0]); B.set(...q[1]).sub(A); C.set(...q[3]).sub(A); N.crossVectors(B, C).normalize().applyMatrix3(nm.setFromMatrix4(this.frame)).normalize();
    const lb = B.length(), lc = C.length(), eb = B.clone().normalize(), ec = C.clone().normalize(), olc = typeof uv === 'number', u0 = olc ? A.dot(eb) / uv : uv[0], v0 = olc ? A.dot(ec) / uv : uv[1], u1 = olc ? u0 + lb / uv : uv[2], v1 = olc ? v0 + lc / uv : uv[3];
    q.forEach((v, j) => { A.set(...v).applyMatrix4(this.frame); t.p.push(A.x, A.y, A.z); t.n.push(N.x, N.y, N.z); t.u.push(j === 1 || j === 2 ? u1 : u0, j > 1 ? v1 : v0); const g = golge[j > 1 ? 1 : 0]; t.c.push(renk.r * g, renk.g * g, renk.b * g); });
    t.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  /** Dik duvar parçası, yüzü +z. */
  duvar(m: string, x0: number, x1: number, y0: number, y1: number, z: number, uv: number | [number, number, number, number] = 1, col = '#fff', golge: [number, number] = [1, 1]) { if (x1 - x0 > .002 && y1 - y0 > .002) this.quad(m, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], uv, col, golge); }
  kutu(m: string, x: number, y: number, z: number, w: number, h: number, d: number, col = '#fff', uv = 1, golge: [number, number] = [1, 1]) {
    const a = x - w / 2, b = x + w / 2, e = y - h / 2, f = y + h / 2, g = z - d / 2, k = z + d / 2;
    this.quad(m, [[a, e, k], [b, e, k], [b, f, k], [a, f, k]], uv, col, golge); this.quad(m, [[b, e, g], [a, e, g], [a, f, g], [b, f, g]], uv, col, golge);
    this.quad(m, [[b, e, k], [b, e, g], [b, f, g], [b, f, k]], uv, col, golge); this.quad(m, [[a, e, g], [a, e, k], [a, f, k], [a, f, g]], uv, col, golge);
    this.quad(m, [[a, f, k], [b, f, k], [b, f, g], [a, f, g]], uv, col, [golge[1], golge[1]]); this.quad(m, [[a, e, g], [b, e, g], [b, e, k], [a, e, k]], uv, col, [golge[0] * .6, golge[0] * .6]);
  }
  /** Hazır geometri ekler (silindir, küre, kıvrımlı kumaş). */
  geo(m: string, g: THREE.BufferGeometry, mat: THREE.Matrix4, col = '#fff', uvk: [number, number] = [1, 1]) {
    const t = this.al(m), k = t.p.length / 3, M = new THREE.Matrix4().multiplyMatrices(this.frame, mat), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; nm.getNormalMatrix(M); renk.set(col);
    for (let i = 0; i < p.count; i++) { A.fromBufferAttribute(p, i).applyMatrix4(M); N.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); t.p.push(A.x, A.y, A.z); t.n.push(N.x, N.y, N.z); t.u.push((u?.getX(i) ?? 0) * uvk[0], (u?.getY(i) ?? 0) * uvk[1]); t.c.push(renk.r, renk.g, renk.b); }
    if (g.index) for (let i = 0; i < g.index.count; i++) t.i.push(k + g.index.getX(i)); else for (let i = 0; i < p.count; i++) t.i.push(k + i);
  }
  private sil = new Map<number, THREE.CylinderGeometry>();
  /** İki nokta arasında boru, tel ya da direk. */
  boru(m: string, a: V3, b: V3, r: number, col = '#fff', kenar = 6) {
    let g = this.sil.get(kenar); if (!g) this.sil.set(kenar, g = new THREE.CylinderGeometry(1, 1, 1, kenar, 1, true)); const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), d = q.clone().sub(p), l = d.length();
    this.geo(m, g, new THREE.Matrix4().compose(p.add(q).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(r, l, r)), col);
  }
  get bos() { return !this.top.size; }
  /** Dilimlemeden, malzeme malzeme kurar; akışta her adımı ayrı karede çalışır. */
  *akit(hedef: THREE.Object3D, mal: Record<string, THREE.Material>, golgesiz: string[]) { for (const [ad, t] of this.top) { if (!mal[ad]) throw new Error('malzeme yok: ' + ad); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(t.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(t.n, v => v * 127), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(t.u), 2)); g.setAttribute('color', new THREE.BufferAttribute(Uint16Array.from(t.c, v => Math.min(65535, v * 65535)), 3, true)); g.setIndex(new THREE.BufferAttribute(t.p.length > 196605 ? new Uint32Array(t.i) : new Uint16Array(t.i), 1)); const o = new THREE.Mesh(g, mal[ad]); o.name = ad; o.castShadow = !golgesiz.includes(ad); o.receiveShadow = true; o.matrixAutoUpdate = false; hedef.add(o); yield; } this.top.clear(); }
  /** Parçaları 45 metrelik dilimlere böler, ekranda olmayan dilim çizilmez. */
  kur(hedef: THREE.Object3D, mal: Record<string, THREE.Material>, golgesiz: string[] = [], dilim = 45, kareli = false) {
    for (const [ad, t] of this.top) {
      if (!mal[ad]) throw new Error('malzeme yok: ' + ad); const grup = new Map<number, number[]>(); for (let i = 0; i < t.i.length; i += 3) { const d = Math.round((t.p[t.i[i] * 3 + 2] + t.p[t.i[i + 1] * 3 + 2] + t.p[t.i[i + 2] * 3 + 2]) / 3 / dilim) + (kareli ? 1e4 * Math.round((t.p[t.i[i] * 3] + t.p[t.i[i + 1] * 3] + t.p[t.i[i + 2] * 3]) / 3 / dilim) : 0); let g = grup.get(d); if (!g) grup.set(d, g = []); g.push(t.i[i], t.i[i + 1], t.i[i + 2]); }
      for (const ix of grup.values()) {
        const es = new Map<number, number>(), yeni = ix.map(i => { let j = es.get(i); if (j === undefined) es.set(i, j = es.size); return j; }), al = (d: number[], n: number) => { const o = new Float32Array(es.size * n); for (const [e, j] of es) for (let q = 0; q < n; q++) o[j * n + q] = d[e * n + q]; return new THREE.BufferAttribute(o, n); };
        const g = new THREE.BufferGeometry(); g.setAttribute('position', al(t.p, 3)); g.setAttribute('normal', al(t.n, 3)); g.setAttribute('uv', al(t.u, 2)); g.setAttribute('color', al(t.c, 3)); g.setIndex(yeni); const o = new THREE.Mesh(g, mal[ad]); o.name = ad; o.castShadow = !golgesiz.includes(ad); o.receiveShadow = true; o.matrixAutoUpdate = false; if (kareli) o.userData.uzak = 1; hedef.add(o);
      }
    }
  }
}
