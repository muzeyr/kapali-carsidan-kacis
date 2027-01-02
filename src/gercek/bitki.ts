// 40 yıldır boş kalan şehir: duvar sarmaşığı (gölgelendirici + kart), çınar, ot, eğrelti, çalı, sokağı geçen sarkık dallar.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { doku } from './yukle';
import { bobYukle } from './bob';
import { zar } from './kit';
import { HT, binada, disi, duvar, KULE, MERKEZ, nokta, NS, NX, oyna, Q, S0, X0, yukseklik, yurunur, zeminTuru } from './alan';

export type Cephe = { x: number; z: number; tx: number; tz: number; nx: number; nz: number; L: number; y: number; H: number; az?: boolean };
/** Bütün görünen cepheler: sarmaşık kartları buraya dizilir. */
export const CEPHE: Cephe[] = [];
const N = 256, BUY = 19, zaman = { value: 0 };
const gurultu = (() => { // R büyük öbek, G ince; dikişsiz
  const r = zar(1986), kat = (n: number) => { const a = Float32Array.from({ length: n * n }, () => r()); return (x: number, y: number) => { const X = x * n, Y = y * n, i = Math.floor(X), j = Math.floor(Y), u = X - i, v = Y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), q = (p: number, o: number) => a[(o % n) * n + p % n]; return (q(i, j) * (1 - s) + q(i + 1, j) * s) * (1 - t) + (q(i, j + 1) * (1 - s) + q(i + 1, j + 1) * s) * t; }; };
  const A = [kat(4), kat(9), kat(20)], B = [kat(37), kat(70)], d = new Uint8Array(N * N * 4); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N, i = (y * N + x) * 4; d[i] = 255 * (A[0](u, v) * .5 + A[1](u, v) * .32 + A[2](u, v) * .18); d[i + 1] = 255 * (B[0](u, v) * .6 + B[1](u, v) * .4); d[i + 2] = d[i]; d[i + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return { t, d };
})();
const mod = (a: number, n: number) => ((a % n) + n) % n;
/** Duvarın bu noktasında sarmaşık payı: 0'dan büyükse örtülü. Gölgelendiricideki hesabın aynısı. */
export const sarili = (u: number, y: number, az = 0) => { const i = mod(Math.floor(u / BUY * N), N), j = mod(Math.floor(y / BUY * N), N), k = (j * N + i) * 4; return gurultu.d[k] / 255 + (gurultu.d[k + 1] / 255 - .5) * .22 - (.47 + az + .05 * Math.min(1, Math.max(0, (y - 2) / 14)) - .1 * Math.max(0, 1 - y / 1.6)); };

let YAP: { map: THREE.Texture; nor: THREE.Texture } | null = null;
/** Malzemeye sarmaşık katmanı ekler. az: 0 çok, .1 az. */
export function sarmasik(m: THREE.MeshStandardMaterial, az = 0, ek?: (s: THREE.WebGLProgramParametersWithUniforms) => void) {
  const u = { uGr: { value: gurultu.t as THREE.Texture }, uIv: { value: YAP!.map }, uIn: { value: YAP!.nor }, uAz: { value: az } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); ek?.(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSw, vSg;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec3 gn = objectNormal;\n#ifdef USE_INSTANCING\n gn = mat3(instanceMatrix) * gn;\n#endif\n vSg = mat3(modelMatrix) * gn; vec4 q = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n q = instanceMatrix * q;\n#endif\n vSw = (modelMatrix * q).xyz; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSw, vSg; uniform sampler2D uGr, uIv, uIn; uniform float uAz; float sM = 0.; vec3 sN, sT, sB;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        { vec3 n = normalize(vSg); float yat = step(.72, abs(n.y)), ek = step(abs(n.z), abs(n.x)); vec2 t = vec2(1. - ek, ek); vec2 q = mix(vec2(mix(vSw.x, vSw.z, ek), vSw.y), vSw.xz, yat); sT = mix(vec3(t.x, 0., t.y), vec3(1., 0., 0.), yat); sB = mix(vec3(0., 1., 0.), vec3(0., 0., 1.), yat);
          vec2 g = texture2D(uGr, q / ${BUY}.).rg; vec2 yp = q / 2.1; vec3 c = texture2D(uIv, yp).rgb; float L = dot(c, vec3(.3, .6, .1));
          float k = g.r + (g.g - .5) * .22 - (.47 + uAz + .05 * clamp((vSw.y - 2.) / 14., 0., 1.) - .1 * max(0., 1. - vSw.y / 1.6)); sM = smoothstep(.0, .025, k + (L - .2) * .22); float dip = smoothstep(-.09, .0, k);
          diffuseColor.rgb *= mix(vec3(1.), vec3(.5, .54, .42), dip * .8); diffuseColor.rgb = mix(diffuseColor.rgb, c * (.55 + .55 * g.g) * mix(vec3(.82, .95, .8), vec3(1.15, 1.02, .8), g.r), sM); sN = texture2D(uIn, yp).xyz * 2. - 1.; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .62, sM);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1. - sM;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (sM > .01) { vec3 g = normalize(mat3(viewMatrix) * (sT * sN.x * 1.5 + sB * sN.y * 1.5) + normalize(vNormal) * faceDirection * sN.z); normal = normalize(mix(normal, g, sM)); }')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= 1. - sM;'); };
  const e = ek ? 'b' : ''; m.customProgramCacheKey = () => 'sarmasik' + e; m.needsUpdate = true; return m;
}

/** Yaprak malzemesi: rüzgârda salınır, arkadan güneş alınca parlar. Kök y = 0. */
function yaprakMat(map: THREE.Texture, nor: THREE.Texture, guc: number, ot = false) {
  const m = new THREE.MeshStandardMaterial({ map, normalMap: nor, alphaTest: .42, side: THREE.DoubleSide, roughness: .9, envMapIntensity: ot ? .45 : .55, color: ot ? '#b3bb86' : '#dfe6cf' }); m.normalScale.set(.8, .8);
  m.onBeforeCompile = s => { s.uniforms.uZ = zaman; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uZ;').replace('#include <begin_vertex>', `#include <begin_vertex>\n{ vec3 o = vec3(0.);\n#ifdef USE_INSTANCING\n o = instanceMatrix[3].xyz;\n#endif\n float f = o.x * .7 + o.z * .5 + position.x * .6; float k = ${ot ? 'uv.y * uv.y' : guc > .1 ? 'max(0., position.y) * .12' : '1.'}; transformed.x += sin(uZ * 1.7 + f) * ${guc.toFixed(3)} * k; transformed.z += cos(uZ * 1.3 + f * 1.3) * ${(guc * .7).toFixed(3)} * k; }`);
    if (ot) s.vertexShader = s.vertexShader.replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz);');
    s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (dot(vViewPosition, vViewPosition) < 5.) discard;').replace('#include <normal_fragment_begin>', ot ? '#include <normal_fragment_begin>\nnormal = normalize(vNormal);' : '#include <normal_fragment_begin>').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\n reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.35, 1.25, .5) * directionalLights[0].color * .22 * pow(max(0., dot(-geometryViewDir, directionalLights[0].direction)), 3.);\n#endif`); };
  m.customProgramCacheKey = () => 'yaprak' + guc + ot; return m;
}
const kart = (g: { p: number[]; n: number[]; u: number[]; i: number[] }, c: THREE.Vector3, e: THREE.Vector3, f: THREE.Vector3, n: THREE.Vector3, uv: [number, number, number, number]) => { const k = g.p.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.p.push(c.x + e.x * a + f.x * b, c.y + e.y * a + f.y * b, c.z + e.z * a + f.z * b); g.n.push(n.x, n.y, n.z); g.u.push(a < 0 ? uv[0] : uv[2], b < 0 ? uv[1] : uv[3]); } g.i.push(k, k + 1, k + 2, k, k + 2, k + 3); };
const bos = () => ({ p: [] as number[], n: [] as number[], u: [] as number[], i: [] as number[] }), geo = (g: ReturnType<typeof bos>) => { const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(g.n, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(g.u, 2)); o.setIndex(g.i); return o; };
const dort = (i: number): [number, number, number, number] => { const a = i % 2 * .5, b = .5 - Math.floor(i / 2) * .5; return [a + .004, b + .004, a + .496, b + .496]; }, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Çınar: dallanan gövde ve uçlarda yaprak yelpazeleri. Boyu 1 birim = 1 metre. */
function cinar(t: number, H: number, kartN: number) {
  const r = zar(t * 977 + 3), gv = bos(), yp = bos(), uc: [THREE.Vector3, number][] = [];
  const boru = (a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, v0: number) => { const n = r0 > .1 ? 9 : 5, d = b.clone().sub(a).normalize(), x = V(1, 0, 0).cross(d).lengthSq() > .1 ? V(1, 0, 0) : V(0, 0, 1), e = x.cross(d).normalize(), f = d.clone().cross(e), k = gv.p.length / 3; for (const [c, q, v] of [[a, r0, v0], [b, r1, v0 + a.distanceTo(b) / 2]] as const) for (let i = 0; i <= n; i++) { const w = i / n * 6.283, o = e.clone().multiplyScalar(Math.cos(w)).addScaledVector(f, Math.sin(w)); gv.p.push(c.x + o.x * q, c.y + o.y * q, c.z + o.z * q); gv.n.push(o.x, o.y, o.z); gv.u.push(i / n * Math.max(1, Math.round(q * 6)), v); } for (let i = 0; i < n; i++) { const p = k + i; gv.i.push(p, p + n + 1, p + n + 2, p, p + n + 2, p + 1); } };
  const dal = (a: THREE.Vector3, d: THREE.Vector3, L: number, R: number, der: number) => { let p = a; const n = der ? 2 : 4; for (let i = 0; i < n; i++) { const y = d.clone().add(V((r() - .5) * .35, .06, (r() - .5) * .35)).normalize(), q = p.clone().addScaledVector(y, L / n); boru(p, q, R * (1 - i / n * .35), R * (1 - (i + 1) / n * .35), i); p = q; d = y; if (der < 2 && i >= (der ? 0 : 1)) { const say = der ? 1 : 2; for (let s = 0; s < say; s++) { const w = r() * 6.283; dal(p, V(Math.cos(w), .35 + r() * .5, Math.sin(w)).normalize(), L * (der ? .62 : .6) * (.75 + r() * .5), R * (der ? .5 : .42), der + 1); } } } uc.push([p, L]); };
  dal(V(0, -.2, 0), V((r() - .5) * .15, 1, (r() - .5) * .15).normalize(), H * .62, H * .027 + .05, 0);
  const orta = uc.reduce((a, [p]) => a.add(p), V(0, 0, 0)).divideScalar(uc.length); for (const [p, L] of uc) for (let i = 0; i < kartN; i++) { const c = p.clone().add(V(r() - .5, (r() - .5) * .8, r() - .5).multiplyScalar(Math.max(1.5, L * .95))), b = .68 + r() * .5, n = c.clone().sub(orta).normalize().add(V(0, .55, 0)).normalize(), e = V(r() - .5, r() - .5, r() - .5).cross(n).normalize(), f = n.clone().cross(e).add(V(0, (r() - .5) * .6, 0)).normalize(); kart(yp, c, e.multiplyScalar(b), f.multiplyScalar(b), n, dort(Math.floor(r() * 4))); }
  return [geo(gv), geo(yp)] as const;
}
/** Çalı: yerden kabaran sarmaşık öbeği. */
function cali(t: number) { const r = zar(t * 71 + 9), g = bos(); for (let i = 0; i < 46; i++) { const a = r() * 6.283, h = r(), d = .95 * Math.sqrt(1 - h * h * .75) * (.55 + r() * .45), c = V(Math.cos(a) * d, h * 1.25 + .1, Math.sin(a) * d), n = V(c.x, .5 + h * .6, c.z).normalize(), e = V(-n.z, 0, n.x).normalize(), f = n.clone().cross(e).multiplyScalar(-1), b = .36 + r() * .2, q = (r() - .5) * .9; if (f.y < 0) f.multiplyScalar(-1); kart(g, c, e.clone().multiplyScalar(Math.cos(q) * b).addScaledVector(f, Math.sin(q) * b), f.clone().multiplyScalar(Math.cos(q) * b).addScaledVector(e, -Math.sin(q) * b), n, dort(i % 4)); } return geo(g); }
const otGeo = () => { const g = bos(); for (let i = 0; i < 3; i++) { const a = i * 1.05, e = V(Math.cos(a) * .42, 0, Math.sin(a) * .42), q = i * .25; kart(g, V(0, .4, 0), e, V(0, .4, 0), V(0, 1, 0), [q + .006, .01, q + .244, .99]); } return geo(g); };
const sarkanGeo = () => { const g = bos(); for (let i = 0; i < 2; i++) { const a = i * 1.57, q = i * .25; kart(g, V(0, -.5, 0), V(Math.cos(a) * .17, 0, Math.sin(a) * .17), V(0, .5, 0), V(Math.sin(a), .2, Math.cos(a)).normalize(), [q + .004, .01, q + .246, .99]); } return geo(g); };

export async function bitkiHazirla(lm: THREE.LoadingManager, M: Record<string, THREE.Material>, an: number) {
  const L = new THREE.TextureLoader(lm), al = async (y: string, renk: boolean, tek = true) => { const t = await doku(L, `./gercek/doku/${y}.webp`); if (renk) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = an; if (tek) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }, cift = async (y: string, tek = true) => Promise.all([al(y + '_renk', true, tek), al(y + '_normal', false, tek)]);
  const [dv, kr, sk, cn, ot, kb, eg, ig, cg, bp] = await Promise.all([cift('sarmasik_duvar'), cift('sarmasik_kart', false), cift('sarkan', false), cift('cinar', false), cift('ot', false), cift('tree_bark_03'), new GLTFLoader(lm).loadAsync('./gercek/esya/egrelti.glb'), al('igne_renk', true, false), new GLTFLoader(lm).loadAsync('./gercek/esya/igne.glb'), bobYukle(lm)]); YAP = { map: dv[0], nor: dv[1] };
  M.ivykart = yaprakMat(kr[0], kr[1], .02); M.sarkan = yaprakMat(sk[0], sk[1], .07); M.cinar = yaprakMat(cn[0], cn[1], .12); M.otu = yaprakMat(ot[0], ot[1], .16, true); M.kabuk = new THREE.MeshStandardMaterial({ map: kb[0], normalMap: kb[1], roughness: .9 });
  { const d = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1); d.needsUpdate = true; M.igne = yaprakMat(ig, d, .05); cg.scene.traverse(o => { if (o instanceof THREE.Mesh) CAM.y = o.geometry; }); const g = CAM.g = bp.get('camgovde')!, p = g.attributes.position, u = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { u[i * 2] = (p.getX(i) + p.getZ(i)) * 2; u[i * 2 + 1] = p.getY(i) / 2; } g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); for (const a of ['color', 'mr']) g.deleteAttribute(a); }
  const e: THREE.BufferGeometry[] = []; let em: THREE.MeshStandardMaterial | null = null; eg.scene.updateMatrixWorld(true); eg.scene.traverse(o => { if (o instanceof THREE.Mesh) { const g = (o.geometry as THREE.BufferGeometry).clone().applyMatrix4(new THREE.Matrix4().makeScale(o.matrixWorld.elements[0], o.matrixWorld.elements[5], o.matrixWorld.elements[10])); g.computeBoundingBox(); e.push(g); em = o.material as THREE.MeshStandardMaterial; } }); M.egrelti = Object.assign(em!, { alphaTest: .4, transparent: false, side: THREE.DoubleSide, depthWrite: true }); return e;
}

/** Uludağ göknarı: Bob'un ağacı, iğneleri kart. */ const CAM = {} as { g: THREE.BufferGeometry; y: THREE.BufferGeometry };
type Parca = { g: THREE.BufferGeometry; m: THREE.Material; golge: boolean; uzak: number; yansi: boolean };
/** Bitkileri 64 metrelik karelere böler; uzak kare çizilmez. */
export class Bitkiler {
  private T: Record<string, Parca> = {}; private k = new Map<string, { M: THREE.Matrix4[]; c: THREE.Color[] }>(); private tum: { o: THREE.InstancedMesh; x: number; z: number; r: number; u: number; g: THREE.Object3D | null }[] = []; /** Gövdeler: içinden geçilmez. */ govde: { x: number; z: number; r: number }[] = [];
  constructor(private M: Record<string, THREE.Material>, egrelti: THREE.BufferGeometry[], private az: boolean) {
    const ek = (ad: string, g: THREE.BufferGeometry, m: string, golge: boolean, uzak: number, yansi = false) => { this.T[ad] = { g, m: M[m], golge, uzak: az ? uzak * .6 : uzak, yansi }; };
    for (let i = 0; i < 3; i++) { const [a, b] = cinar(i, 11 + i * 2, az ? 9 : 15); ek('agac' + i, a, 'kabuk', true, 230, true); ek('agac' + i + 'y', b, 'cinar', true, 230, true); } { const [a, b] = cinar(9, 4.6, 8); ek('fidan', a, 'kabuk', true, 90); ek('fidany', b, 'cinar', true, 90); }
    ek('agac3', CAM.g, 'kabuk', true, 230, true); ek('agac3y', CAM.y, 'igne', true, 230, true);
    ek('cali0', cali(1), 'ivykart', true, 130, true); ek('cali1', cali(2), 'ivykart', true, 130, true); ek('ot', otGeo(), 'otu', false, 62); ek('sarkan', sarkanGeo(), 'sarkan', true, 120, true); const kg = bos(); kart(kg, V(0, 0, 0), V(.5, 0, 0), V(0, .5, 0), V(0, 0, 1), [0, 0, 1, 1]); for (let i = 0; i < 4; i++) { const g = bos(); kart(g, V(0, 0, .0), V(.5, 0, 0), V(0, .5, 0), V(0, .25, .97), dort(i)); ek('kart' + i, geo(g), 'ivykart', true, 85); } egrelti.slice(0, 3).forEach((g, i) => ek('egrelti' + i, g, 'egrelti', false, 60));
  }
  koy(ad: string, m: THREE.Matrix4, c?: THREE.Color) { const a = `${ad}|${Math.floor(m.elements[12] / 64)}|${Math.floor(m.elements[14] / 64)}`; let k = this.k.get(a); if (!k) this.k.set(a, k = { M: [], c: [] }); k.M.push(m); k.c.push(c ?? BEYAZ); }
  /** Ağaç dikilmeyecek yerler [x, s, yarıçap]. */ bosalt: [number, number, number][] = [[-296, -6, 8], [-1052, -640, 8], [-990, -872, 32], [-1104, -399, 10], [-1052, -300, 9], [-1062, -300, 10], [-1072, -300, 7]];
  agac(i: number, x: number, z: number, b: number, a: number, c: THREE.Color) { if (Math.hypot(x - 325, z + 394) < 17 || Math.hypot(x - KULE[0], z + KULE[1]) < 13 || Math.hypot(x - 312, z + 380) < 9 || x < -236 && rayda(x, -z) || this.bosalt.some(b => Math.hypot(b[0] - x, b[1] + z) < b[2])) return; const Y = yukseklik(x, z), se = Math.abs(Math.sin(x * 12.9 + z * 78.2) * 43758.5) % 1; if (se < (Y > 3 ? .5 : .13)) { i = 3; c = new THREE.Color().setHSL(.31, .45, .1 + (se * 7 % 1) * .07); } const m = yerM(x, Y, z, a, b); this.koy('agac' + i, m); this.koy('agac' + i + 'y', m, c); if (yurunur(x, z)) this.govde.push({ x, z, r: .34 * b }); }
  kur(scene: THREE.Scene) { for (const [a, k] of this.k) scene.add(this.kurTek(a.slice(0, a.indexOf('|')), k).o); this.k.clear(); }
  /** Bir kareye ait bitkiler: önce toplanır, sonra kareyle birlikte kurulur ve silinir. */
  *kareKur(g: THREE.Object3D) { const T = new Map<string, { M: THREE.Matrix4[]; c: THREE.Color[] }>(); for (const [a, k] of this.k) { const ad = a.slice(0, a.indexOf('|')), t = T.get(ad); if (t) { for (const m of k.M) t.M.push(m); for (const c of k.c) t.c.push(c); } else T.set(ad, k); } this.k.clear(); yield; for (const [ad, k] of T) { const q = this.kurTek(ad, k); g.add(q.o); q.g = g; yield; } }
  kareSil(g: THREE.Object3D) { this.tum = this.tum.filter(q => q.g !== g); }
  private kurTek(ad: string, k: { M: THREE.Matrix4[]; c: THREE.Color[] }) { const t = this.T[ad], o = new THREE.InstancedMesh(t.g, t.m, k.M.length); k.M.forEach((m, i) => { o.setMatrixAt(i, m); o.setColorAt(i, k.c[i]); }); o.castShadow = t.golge && !(this.az && ad.startsWith('kart')); o.receiveShadow = true; o.computeBoundingSphere(); o.name = 'bitki'; if (!t.yansi) o.layers.set(1); const q = { o, x: o.boundingSphere!.center.x, z: o.boundingSphere!.center.z, r: o.boundingSphere!.radius, u: t.uzak, g: null as THREE.Object3D | null }; this.tum.push(q); return q; }
  kare(x0: number, z0: number, B: number, C: Cephe[], hatlar: [number, number, number, number][], tel: (a: THREE.Vector3, b: THREE.Vector3) => void) { return dikKare(this, x0, z0, B, C, hatlar, tel, this.az); }
  /** Yavaş cihazda küçültülür: bitkiler daha yakında kesilir. */ pay = 1;
  adim(dt: number, x: number, z: number) { zaman.value += dt; for (const q of this.tum) q.o.visible = Math.hypot(q.x - x, q.z - z) - q.r < q.u * this.pay; }
}
/** Tramvay yoluna 2,6 metreden yakın mı? */
const rayda = (x: number, s: number) => { const p = HT.nokta(HT.rotada(x, s)); return Math.hypot(p[0] - x, p[1] - s) < 2.6; };
const BEYAZ = new THREE.Color('#fff'), E = new THREE.Euler(), QQ = new THREE.Quaternion(), yerM = (x: number, y: number, z: number, a: number, b: number, h = b, ex = 0, ez = 0) => new THREE.Matrix4().compose(V(x, y, z), QQ.setFromEuler(E.set(ex, a, ez)), V(b, h, b));

const yesil = (r: () => number) => (k = .25) => new THREE.Color().setHSL(.22 + r() * .09, .35 + r() * .25, .62 + r() * k);
/** Tek karenin bitkisi. Her adımda bırakır, kurulum karelere yayılır. */
function* dikKare(B: Bitkiler, x0: number, z0: number, B0: number, C: Cephe[], hatlar: [number, number, number, number][], tel: (a: THREE.Vector3, b: THREE.Vector3) => void, az: boolean): Generator {
  const r = zar(40 + Math.round(x0 * 7 + z0 * 131)), yes = yesil(r), sey = az ? .4 : 1;
  // 1. duvardaki sarmaşık kartları: gölgelendiricideki lekenin kenarını kabartır, pencereleri sarar
  const m3 = new THREE.Matrix4(), nY = V(0, 0, 0), T = V(0, 0, 0), Nn = V(0, 0, 0); for (const c of C) { yield; const n = c.L * c.H * 1.35 * sey; for (let i = 0; i < n; i++) { const a = r() * c.L, y = c.y + .15 + r() ** 1.15 * (c.H - .1), x = c.x + c.tx * a, z = c.z + c.tz * a, u = Math.abs(c.nx) >= Math.abs(c.nz) ? z : x, k = sarili(u, y, c.az ? .1 : 0); if (k < -.045 || (k > .12 && r() < .45)) continue;
      const b = .62 + r() * .62, e = (r() - .5) * .8, d = .07 + r() * .16; T.set(c.tx, 0, c.tz); Nn.set(c.nx, 0, c.nz); const g = Math.cos(e), q = Math.sin(e), t = T.clone().multiplyScalar(g).add(V(0, q, 0)).addScaledVector(Nn, (r() - .5) * .7).normalize(); nY.crossVectors(Nn, t).normalize().addScaledVector(Nn, -.12 - r() * .3).normalize(); const w = V(0, 0, 0).crossVectors(t, nY).normalize(); m3.makeBasis(t, nY, w).scale(V(b, b * (.9 + r() * .35), b)).setPosition(x + c.nx * d, y, z + c.nz * d); B.koy('kart' + Math.floor(r() * 4), m3.clone(), yes()); }
    // çatıdan ve balkondan sarkan dallar
    const s = c.L * .5 * sey; for (let i = 0; i < s; i++) { const a = r() * c.L, x = c.x + c.tx * a + c.nx * .28, z = c.z + c.tz * a + c.nz * .28; if (sarili(Math.abs(c.nx) >= Math.abs(c.nz) ? z : x, c.y + c.H, c.az ? .1 : 0) < -.06) continue; const h = Math.min(c.H * .8, 1.2 + r() * 3.6); B.koy('sarkan', yerM(x, c.y + c.H + .12 - (r() < .4 ? r() * c.H * .5 : 0), z, r() * 6.28, 1.3 + r() * .9, h), yes()); } }
  // 2. ot, eğrelti ve çalı: kenarda sık, yol ortasında çatlaktan çıkar
  const ad = az ? 3 : 2; const i0 = Math.round((x0 - X0) / Q), j0 = Math.round((-(z0 + B0) - S0) / Q), i1 = Math.min(NX, i0 + B0 / Q), j1 = Math.min(NS, j0 + B0 / Q); for (let i = Math.max(0, i0); i < i1; i += ad) { if (i % 16 < ad) yield; for (let j = Math.max(0, j0); j < j1; j += ad) {
    const x = X0 + (i + r() * ad) * Q, z = -(S0 + (j + r() * ad) * Q); if (binada(x, z)) continue; const ic = oyna[i * NS + j], t = zeminTuru(x, z), d = ic ? duvar(x, z) : disi(x, z); if (!ic && d > 14) continue; const g = gurultu.d[(mod(Math.floor(z / 34 * N), N) * N + mod(Math.floor(x / 34 * N), N)) * 4] / 255, ince = gurultu.d[(mod(Math.floor(z / 7 * N), N) * N + mod(Math.floor(x / 7 * N), N)) * 4 + 1] / 255;
    const p = ic ? (t === 3 ? .8 : .05 + Math.max(0, .55 - d * .22) + Math.max(0, g - .5) * 2.1 * (ince > .5 ? 1 : .2)) : .75; if (r() > p) continue; const y = yukseklik(x, z), b = ic ? (t === 3 || d > 2 ? .42 : .6) + r() * .4 : .8 + r() * .55; B.koy('ot', yerM(x, y - .03, z, r() * 6.28, b, b * (.7 + r() * .75), (r() - .5) * .2, (r() - .5) * .2), yes(.3));
    if (r() < (ic ? d < 1.6 ? .07 : .006 : .06)) B.koy('egrelti' + Math.floor(r() * 3), yerM(x, y - .02, z, r() * 6.28, 1 + r() * .9), yes()); if (!ic && d > .6 && r() < (d < 2.6 ? .5 : .05)) B.koy('cali' + Math.floor(r() * 2), yerM(x, y - .15, z, r() * 6.28, 1 + r() * .8, 1 + r() * 1.3), yes()); if (!ic && d > 2.5 && r() < .012) B.agac(Math.floor(r() * 3), x, z, .7 + r() * .55, r() * 6.28, yes()); if (ic && d > 1.3 && r() < .0035) { const m = yerM(x, y, z, r() * 6.28, .5 + r() * .6); B.koy('fidan', m); B.koy('fidany', m, yes()); } } }
  yield; ustten(B, tel, hatlar, az, r);
}
/** Bütün şehrin gövdeli ağaçları: yol bulma bunları bilmek zorunda, o yüzden baştan dikilir. */
export function dik(B: Bitkiler) {
  const r = zar(40), yes = yesil(r);
  // 3. bulvar çınarları: iki kaldırımda dizili
  for (const [p0, R, t] of MERKEZ.yol) { if (t === 'sokak') continue; const p = nokta(p0); let top = 6; for (let n = 0; n + 1 < p.length; n++) { const [ax, as] = p[n], [bx, bs] = p[n + 1], l = Math.hypot(bx - ax, bs - as), ux = (bx - ax) / l, us = (bs - as) / l; for (; top < l; top += (t === 'asfalt' ? 13 : 30) + r() * 9) for (const y of [-1, 1]) { if (r() < .25) continue; const q = R - 1.7, x = ax + ux * top - us * q * y, s = as + us * top + ux * q * y; if (!yurunur(x, -s) || duvar(x, -s) < .9 || t !== 'asfalt' && duvar(x, -s) < 2.2) continue; B.agac(Math.floor(r() * 3), x, -s, .72 + r() * .42, r() * 6.28, yes()); } top -= l; } }
  for (let i = 0; i < 46; i++) { const x = -205 + r() * 170, s = -520 + r() * 110; if (yurunur(x, -s) && duvar(x, -s) > 2 && zeminTuru(x, -s) === 3) B.agac(Math.floor(r() * 3), x, -s, .8 + r() * .5, r() * 6.28, yes()); }
}
/** Sokağı karşıdan karşıya geçen kablolar ve üstünden sarkan sarmaşık. Telleri çizen işlevi çağırana bırakır. */
function ustten(B: Bitkiler, tel: (a: THREE.Vector3, b: THREE.Vector3) => void, hatlar: [number, number, number, number][], az: boolean, r: () => number) { for (const [x, s, ux, us] of hatlar) { const uc = (y: number) => { for (let d = 1.5; d < 16; d += .4) { const X = x - us * d * y, S = s + ux * d * y; if (binada(X, -S)) return [X, S] as const; } return null; }, a = uc(1), b = uc(-1); if (!a || !b) continue; const h = 6.4 + r() * 3, h2 = h + (r() - .5) * 1.5, sk = .5 + r() * .8, n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / .55), nk = (t: number) => V(a[0] + (b[0] - a[0]) * t, h + (h2 - h) * t - Math.sin(t * Math.PI) * sk, -(a[1] + (b[1] - a[1]) * t)); let o = nk(0); for (let i = 1; i <= n; i++) { const p = nk(i / n); tel(o, p); if (r() < (az ? .5 : .9)) B.koy('sarkan', yerM(p.x, p.y + .12, p.z, r() * 6.28, 1 + r() * .7, .6 + r() * r() * 2.6)); if (r() < .5) B.koy('kart' + Math.floor(r() * 4), yerM(p.x, p.y, p.z, r() * 6.28, .7 + r() * .5, .8, (r() - .5) * .6)); o = p; } } }
