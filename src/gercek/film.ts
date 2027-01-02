// Wan 2.2 ile yazıdan üretilen kısa videolar: bölüm başındaki ara sahne ve Kent Meydanı'ndaki çalışan ekran. Video açılmazsa oyun beklemeden sürer.
import * as THREE from 'three';
const YOL = './gercek/film/';
/** Ara sahne: [yatay dosya, dikey dosya]. Telefon dik tutulunca varsa dikey olan açılır. */
export const FILM = { acilis: ['acilis', ''], meydan: ['meydan', ''], baskin: ['baskin', 'suru'] } as const;
export type FilmAd = keyof typeof FILM;
const gorulen = new Set<FilmAd>(); let bitir: (() => void) | null = null;
/** Aynı ara sahne sayfa açıkken bir kez gösterilir. */
export const filmVar = (ad: FilmAd) => !gorulen.has(ad);
export const filmGec = () => bitir?.();
export function filmOynat(ad: FilmAd, baslik: string) {
  gorulen.add(ad); const kutu = document.getElementById('film')!, v = kutu.querySelector('video')!, [yatay, dik] = FILM[ad]; kutu.querySelector('b')!.textContent = baslik;
  return new Promise<void>(son => {
    let acildi = false; const sure = setTimeout(() => { if (!acildi) bitir?.(); }, 4000);
    bitir = () => { bitir = null; clearTimeout(sure); v.onended = v.onerror = v.onplaying = null; v.pause(); v.removeAttribute('src'); v.load(); kutu.hidden = true; kutu.classList.remove('on'); son(); };
    v.onplaying = () => { acildi = true; kutu.classList.add('on'); }; v.onended = v.onerror = () => bitir?.(); kutu.hidden = false; v.src = YOL + (dik && innerHeight > innerWidth ? dik : yatay) + '.mp4'; v.play().catch(() => bitir?.());
  });
}
function halka() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!, g = x.createRadialGradient(32, 26, 2, 32, 32, 31); g.addColorStop(0, '#fff'); g.addColorStop(.5, '#555'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
/** Meydandaki ekran. Görüntü yalnız yakınken iner ve oynar; bozuk pikselleri, satırları ve parazitiyle çizilir. */
export class Ekran {
  readonly g = new THREE.Group(); private v: HTMLVideoElement | null = null; private u = { uF: { value: null as THREE.Texture | null }, uT: { value: 0 }, uA: { value: 0 } }; private isik: THREE.MeshBasicMaterial;
  constructor(scene: THREE.Scene, x: number, y: number, z: number, aci: number, private pil: boolean) {
    const g = this.g; g.position.set(x, y, z); g.rotation.y = aci; const pas = new THREE.MeshStandardMaterial({ color: '#4a3a30', roughness: .85, metalness: .4 }), kara = new THREE.MeshStandardMaterial({ color: '#15171a', roughness: .5, metalness: .5 });
    const kutu = (m: THREE.Material, a: number, b: number, c: number, w: number, h: number, d: number, e = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(a, b, c); o.rotation.z = e; o.castShadow = o.receiveShadow = true; g.add(o); };
    for (const a of [-2.6, 2.6]) { kutu(pas, a, 1.9, -.3, .26, 3.8, .26); kutu(pas, a, .1, -.3, .8, .2, .8); } kutu(pas, 0, 1.5, -.3, 5.2, .12, .12); kutu(pas, 0, 2.1, -.3, 5.5, .1, .1, .42);
    kutu(kara, 0, 5.4, -.25, 7.3, 4.2, .4); for (const s of [-1, 1]) { kutu(pas, s * 3.7, 5.4, -.12, .18, 4.4, .6); kutu(pas, 0, 5.4 + s * 2.15, -.12, 7.58, .18, .6); }
    const m = new THREE.ShaderMaterial({ uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...this.u }, fog: true, toneMapped: false,
      vertexShader: '#include <common>\n#include <fog_pars_vertex>\nvarying vec2 vUv; void main() { vUv = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}',
      fragmentShader: `#include <common>
#include <fog_pars_fragment>
uniform sampler2D uF; uniform float uT, uA; varying vec2 vUv; float h1(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() { vec2 u = vUv, hucre = floor(u * vec2(12., 7.)); float an = floor(uT * 12.), koy = step(.965, h1(vec2(an, 3.))); u.x += koy * (h1(vec2(floor(u.y * 24.), an)) - .5) * .09;
  vec3 c = texture2D(uF, u).rgb; c = pow(c, vec3(2.2)) * vec3(.92, 1., 1.12) * 1.5; float gr = h1(floor(vUv * vec2(320., 180.)) + an) ; c = mix(vec3(gr * .1), c, uA);
  vec2 led = fract(vUv * vec2(224., 128.)) - .5; float uzak = clamp(length(fwidth(vUv * vec2(224., 128.))) * .9, 0., 1.); c *= mix(smoothstep(.62, .2, length(led)) * 1.5, 1., uzak); c *= .9 + .1 * sin(vUv.y * 40. - uT * 5.);
  float oz = h1(hucre + 4.); if (oz > .955) c *= .03; else if (oz > .925) c *= vec3(.15, .5, 1.); else if (oz > .9) c *= step(.35, fract(uT * 1.7 + oz * 90.)) * .8 + .1; gl_FragColor = vec4(c, 1.);
#include <fog_fragment>
#include <colorspace_fragment>
}` }); m.uniforms.uF = this.u.uF; m.uniforms.uT = this.u.uT; m.uniforms.uA = this.u.uA;
    const ek = new THREE.Mesh(new THREE.PlaneGeometry(7.1, 4.06), m); ek.position.set(0, 5.4, -.02); g.add(ek); this.isik = new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, map: halka(), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); const yer = new THREE.Mesh(new THREE.PlaneGeometry(13, 11).rotateX(-Math.PI / 2), this.isik); yer.position.set(0, .05, 4.2); g.add(yer); g.visible = false; scene.add(g);
    const c = document.createElement('canvas'); c.width = c.height = 2; this.u.uF.value = new THREE.CanvasTexture(c);
  }
  adim(dt: number, x: number, z: number, oyunda: boolean) {
    const d = Math.hypot(x - this.g.position.x, z - this.g.position.z), yakin = d < (this.pil ? 55 : 95); this.g.visible = d < 210; if (!this.g.visible) return; this.u.uT.value = (this.u.uT.value + dt) % 600;
    if (yakin && oyunda && !this.v) { const v = this.v = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.preload = 'auto'; v.src = YOL + 'ekran.mp4'; v.onplaying = () => { if (this.u.uF.value instanceof THREE.VideoTexture) return; const t = new THREE.VideoTexture(v); t.generateMipmaps = false; this.u.uF.value = t; }; }
    if (this.v && !this.v.error) { if (yakin && oyunda) { if (this.v.paused) this.v.play().catch(() => {}); } else if (!this.v.paused) this.v.pause(); }
    const acik = this.u.uF.value instanceof THREE.VideoTexture ? 1 : 0; this.u.uA.value += (acik - this.u.uA.value) * Math.min(1, dt * 2); this.isik.color.setRGB(.42, .56, .72).multiplyScalar(this.u.uA.value * (.34 + .06 * Math.sin(this.u.uT.value * 9) + .04 * Math.sin(this.u.uT.value * 23)));
  }
}
