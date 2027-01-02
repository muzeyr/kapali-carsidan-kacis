// Yağmur sonrası akşam: ıslak zemin, yansıma, su birikintisi, yaprak, ayak izi, lamba ışığı.
import * as THREE from 'three';
import { zar } from './kit';
import { GUNEY, KUZEY } from './sokak';

const N = 256, BOY = 36; // gürültü dokusu 36 metrede bir tekrar eder
/** r: birikinti, g: büyük açık koyu leke, b: ince pürüz. Dikişsiz. */
function gurultu() {
  const r = zar(4242), kat = (n: number) => { const a = Float32Array.from({ length: n * n }, () => r()); return (x: number, y: number) => { const X = x * n, Y = y * n, i = Math.floor(X), j = Math.floor(Y), u = X - i, v = Y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), q = (p: number, o: number) => a[(o % n) * n + p % n]; return (q(i, j) * (1 - s) + q(i + 1, j) * s) * (1 - t) + (q(i, j + 1) * (1 - s) + q(i + 1, j + 1) * s) * t; }; };
  const A = [kat(11), kat(23), kat(47)], B = [kat(5), kat(13)], C = [kat(64), kat(128)], d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N, i = (y * N + x) * 4; d[i] = 255 * (A[0](u, v) * .6 + A[1](u, v) * .28 + A[2](u, v) * .12); d[i + 1] = 255 * (B[0](u, v) * .6 + B[1](u, v) * .4); d[i + 2] = 255 * (C[0](u, v) * .5 + C[1](u, v) * .5); d[i + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return { t, d };
}

/** Zemin gürültüsü; yağmur ve sis de okur. */
export const GURULTU = gurultu();
export class Hava {
  private g = GURULTU; private rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }); private sanal = new THREE.PerspectiveCamera(); private gizle: THREE.Object3D[] = [];
  private u = { uGur: { value: this.g.t as THREE.Texture }, uYan: { value: null as THREE.Texture | null }, uMat: { value: new THREE.Matrix4() }, uGuc: { value: 1 }, uIs: { value: 0 } };
  /** 0 kuruyan yer, 1 yağmur altında. */ islaklik(y: number) { this.u.uIs.value = y; }
  acik = true; /** Tepede su düzlemi yoktur, yansıma kapanır. */ tepe = 0; private iz: THREE.InstancedMesh; private izN = 0; private izT: number[] = []; private ucan: THREE.InstancedMesh; private uc: { p: THREE.Vector3; f: number; h: number }[] = []; private t = 0; private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private o = new THREE.Vector3();
  constructor(private scene: THREE.Scene, private M: Record<string, THREE.Material>, lambalar: [number, number][], agaclar: [number, number][], az: boolean) {
    for (const ad of ['doseme', 'parke']) this.islat(M[ad] as THREE.MeshStandardMaterial, ad === 'parke'); this.islat(M.zemin as THREE.MeshStandardMaterial, true, M.zemin.userData.u as Record<string, THREE.IUniform>); this.isik(M.yaprak as THREE.MeshStandardMaterial); this.u.uYan.value = this.rt.texture;
    const r = zar(808), yapMat = new THREE.MeshStandardMaterial({ map: yaprakTek(), alphaTest: .5, roughness: .55, side: THREE.DoubleSide }), dz = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), renk = ['#b9722a', '#8d4a1c', '#c99a3a', '#6d5a22', '#a3381a'].map(c => new THREE.Color(c));
    // yere düşen yapraklar: ağaç altı ve kaldırım kenarında kümeler
    const kume: [number, number, number, number][] = [...agaclar.map(([x, s]) => [x, s, 4.5, az ? 60 : 150] as [number, number, number, number])]; for (let i = 0; i < (az ? 26 : 60); i++) kume.push([r() < .5 ? KUZEY + .9 + r() * 1.5 : GUNEY - .9 - r() * 1.5, r() * 290, .5 + r() * 1.1, 8 + r() * 18 | 0]);
    const dilim = new Map<number, THREE.Matrix4[]>(); for (const [x, s, R, n] of kume) for (let i = 0; i < n; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * R * (.4 + .6 * r()), b = .07 + r() * .08, X = Math.max(KUZEY + .25, Math.min(GUNEY - .25, x + Math.cos(a) * d)), Z = -s + Math.sin(a) * d; this.m.compose(this.o.set(X, .014 + r() * .012, Z), this.q.setFromEuler(this.e.set((r() - .5) * .5, r() * 6.28, (r() - .5) * .5)), new THREE.Vector3(b, b, b)); const k = Math.round(Z / 50); dilim.set(k, [...dilim.get(k) ?? [], this.m.clone()]); }
    for (const L of dilim.values()) { const im = new THREE.InstancedMesh(dz, yapMat, L.length); L.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, renk[r() * 5 | 0]); }); im.receiveShadow = true; im.computeBoundingSphere(); im.name = 'yerde'; scene.add(im); }
    this.ucan = new THREE.InstancedMesh(dz, yapMat, 26); this.ucan.frustumCulled = false; for (let i = 0; i < 26; i++) { this.uc.push({ p: new THREE.Vector3((r() - .5) * 13, r() * 7, -r() * 30), f: r() * 6.28, h: .5 + r() * .6 }); this.ucan.setColorAt(i, renk[r() * 5 | 0]); } scene.add(this.ucan);
    // ayak izleri
    this.iz = new THREE.InstancedMesh(new THREE.PlaneGeometry(.13, .31).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: izDoku(), transparent: true, depthWrite: false, roughness: .25, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 48); this.iz.frustumCulled = false; this.m.makeScale(0, 0, 0); for (let i = 0; i < 48; i++) { this.iz.setMatrixAt(i, this.m); this.iz.setColorAt(i, renk[0]); this.izT.push(0); } scene.add(this.iz);
    void lambalar; this.gizle.push(this.iz); // kırk yıldır elektrik yok, lambalar sönük
  }
  /** Zemin kuralları: parke aralarında çok, plakta az su durur. */
  private islat(m: THREE.MeshStandardMaterial, parke: boolean, yer?: Record<string, THREE.IUniform>) {
    m.onBeforeCompile = s => { Object.assign(s.uniforms, this.u, yer ?? {}); if (yer) s.fragmentShader = KARISIM(s.fragmentShader);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vD; varying vec4 vY; uniform mat4 uMat;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 dP = modelMatrix * vec4(transformed, 1.); vD = dP.xyz; vY = uMat * dP;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vD; varying vec4 vY; uniform sampler2D uGur, uYan; uniform float uGuc, uIs; float dBir; vec3 dG;`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          dG = texture2D(uGur, vD.xz / ${BOY}.).rgb; float dIn = texture2D(uGur, vD.xz / 5.1).b; { vec3 yN = texture2D(uGur, vD.xz / 11.).rgb; float yM = smoothstep(.5, .62, yN.r * .6 + yN.g * .3 + (dIn - .5) * .5 + .05); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.085, .115, .035) * (.6 + dIn), yM * ${yer ? '.35' : '.75'}); } float ust = step(abs(normalize(cross(dFdx(vD), dFdy(vD))).y), 2.) * smoothstep(-.03, -.012, vD.y);
          dBir = smoothstep(${ESIK.toFixed(3)}, ${(ESIK + .035).toFixed(3)}, dG.r + uIs * .09 + (dIn - .5) * .05) * ust; diffuseColor.rgb *= mix(.5 + .5 * dG.g, .3, dBir) * (.86 + .28 * dIn); roughnessFactor = mix(clamp(roughnessFactor * ${yer ? '.95' : '.68'} + (dIn - .5) * .18, .2, 1.), ${yer ? '.42' : '.3'}, dBir); roughnessFactor *= 1. - .18 * uIs; diffuseColor.rgb *= 1. - .25 * uIs;`)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(mix(normal, normalize(vNormal), dBir * .97));')
        .replace('#include <opaque_fragment>', `outgoingLight = outgoingLight / (1. + max(0., max(outgoingLight.r, outgoingLight.b) - .9) * .9); { vec3 V = normalize(cameraPosition - vD); float F = .025 + .975 * pow(1. - clamp(V.y, 0., 1.), 5.); vec2 y = vY.xy / vY.w; vec2 k = (texture2D(uGur, vD.xz / 2.3).rb - .5); vec3 c = vec3(0.);
          if (uGuc > 0. && vD.y < .06 && y.x > 0. && y.x < 1.) { float a = mix(${parke ? '.035' : '.05'}, .0012, dBir), d = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453); y += k * mix(.02, .0025, dBir); for (int i = 0; i < 6; i++) c += min(texture2D(uYan, vec2(y.x + (d - .5) * a * .12, clamp(y.y + (float(i) + d - 3.) * a * .5, .002, .998))).rgb, vec3(2.5)); outgoingLight *= 1. - .4 * uIs * dBir; outgoingLight += c / 6. * (1. - .6 * uIs) * F * mix(${yer ? '.16' : parke ? '.34' : '.42'}, ${yer ? '.72' : '1.'}, dBir) * uGuc; } }
          #include <opaque_fragment>`); };
    m.customProgramCacheKey = () => 'islak' + parke + !!yer; m.needsUpdate = true;
  }
  /** Güneş yaprağın arkasındayken içinden sarı yeşil geçer. */
  private isik(m: THREE.MeshStandardMaterial) {
    m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\n reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.5, 1.35, .5) * directionalLights[0].color * .2 * pow(max(0., dot(-geometryViewDir, directionalLights[0].direction)), 3.);\n#endif`); }; m.customProgramCacheKey = () => 'yaprakisik'; m.needsUpdate = true;
  }
  boyut(w: number, h: number) { this.rt.setSize(Math.max(64, w * .45 | 0), Math.max(64, h * .45 | 0)); }
  /** Sahneyi yerin altından bir kez daha küçük boyda çizer. */
  yansit(r: THREE.WebGLRenderer, cam: THREE.PerspectiveCamera) {
    this.u.uGuc.value = this.acik && this.tepe < .6 ? 1 : 0; if (!this.u.uGuc.value) return; const v = this.sanal, yon = cam.getWorldDirection(this.o); v.position.set(cam.position.x, -cam.position.y, cam.position.z); v.up.set(0, 1, 0).applyQuaternion(cam.quaternion); v.up.y *= -1; v.lookAt(cam.position.x + yon.x, -cam.position.y - yon.y, cam.position.z + yon.z); v.far = 130; v.near = cam.near; v.projectionMatrix.copy(cam.projectionMatrix); v.updateMatrixWorld(); v.matrixWorldInverse.copy(v.matrixWorld).invert();
    this.u.uMat.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    const p = new THREE.Plane(new THREE.Vector3(0, 1, 0), -.03).applyMatrix4(v.matrixWorldInverse), P = v.projectionMatrix, c = new THREE.Vector4(p.normal.x, p.normal.y, p.normal.z, p.constant), q = new THREE.Vector4((Math.sign(c.x) + P.elements[8]) / P.elements[0], (Math.sign(c.y) + P.elements[9]) / P.elements[5], -1, (1 + P.elements[10]) / P.elements[14]); c.multiplyScalar(2 / c.dot(q)); P.elements[2] = c.x; P.elements[6] = c.y; P.elements[10] = c.z + 1; P.elements[14] = c.w;
    const gor: THREE.Object3D[] = []; for (const o of this.zemin()) if (o.visible) { o.visible = false; gor.push(o); } const g = r.shadowMap.autoUpdate, h = r.getRenderTarget(); r.shadowMap.autoUpdate = false; r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, v); r.setRenderTarget(h); r.shadowMap.autoUpdate = g; for (const o of gor) o.visible = true;
  }
  private zem: THREE.Object3D[] | null = null; private zemin() { if (!this.zem) { const S = new Set([this.M.doseme, this.M.parke, this.M.zemin, this.M.leke, this.M.kagit]); this.zem = [...this.gizle]; this.scene.traverse(o => { if (o instanceof THREE.Mesh && (S.has(o.material) || o.name === 'yerde')) this.zem!.push(o); }); } return this.zem; }
  /** Bu noktada su birikintisi var mı? Gölgelendiriciyle aynı dokuyu okur. */
  suda(x: number, z: number) { const f = (v: number) => ((Math.floor(v / BOY * N) % N) + N) % N; return this.g.d[(f(z) * N + f(x)) * 4] / 255 > ESIK + .01; }
  izBirak(x: number, z: number, yon: number, sol: boolean, guc: number, kan: boolean) { const i = this.izN++ % 48, c = Math.cos(yon), s = Math.sin(yon), y = sol ? .1 : -.1; this.m.compose(this.o.set(x + c * y, .02 + this.tepe, z - s * y), this.q.setFromEuler(this.e.set(0, yon + Math.PI, 0)), new THREE.Vector3(sol ? 1 : -1, 1, 1)); this.iz.setMatrixAt(i, this.m); this.iz.setColorAt(i, new THREE.Color(kan ? '#4a0a06' : '#0c0d0f').lerp(new THREE.Color('#77716a'), 1 - guc)); this.izT[i] = 1; this.iz.instanceMatrix.needsUpdate = true; this.iz.instanceColor!.needsUpdate = true; }
  adim(dt: number, x: number, z: number) { this.t += dt; this.uc.forEach((u, i) => { u.p.y -= u.h * dt; u.p.x += Math.sin(this.t * 1.3 + u.f) * .5 * dt - .25 * dt; u.p.z += Math.cos(this.t + u.f) * .35 * dt; if (u.p.y < this.tepe + .03 || Math.abs(u.p.z - z) > 30 || Math.abs(u.p.x - x) > 24) { u.p.set(x + Math.sin(u.f * 91 + this.t) * 14, this.tepe + 4 + (u.f % 1) * 4, z + Math.cos(u.f * 57 + this.t) * 18); } this.m.compose(u.p, this.q.setFromEuler(this.e.set(this.t * 2 + u.f, this.t * 1.4, u.f + this.t)), this.o.setScalar(.11)); this.ucan.setMatrixAt(i, this.m); }); this.ucan.instanceMatrix.needsUpdate = true; }
}
const ESIK = .575;
/** Zemin maskesi: R asfalt, G plak, B yeşil, kalanı yosunlu parke. */
const KARISIM = (f: string) => f.replace('#include <common>', '#include <common>\nuniform sampler2D uCr, uCn, uPr, uPn, uDr, uMs; uniform vec4 uAl; vec4 zK;')
  .replace('#include <map_fragment>', `{ vec3 gz = texture2D(uGur, vD.xz / 9.).rgb; vec2 mk = (vec2(vD.x, -vD.z) + (gz.rg - .5) * 2.6 - uAl.xy) / uAl.zw; vec4 mm = texture2D(uMs, mk); vec2 p = vD.xz; float kat = texture2D(uGur, vD.zx / 31.).g;
    vec3 A = texture2D(map, p / 3.).rgb * .44, C = texture2D(uCr, p / 2.2).rgb * vec3(.34, .45, .19), P = texture2D(uPr, p / 1.9).rgb * .6, D = texture2D(uDr, p / 2.).rgb * .58; float yes = clamp(mm.b + smoothstep(.55, .75, gz.r * .55 + kat * .55) * .8, 0., 1.); yes = smoothstep(.35, .62, yes + (dot(C, vec3(.5)) - .2) * .8);
    zK = vec4(mm.r, mm.g, yes, max(0., 1. - mm.r - mm.g - mm.b)); float t = max(.001, mm.r + mm.g + zK.w); vec3 c = (A * mm.r + D * mm.g + P * zK.w) / t; c = t < .02 ? C : mix(c, C * (.75 + .5 * gz.b), yes); diffuseColor.rgb *= c; }`)
  .replace('#include <normal_fragment_maps>', `{ vec2 p = vD.xz; vec3 a = texture2D(normalMap, p / 3.).xyz, c = texture2D(uCn, p / 2.2).xyz, q = texture2D(uPn, p / 1.9).xyz; vec3 n = mix(mix(a, q, clamp(zK.w * 1.4, 0., 1.)), c, zK.b) * 2. - 1.; n.xy *= 1.1; vec3 g = normalize(vNormal); normal = normalize(mat3(viewMatrix) * vec3(n.x, 0., -n.y) + g * n.z); }\nnormal = normalize(mix(normal, normalize(vNormal), dBir * .97));`);
const tuval = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; }, doku = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
function yaprakTek() { const [c, x] = tuval(64, 64); x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.283, k = 21 + 9 * Math.cos(a * 5) * (Math.cos(a) > -.6 ? 1 : .3); x.lineTo(32 + Math.cos(a) * k, 32 + Math.sin(a) * k); } x.fill(); x.fillRect(4, 30.5, 14, 3); return doku(c); }
function izDoku() { const [c, x] = tuval(64, 152); x.fillStyle = '#ffffffc0'; x.beginPath(); x.ellipse(33, 46, 21, 42, .05, 0, 7); x.fill(); x.beginPath(); x.ellipse(31, 122, 16, 24, 0, 0, 7); x.fill(); x.globalCompositeOperation = 'destination-out'; for (let y = 10; y < 146; y += 11) x.fillRect(0, y, 64, 3.5); return doku(c); }
function isikDoku() { const [c, x] = tuval(128, 128), g = x.createRadialGradient(64, 64, 0, 64, 64, 63); g.addColorStop(0, '#ffffff'); g.addColorStop(.25, '#8a8a8a'); g.addColorStop(.6, '#242424'); g.addColorStop(1, '#000000'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return doku(c); }

/** Koşu bulanıklığı, hafif kenar karartma ve sıcak soğuk renk ayrımı. */
export const SonEtki = {
  name: 'SonEtki', uniforms: { tDiffuse: { value: null }, uHiz: { value: 0 }, uGuc: { value: 0 }, uIsin: { value: 1 }, uGun: { value: new THREE.Vector3() }, uPx: { value: new THREE.Vector2(1 / 1280, 1 / 720) } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uHiz, uGuc; uniform vec3 uGun; uniform vec2 uPx; varying vec2 vUv; void main() { vec2 o = vUv - vec2(.5, .46); float d = length(o * vec2(1.25, 1.)); vec4 c = texture2D(tDiffuse, vUv); { vec3 k = texture2D(tDiffuse, vUv + vec2(uPx.x, 0.)).rgb + texture2D(tDiffuse, vUv - vec2(uPx.x, 0.)).rgb + texture2D(tDiffuse, vUv + vec2(0., uPx.y)).rgb + texture2D(tDiffuse, vUv - vec2(0., uPx.y)).rgb; c.rgb = clamp(c.rgb + clamp((c.rgb - k * .25) * .42, -.06, .06), 0., 1.); }
    if (uGun.z > .02) { vec2 a = (uGun.xy - vUv) * .7 / 14.; float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453), g = 1.; vec3 h = vec3(0.); vec2 q = vUv + a * n; for (int i = 0; i < 14; i++) { q += a; vec3 s = texture2D(tDiffuse, clamp(q, .002, .998)).rgb; h += s * smoothstep(.62, .98, dot(s, vec3(.3, .59, .11))) * g; g *= .93; } c.rgb += h / 14. * vec3(1., .72, .42) * uGun.z * .55 * (1. - c.rgb * .6); }
    float k = uHiz * smoothstep(.3, .75, d) * .055; if (k > .0005) { for (int i = 1; i < 7; i++) c += texture2D(tDiffuse, vUv - o * k * float(i) * .34); c /= 7.; }
    float L = dot(c.rgb, vec3(.3, .59, .11)); c.rgb = mix(c.rgb, c.rgb * mix(vec3(.93, .98, 1.1), vec3(1.05, 1., .93), smoothstep(.1, .7, L)), .8); c.rgb *= 1. - .3 * smoothstep(.45, .95, d); c.rgb += (vec3(1., .62, .16) * .55 - c.rgb * .25) * smoothstep(.34, .8, d) * uGuc; gl_FragColor = c; }` };
