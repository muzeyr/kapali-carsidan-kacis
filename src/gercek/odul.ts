// Ödül sistemi: kombo puanı, üç güçten biri, kestane şekeri, Bursa koleksiyonu, rekor çizgisi.
import * as THREE from 'three';
import { KULE } from './alan';
import type { Dunya } from './gorev';

export type Guc = 'genis' | 'inis' | 'cevik' | 'sekme' | 'nefes' | 'kalkan' | 'cay' | 'cephane';
/** Her güç oynanışı değiştirir, yalnız sayı artırmaz. */
export const GUCLER: Record<Guc, [string, string]> = {
  genis: ['Uzun kol', 'Yarım metre daha uzağa vurursun.'], inis: ['Sert iniş', 'Zıplayıp üstüne indiğin zombi düşer.'], cevik: ['Çevik', 'Sıyrılmak nefes harcamaz, daha uzağa gider.'], sekme: ['Dolu şarjör', 'Her yeni görevde sekiz mermi alırsın.'],
  nefes: ['Uzun nefes', 'Koşarken iki kat geç yorulursun.'], kalkan: ['Kalkan', 'Her görevde ilk ısırık boşa gider.'], cay: ['Demli çay', 'Her sekiz zombide bir can dolar.'], cephane: ['Bol mermi', 'Üçlü kombo dört mermi kazandırır.'],
};
export const KOLEKSIYON = ['İpek kozası', 'İznik çinisi', 'Bursa şeftalisi', 'Teleferik', 'Kılıç kalkan', 'Kestane şekeri'] as const;
/** [x, s]: cadde kenarındaki gizli yerler. */
export const SAKLI: [number, number][] = [[-7.1, 37], [6.1, 57], [-7.1, 99], [6.1, 124], [-7.1, 207], [6.1, 250]];

const al = <T,>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem('bursa-' + k) ?? 'null') ?? d; } catch { return d; } }, koy = (k: string, v: unknown) => { try { localStorage.setItem('bursa-' + k, JSON.stringify(v)); } catch { /* gizli pencere */ } };
/** Oyuncunun kendi kaydı. Yalnız bu tarayıcıda durur. */
export const kayit = { bulunan: new Set(al<number[]>('koleksiyon', [])), puan: al('puan', 0), uzak: al('uzak', 0), deneme: al('deneme', 0) };
export const kaydet = () => { koy('koleksiyon', [...kayit.bulunan]); koy('puan', kayit.puan); koy('uzak', kayit.uzak); koy('deneme', kayit.deneme); };

const tuval = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; };
/** 6 parça yan yana, her biri 128 x 128, beyaz çizim. */
function simge(x: CanvasRenderingContext2D, i: number) {
  x.fillStyle = x.strokeStyle = '#fff'; x.lineWidth = 6; x.lineCap = x.lineJoin = 'round'; const el = (a: number, b: number, p: number, q: number, d = 0, dolu = false) => { x.beginPath(); x.ellipse(a, b, p, q, d, 0, 7); dolu ? x.fill() : x.stroke(); }, yol = (...n: number[]) => { x.beginPath(); for (let k = 0; k < n.length; k += 2) x.lineTo(n[k], n[k + 1]); };
  if (i === 0) { for (let k = 0; k < 5; k++) el(64, 60, 30 - k * 6, 46 - k * 3, .5); } else if (i === 1) { yol(64, 14, 107, 39, 107, 89, 64, 114, 21, 89, 21, 39); x.closePath(); x.stroke(); for (let k = 0; k < 6; k++) { const a = k * 1.047; el(64 + Math.cos(a) * 20, 64 + Math.sin(a) * 20, 14, 7, a, true); } el(64, 64, 6, 6, 0, true); }
  else if (i === 2) { el(64, 74, 38, 36); x.beginPath(); x.moveTo(64, 40); x.quadraticCurveTo(50, 76, 66, 106); x.stroke(); el(84, 28, 20, 9, -.5, true); } else if (i === 3) { yol(6, 38, 122, 14); x.stroke(); yol(64, 26, 64, 48); x.stroke(); x.beginPath(); x.roundRect(30, 48, 68, 56, 12); x.stroke(); yol(30, 76, 98, 76); x.stroke(); yol(64, 48, 64, 76); x.stroke(); }
  else if (i === 4) { el(50, 70, 34, 34); el(50, 70, 9, 9, 0, true); yol(44, 112, 114, 18); x.stroke(); yol(88, 30, 108, 46); x.stroke(); } else { x.beginPath(); x.moveTo(64, 16); x.bezierCurveTo(116, 50, 116, 104, 64, 106); x.bezierCurveTo(12, 104, 12, 50, 64, 16); x.fill(); x.globalCompositeOperation = 'destination-out'; x.fillRect(24, 82, 80, 7); x.globalCompositeOperation = 'source-over'; }
}
/** Menüdeki koleksiyon sırası: bulunmayanlar gölge olarak durur. */
export function koleksiyonCiz(kok: HTMLElement) {
  kok.replaceChildren(...KOLEKSIYON.map((ad, i) => { const [c, x] = tuval(128, 128); simge(x, i); const k = document.createElement('li'), v = kayit.bulunan.has(i), t = v ? ad : 'Henüz bulunmadı'; k.className = v ? 'var' : ''; k.title = t; c.setAttribute('role', 'img'); c.setAttribute('aria-label', t); k.append(c); return k; }));
  const s = document.createElement('li'); s.className = 'say'; s.textContent = `Koleksiyon ${kayit.bulunan.size}/6`; kok.prepend(s);
}
const kart = (x: CanvasRenderingContext2D, c: HTMLCanvasElement, en: number, boy: number, renk: string) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const g = new THREE.Group(), o = new THREE.Mesh(new THREE.BoxGeometry(en, boy, .05), new THREE.MeshStandardMaterial({ color: renk, roughness: .35 })), q = new THREE.Mesh(new THREE.PlaneGeometry(en * .92, boy * .92), new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#fff', emissiveIntensity: .7, roughness: .5 })); void x; q.position.z = .027; const a = q.clone(); a.rotation.y = Math.PI; a.position.z = -.027; g.add(o, q, a); return g; };
export const parcaModeli = (i: number) => { const [c, x] = tuval(128, 128); x.fillStyle = '#161616'; x.fillRect(0, 0, 128, 128); x.save(); x.translate(13, 13); x.scale(.8, .8); simge(x, i); x.restore(); return kart(x, c, .56, .56, '#f4f2ee'); };
export const sekerModeli = () => { const [c, x] = tuval(256, 160); x.fillStyle = '#c4161c'; x.fillRect(0, 0, 256, 160); x.strokeStyle = '#ffd98a'; x.lineWidth = 7; x.strokeRect(10, 10, 236, 140); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '800 40px Rubik, Arial'; x.fillText('KESTANE', 128, 74); x.fillText('ŞEKERİ', 128, 118); const g = kart(x, c, .62, .4, '#8f1014'); g.scale.z = 4; return g; };
/** Görev eşyaları: ilaç çantası, dişli, sigorta. */
export function esyaModeli(tur: 'ilac' | 'disli' | 'sigorta' | 'erzak') { const g = new THREE.Group(), m = (c: string, r = .5, me = 0, e = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: me, emissive: c, emissiveIntensity: e }), ek = (o: THREE.BufferGeometry, n: THREE.Material, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(o, n); q.position.set(x, y, z); q.castShadow = true; g.add(q); return q; };
  if (tur === 'ilac') { ek(new THREE.BoxGeometry(.56, .38, .2), m('#f1eee6', .55, 0, .12)); for (const z of [-.103, .103]) { ek(new THREE.BoxGeometry(.24, .08, .01), m('#c4161c', .5, 0, .5), 0, 0, z); ek(new THREE.BoxGeometry(.08, .24, .01), m('#c4161c', .5, 0, .5), 0, 0, z); } ek(new THREE.TorusGeometry(.09, .018, 6, 14, Math.PI), m('#3a3a3a'), 0, .19, 0); }
  else if (tur === 'erzak') { ek(new THREE.BoxGeometry(.5, .3, .34), m('#a87a48', .8, 0, .1)); ek(new THREE.BoxGeometry(.07, .31, .35), m('#d9cba6', .6, 0, .1)); for (const [x, c] of [[-.14, '#c4161c'], [.13, '#2f6a4a']] as const) { ek(new THREE.CylinderGeometry(.075, .075, .2, 16), m(c, .35, .3, .2), x, .24); ek(new THREE.CylinderGeometry(.077, .077, .02, 16), m('#c9ccce', .3, .8), x, .345); } }
  else if (tur === 'sigorta') { ek(new THREE.CylinderGeometry(.11, .11, .34, 18), m('#f4f0e2', .25, 0, .25)); for (const y of [-.2, .2]) ek(new THREE.CylinderGeometry(.125, .125, .09, 18), m('#c98a3a', .3, .8, .2), 0, y); ek(new THREE.BoxGeometry(.06, .2, .012), m('#c4161c', .5, 0, .6), 0, 0, .108); }
  else { const d = new THREE.Shape(); for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283, r = i % 4 < 2 ? .3 : .24; d.lineTo(Math.cos(a) * r, Math.sin(a) * r); } d.holes.push(new THREE.Path().absarc(0, 0, .09, 0, 6.283)); ek(new THREE.ExtrudeGeometry(d, { depth: .07, bevelEnabled: false }), m('#c9a04a', .35, .85, .15)); } return g; }
/** Yola çizilen rekor çizgisi. */
export function rekorCizgisi() { const [c, x] = tuval(1024, 96); for (let i = 0; i < 64; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#ffffffd0' : '#dc1818d0'; x.fillRect(i * 16, j * 14, 16, 14); } x.fillStyle = '#fffffff0'; x.font = '900 54px Rubik, Arial'; x.textAlign = 'center'; x.fillText('REKORUN', 512, 84); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(13, 1.22).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: .7, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.position.y = .022; m.visible = false; m.receiveShadow = true; return m; }
/** Görev yeniden başlarken oyuncunun duracağı yer. */
export const BASLANGIC: [number, number][] = [[-2.4, 8], [-2.4, 27], [-2.4, 68], [-2.4, 140], [-2.4, 200], [-2.4, 268], [300, 372], [262, 300], [232, 150], [250, -60], [-20, -446], [-110, -447], [-272, -560], [-402, -1118], [-404, -1100], [-948, -868], [-950, -850], [-1040, -330], [-1062, -300], [-985, -335], [-850, -300], [-434, -92], [-262, -110], [KULE[0] + 10, KULE[1] + 8], [KULE[0] + 10, KULE[1] + 8]];
export const kalanMetni = (g: { metin: string; toplam: number; kalan: (d: Dunya) => number }, d: Dunya) => { const k = g.kalan(d); return g.toplam > 1 ? `${g.metin}: ${g.toplam - k}/${g.toplam} tamamdı${k <= 3 ? `, yalnız ${k} kalmıştı` : ''}.` : `${g.metin}.`; };
