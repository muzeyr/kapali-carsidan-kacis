// Gerçekçi Cumhuriyet Caddesi denemesi. Asıl oyundan bağımsızdır: gercek.html
import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { N8AOPass } from 'n8ao';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { malzemeler } from './malzeme';
import { sokak, esyalar, BAS, SON, YOLLAR, GUNEY, KUZEY } from './sokak';
import { tramvay } from './tramvay';
import { insanlar, zombiAdim, zombiPoz, itme } from './insanlar';

import rubik from '@fontsource-variable/rubik/files/rubik-latin-wght-normal.woff2?inline';
import rubikEk from '@fontsource-variable/rubik/files/rubik-latin-ext-wght-normal.woff2?inline';

for (const [u, aralik] of [[rubik, 'U+0000-00FF,U+2000-206F'], [rubikEk, 'U+0100-02BA,U+1E00-1E9F']] as const) { const f = new FontFace('Rubik', `url(${u})`, { weight: '300 900', unicodeRange: aralik }); document.fonts.add(f); await f.load(); }
const $ = (i: string) => document.getElementById(i)!, test = new URLSearchParams(location.search).has('test'), dokunmatik = matchMedia('(pointer: coarse)').matches;
const r = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.08; r.info.autoReset = false; document.body.prepend(r.domElement);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(54, 1, .1, 1400); scene.fog = new THREE.Fog('#c3d0da', 45, 620);
const lm = new THREE.LoadingManager((): void => {}, (_u, n, t) => { ($('cubuk') as HTMLElement).style.transform = `scaleX(${n / Math.max(t, 60)})`; });

// ---- ışık: gökyüzünden yansıma + tek güneş
const GUNES = new THREE.Vector3(.56, .8, .5).normalize();
{ const hdr = await new HDRLoader(lm).loadAsync('./gercek/gok.hdr'), d = hdr.image.data as Uint16Array, tav = THREE.DataUtils.toHalfFloat(5); for (let i = 0; i < d.length; i++) if (d[i] > tav) d[i] = tav; // güneş diskini kırp, onu yönlü ışık veriyor
  hdr.mapping = THREE.EquirectangularReflectionMapping; const p = new THREE.PMREMGenerator(r); scene.environment = p.fromEquirectangular(hdr).texture; const don = Math.atan2(GUNES.z, GUNES.x) - (.5947 - .5) * Math.PI * 2; scene.environmentRotation.y = -don; scene.environmentIntensity = 1.25; hdr.dispose(); p.dispose();
  const t = await new THREE.TextureLoader(lm).loadAsync('./gercek/gok.webp'); t.colorSpace = THREE.SRGBColorSpace; const g = new THREE.Mesh(new THREE.SphereGeometry(1200, 48, 24, 0, Math.PI * 2, 0, Math.PI * 1100 / 2048), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, toneMapped: false, depthWrite: false })); g.rotation.y = Math.PI - don; g.renderOrder = -1; g.name = 'gok'; scene.add(g); }
const gunes = new THREE.DirectionalLight('#ffe4bd', 4.3); gunes.castShadow = true; gunes.shadow.mapSize.set(dokunmatik ? 2048 : 4096, 2048); gunes.shadow.bias = -.0004; gunes.shadow.normalBias = .04; Object.assign(gunes.shadow.camera, { left: -62, right: 62, top: 30, bottom: -30, near: 1, far: 170 }); scene.add(gunes, gunes.target);

const M = await malzemeler(r, lm), { es, engel } = sokak(scene, M); await esyalar(scene, es, lm);
const { oyuncu, Z, diz } = await insanlar(scene, lm, dokunmatik ? 12 : 20);
const tram = tramvay(); scene.add(tram); let tz = -70, tyon = 1, tbekle = 3;

// ---- görüntü hattı: sahne + köşe gölgesi (N8AO) + ton eşleme
const bes = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType })), ao = new N8AOPass(scene, cam, 4, 4), sade = new RenderPass(scene, cam); Object.assign(ao.configuration, { aoRadius: 1.1, distanceFalloff: 1, intensity: 2.6, halfRes: true, gammaCorrection: false, aoSamples: 12, denoiseSamples: 6, denoiseRadius: 10 });
const golgeli = (a: boolean) => { ao.enabled = a; sade.enabled = !a; }; bes.addPass(ao as unknown as RenderPass); bes.addPass(sade); bes.addPass(new OutputPass()); bes.addPass(new SMAAPass()); golgeli(!dokunmatik); let oran = Math.min(devicePixelRatio, dokunmatik ? 1.25 : 1.6);
const boy = () => { const w = innerWidth, h = innerHeight; r.setPixelRatio(oran); r.setSize(w, h); bes.setPixelRatio(oran); bes.setSize(w, h); cam.aspect = w / h; cam.fov = w < h ? 66 : 54; cam.updateProjectionMatrix(); }; addEventListener('resize', boy); boy();

// ---- girdi
const tus = new Set<string>(); let bak = Math.PI, egik = .1, jx = 0, jy = 0, kosD = false;
addEventListener('keydown', e => { tus.add(e.code); if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (e.code === 'KeyG') golgeli(!ao.enabled); if (e.code === 'KeyF') $('fps').hidden = !$('fps').hidden; if (e.code === 'Enter' && durum !== 'oyun' && $('kaynak').hidden && !$('giris').hidden && !(document.activeElement instanceof HTMLButtonElement)) basla(); }); addEventListener('keyup', e => tus.delete(e.code)); addEventListener('blur', () => tus.clear());
let sur: number | null = null, ox = 0, oy = 0, jid: number | null = null, jx0 = 0, jy0 = 0; const c = r.domElement;
c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); if (e.pointerType === 'touch' && e.clientX < innerWidth * .45) { jid = e.pointerId; jx0 = e.clientX; jy0 = e.clientY; } else { sur = e.pointerId; ox = e.clientX; oy = e.clientY; if (e.pointerType === 'mouse' && durum === 'oyun') { const p = c.requestPointerLock?.() as unknown as Promise<void> | undefined; p?.catch?.(() => {}); } } });
c.addEventListener('pointermove', e => { if (e.pointerId === jid) { jx = Math.max(-1, Math.min(1, (e.clientX - jx0) / 55)); jy = Math.max(-1, Math.min(1, (e.clientY - jy0) / 55)); return; } const kilit = document.pointerLockElement === c; if (!kilit && e.pointerId !== sur) return; const dx = kilit ? e.movementX : e.clientX - ox, dy = kilit ? e.movementY : e.clientY - oy; ox = e.clientX; oy = e.clientY; bak -= dx * .0032; egik = Math.max(-.35, Math.min(.75, egik + dy * .0024)); });
for (const t of ['pointerup', 'pointercancel'] as const) c.addEventListener(t, e => { if (e.pointerId === jid) { jid = null; jx = jy = 0; } if (e.pointerId === sur) sur = null; });
$('kos').addEventListener('pointerdown', () => { kosD = true; }); for (const t of ['pointerup', 'pointerleave', 'pointercancel']) $('kos').addEventListener(t, () => { kosD = false; });

// ---- ilerleme: caddenin silueti, yapılar gerçek sıralarında. Kırmızı kısım geçtiğin yer.
{ let y = 'M0 24', x = 0; const ev = (b: number, h: number, cati = false) => { y += cati ? `V${24 - h}l${b / 2}-4 ${b / 2} 4V24` : `V${24 - h}h${b}V24`; x += b; }, bos = (b: number) => { y += `h${b}`; x += b; }, cami = (b: number) => { y += `V12h3a${b / 2 - 4} ${b / 2 - 4} 0 0 1 ${b - 8} 0h1V3l1.3-3 1.3 3v9h1.4V24`; x += b; };
  bos(3); cami(20); bos(4); for (const [b, h, c] of [[10, 9, 1], [9, 13, 0], [11, 10, 1], [10, 14, 0]] as const) ev(b, h, !!c); bos(5); for (let i = 0; i < 4; i++) ev(17, 16); bos(3); cami(16); bos(4); while (x < 262) ev(9 + x % 4, 8 + x * 7 % 9, x % 2 > .9); y += `H270V6h8v7h-6.5V24H280V25.5H0z`;
  $('siluet').innerHTML = `<defs><clipPath id="gec"><rect id="dolu" width="0" height="26"/></clipPath></defs><path d="${y}" fill="#ffffff4d"/><path d="${y}" fill="#dc1818" clip-path="url(#gec)"/>`; }

// ---- oyun
let durum: 'menu' | 'oyun' | 'son' = 'menu', px = -2.4, pz = -BAS, yonu = Math.PI, hiz = 0, sure = 0, nefes = 1, yorgun = false; const P = new THREE.Vector3(), K = new THREE.Vector3(), H = new THREE.Vector3();
function basla() { px = -2.4; pz = -BAS - 2; yonu = bak = Math.PI; egik = .1; hiz = 0; sure = 0; nefes = 1; diz(); durum = 'oyun'; $('perde').hidden = true; $('hud').hidden = false; $('kos').hidden = !dokunmatik; }
function bitir(kazandi: boolean) { durum = 'son'; document.exitPointerLock?.(); $('baslik').textContent = kazandi ? 'Durağa vardın' : 'Yakalandın'; $('alt').textContent = kazandi ? `${Math.round(sure)} saniyede caddeyi geçtin.` : `${Math.round(-pz - BAS)} metre gidebildin. Koşarken daha uzaktan duyarlar, yanlarından yavaş geç.`; $('basla').textContent = 'Yeniden dene'; $('perde').hidden = false; $('hud').hidden = true; $('kos').hidden = true; }
$('basla').addEventListener('click', basla); $('ac').addEventListener('click', () => { $('kaynak').hidden = false; }); $('kapat').addEventListener('click', () => { $('kaynak').hidden = true; });
function adim(dt: number) {
  const v = (a: string, b: string) => Number(tus.has(a) || tus.has(b)), ix = v('KeyD', 'ArrowRight') - v('KeyA', 'ArrowLeft') + jx, iy = v('KeyW', 'ArrowUp') - v('KeyS', 'ArrowDown') - jy, n = Math.min(1, Math.hypot(ix, iy)), ist = (tus.has('ShiftLeft') || tus.has('ShiftRight') || kosD) && !yorgun;
  if (durum === 'oyun') {
    sure += dt; const hh = n > .1 ? (ist ? 4.7 : 1.75) * n : 0; hiz += (hh - hiz) * Math.min(1, dt * 8); nefes = Math.max(0, Math.min(1, nefes + (ist && n > .1 ? -dt / 7 : dt / 5))); if (!nefes) yorgun = true; if (nefes > .35) yorgun = false;
    if (n > .1) { const g = bak + Math.atan2(-ix, iy); let f = g - yonu; f = Math.atan2(Math.sin(f), Math.cos(f)); yonu += f * Math.min(1, dt * 11); } px += Math.sin(yonu) * hiz * dt; pz += Math.cos(yonu) * hiz * dt; [px, pz] = itme(px, pz, .3, engel); pz = Math.min(-BAS, pz);
    if (Math.abs(px) < 1.45 && Math.abs(pz - tz) < 5.1) px = px < 0 ? -1.45 : 1.45; if (-pz > SON - 4) bitir(true);
  }
  oyuncu.oyna(hiz < .25 ? 'dur' : hiz < 2.5 ? 'yuru' : 'kos', hiz);
  let yakala = false; for (const q of Z) if (zombiAdim(q, Z, engel, durum === 'oyun' ? px : 999, pz, hiz > 2.5 ? 1 : 0, dt) && durum === 'oyun') yakala = true; if (yakala) bitir(false);
  for (const q of Z) if (Math.abs(q.x) < 1.5 && Math.abs(q.z - tz) < 5.2) q.x = q.x < 0 ? -1.5 : 1.5;
  const on = Math.abs(px) < 1.7 && (pz - tz) * -tyon > 0 && Math.abs(pz - tz) < 11; if (tbekle > 0) tbekle -= dt; else if (!on) { tz -= tyon * 2.6 * dt; if (tz < -272) { tyon = -1; tbekle = 6; } if (tz > -12) { tyon = 1; tbekle = 6; } }
}
function kare(dt: number) {
  oyuncu.kok.position.set(px, 0, pz); oyuncu.kok.rotation.y = yonu; oyuncu.mik.update(dt); for (const q of Z) { const d = Math.abs(q.z - pz); q.i.kok.visible = d < 130; q.i.kok.traverse(o => { if (o instanceof THREE.Mesh) o.castShadow = d < 45; }); if (d < 130) { q.i.mik.update(dt); if (d < 55) zombiPoz(q); } } tram.position.set(0, .02, tz);
  if (durum === 'menu') { const t = performance.now() * .00004; P.set(-2.6, 1.5, -40); cam.position.set(1.9 + Math.sin(t) * .5, 1.55, -33.2); cam.lookAt(-1.3, 2.35, -60); }
  else { const w = innerWidth / innerHeight, yan = w > 1 ? .45 : .2; K.set(-Math.sin(bak) * Math.cos(egik), Math.sin(egik), -Math.cos(bak) * Math.cos(egik)); P.set(px - Math.cos(bak) * yan, 1.22, pz + Math.sin(bak) * yan); let u = 3.5; for (const [e, s] of [[P.x + K.x * u - (GUNEY - .35), 1], [KUZEY + .35 - P.x - K.x * u, -1]] as const) if (e > 0 && K.x * s > .01) u = Math.min(u, Math.max(.7, u - e / Math.abs(K.x))); cam.position.copy(P).addScaledVector(K, u); cam.position.y = Math.max(.25, cam.position.y); H.copy(P).addScaledVector(K, -4); cam.lookAt(H); }
  const mz = Math.round((durum === 'menu' ? -62 : pz - Math.cos(bak) * -38) / 4) * 4; gunes.target.position.set(0, 0, mz); gunes.position.set(0, 0, mz).addScaledVector(GUNES, 80); scene.getObjectByName('gok')!.position.set(cam.position.x, -4, cam.position.z);
  r.info.reset(); bes.render(dt);
  const s = -pz, y = [...YOLLAR.GUNEY_YOL, ...YOLLAR.KUZEY_YOL].filter(q => q[2] && Math.abs(q[0] - s) < 8)[0]; $('yer').textContent = y ? y[2] : 'Cumhuriyet Caddesi'; $('mesafe').textContent = `${Math.max(0, Math.round(SON - 4 - s))} m kaldı`; $('dolu').setAttribute('width', String(Math.max(0, Math.min(280, (s - BAS) / (SON - 4 - BAS) * 280)))); ($('nefes') as HTMLElement).style.transform = `scaleX(${nefes})`;
}
diz(); for (let i = 0; i < 20; i++) adim(.05); $('yukle').hidden = true; $('giris').hidden = false;
let once = performance.now(), yavas = 0, say = 0; let fn = 0, ft = once; const dongu = () => { const t = performance.now(), dt = Math.min(.05, (t - once) / 1000); once = t; fn++; if (t - ft > 1000) { $('fps').textContent = `${Math.round(fn * 1000 / (t - ft))} kare/sn · köşe gölgesi ${ao.enabled ? 'açık' : 'kapalı'} · ${oran.toFixed(2)}x`; fn = 0; ft = t; } adim(dt); kare(dt); if (++say > 40 && say < 400 && document.hasFocus()) { yavas = yavas * .95 + dt * .05; if (say % 90 === 0 && yavas > .026) { if (ao.enabled) golgeli(false); else if (oran > 1) { oran = Math.max(1, oran - .3); boy(); } } } };
if (!test) r.setAnimationLoop(dongu);
Object.assign(window, { gercek: { konum: () => [px, pz], adim, kare, basla, bilgi: () => r.info.render, tus, yer: (x: number, s: number, b = Math.PI, e = .1) => { px = x; pz = -s; yonu = bak = b; egik = e; }, kam: cam, bes, Z, ao, scene, tramvay: (s: number) => { tz = -s; } } });
