// Gerçekçi malzemeler: Poly Haven dokuları (CC0), tuvalde çizilen tabela, perde ve leke atlasları.
import * as THREE from 'three';
import { zar } from './kit';
import { doku as doku2 } from './yukle';
import { bitkiHazirla, sarmasik } from './bitki';
import { bobMalzeme } from './bob';
import { odaCizimi } from './oda';

const KOK = './gercek/';
export const TABELA = ['Koza Tuhafiye', 'Yeşil Havlu', 'Tophane Saatçisi', 'Son Durak Çay Ocağı', 'Kestane Şekeri Sarayı', 'Setbaşı Kitabevi', 'Emir Halı', 'Pideci Hayri Usta', 'Muradiye Müzik', 'Bakırcı Dede', 'Nazlı Gelinlik', 'Ördekli Kundura', 'Heykel Optik', 'İpek Yolu Kumaş', 'Cumalı Ev Yemekleri', 'Kardeşler Baharat', 'Gölge Kıraathanesi', 'Ayna Kuaför', 'İnegöl Mobilya', 'Karagöz Kukla', 'Cumalıkızık Köy Pazarı', 'Yıldırım Spor', 'Bıçakçı Remzi', 'Lale Çeyiz', 'Dönerci Kadir', 'Kuyumcu Altınel', 'Süt Helvacısı', 'Koza Han İpekçisi', 'Tahinli Pide Fırını', 'Terzi Nuri', 'Uludağ Kayak Evi', 'Ulu Çınar Otel'];
const ALT = ['düğme · fermuar · iplik', 'toptan perakende', 'tamir ve kordon', 'demli çay · tost', 'kutuda hediyelik', 'yeni ve ikinci el', 'el dokuma', 'cantık · pide · lahmacun', 'saz · gitar · tel', '1954', 'kına · nişan · nikâh', 'hakiki deri', 'gözlük · lens', 'ipek · keten · pamuk', 'günlük çıkar', 'aktar', 'okey · tavla', 'bay bayan', 'yatak odası · salon', 'gölge oyunu · hediyelik', 'reçel · erişte · tarhana', 'forma · krampon', 'el yapımı', 'nevresim · havlu', 'odun ateşinde', 'altın · gümüş', 'kaymaklı', 'eşarp · kravat', 'sabah taze', 'paça · fermuar', 'kiralık takım', '24 saat'];
const ZEMIN = ['#161616', '#f4f2ee', '#c4161c', '#161616', '#c4161c', '#f4f2ee', '#14532d', '#c4161c', '#161616', '#6b3b17', '#f4f2ee', '#161616', '#c4161c', '#f4f2ee', '#c4161c', '#40551f', '#161616', '#f4f2ee', '#c4161c', '#161616', '#f4f2ee', '#c4161c', '#161616', '#f4f2ee', '#c4161c', '#161616', '#f4f2ee', '#161616', '#f0b43c', '#161616', '#c4161c', '#161616'];
const YAZI = ['#f4f2ee', '#c4161c', '#f4f2ee', '#ff5a4f', '#f4f2ee', '#161616', '#f6e7b0', '#f4f2ee', '#f4f2ee', '#f4c27a', '#c4161c', '#e6c088', '#f4f2ee', '#161616', '#f4f2ee', '#f5e6b8', '#f4f2ee', '#161616', '#f4f2ee', '#ffcf3f', '#c4161c', '#f4f2ee', '#f4f2ee', '#8f1414', '#f4f2ee', '#e5b94e', '#c4161c', '#f4f2ee', '#3a1206', '#f4f2ee', '#f4f2ee', '#f4f2ee'];
const FONT = ['700 74px Georgia', '800 76px Arial', 'italic 700 74px Georgia', '900 66px Arial', 'italic 700 66px Georgia', '700 74px "Trebuchet MS"', '700 84px Georgia', '900 72px Arial', '800 76px Verdana', '700 80px Georgia', 'italic 400 84px "Snell Roundhand", "URW Chancery L", Georgia', '700 74px Georgia', '800 78px Arial', 'italic 700 74px Georgia', '800 68px Arial', '700 74px "Trebuchet MS"'];

const tuval = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; };
const doku = (c: HTMLCanvasElement, tekrar = false) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (tekrar) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

/** 2 sütun, 16 satır: her tabela 8'e 1. */
export const tabelaUV = (i: number): [number, number, number, number] => { const c = i % 2, r = (i >> 1) % 16; return [c / 2 + .001, 1 - (r + 1) / 16 + .001, (c + 1) / 2 - .001, 1 - r / 16 - .001]; };
function tabelalar() {
  const [c, x] = tuval(2048, 2048), r = zar(5);
  TABELA.forEach((ad, i) => {
    const X = i % 2 * 1024, Y = (i >> 1) * 128; x.save(); x.beginPath(); x.rect(X, Y, 1024, 128); x.clip(); x.fillStyle = ZEMIN[i]; x.fillRect(X, Y, 1024, 128);
    if (i % 3 === 0) { x.strokeStyle = YAZI[i]; x.lineWidth = 5; x.strokeRect(X + 9, Y + 9, 1006, 110); } if (i % 4 === 1) { x.fillStyle = YAZI[i]; x.fillRect(X, Y + 108, 1024, 20); }
    x.fillStyle = YAZI[i]; x.font = FONT[i % 16]; x.textBaseline = 'middle'; x.textAlign = 'center'; const buyuk = i % 3 !== 1, ys = buyuk ? ad.toLocaleUpperCase('tr') : ad; x.fillText(ys, X + 512, Y + 54, 940); x.font = '600 24px Arial'; x.globalAlpha = .85; if (i % 4 === 1) x.fillStyle = ZEMIN[i]; x.fillText(ALT[i], X + 512, Y + (i % 4 === 1 ? 119 : 104), 900); x.globalAlpha = 1;
    for (let k = 0; k < 26; k++) { const a = X + r() * 1024, g = x.createLinearGradient(0, Y, 0, Y + 128); g.addColorStop(0, `rgba(40,30,20,${r() * .3})`); g.addColorStop(1, 'rgba(40,30,20,0)'); x.fillStyle = g; x.fillRect(a, Y, 2 + r() * 14, 128); } x.restore();
  });
  return doku(c);
}
/** 4 x 4 pencere içi: tül, güneşlik, karanlık oda, stor. */
function pencereler() {
  const [c, x] = tuval(1024, 1024), r = zar(9);
  for (let i = 0; i < 16; i++) {
    const X = i % 4 * 256, Y = (i >> 2) * 256; x.save(); x.beginPath(); x.rect(X, Y, 256, 256); x.clip(); const g = x.createLinearGradient(0, Y, 0, Y + 256); g.addColorStop(0, '#0c0f12'); g.addColorStop(1, '#23211d'); x.fillStyle = g; x.fillRect(X, Y, 256, 256);
    x.fillStyle = '#38302699'; x.fillRect(X + r() * 150, Y + 150, 60 + r() * 60, 110);
    const perde = (x0: number, x1: number, renk: [number, number, number], a: number) => { for (let p = x0; p < x1; p += 2) { const k = .62 + .3 * Math.sin(p * .21 + Math.sin(p * .05 + i) * 2) + r() * .06; x.fillStyle = `rgba(${renk.map(v => v * k | 0)},${a})`; x.fillRect(X + p, Y, 2, 256); } };
    const t = i % 8; if (t < 3) perde(0, 256, [225, 222, 208], .86); else if (t === 3) { perde(0, 88, [205, 190, 160], .97); perde(182, 256, [205, 190, 160], .97); } else if (t === 4) { perde(0, 256, [215, 214, 205], .6); perde(0, 50, [140, 60, 46], 1); perde(206, 256, [140, 60, 46], 1); } else if (t === 5) { for (let y = 0; y < 90 + r() * 130; y += 7) { x.fillStyle = y % 14 ? '#b9b3a3' : '#8d8778'; x.fillRect(X, Y + y, 256, 6); } } else if (t === 6) { const h = 110 + r() * 110; x.fillStyle = '#c9bda0'; x.fillRect(X, Y, 256, h); x.fillStyle = '#7e7460'; x.fillRect(X, Y + h, 256, 5); }
    const k = x.createLinearGradient(0, Y, 0, Y + 70); k.addColorStop(0, '#000b'); k.addColorStop(1, '#0000'); x.fillStyle = k; x.fillRect(X, Y, 256, 70); x.restore();
  }
  return doku(c);
}
/** 2 x 2 leke: kir, kir, kan, su. */
function lekeler() {
  const [c, x] = tuval(1024, 1024), r = zar(21);
  const damla = (X: number, Y: number, n: number, R: number, ren: string, yay: number) => { for (let k = 0; k < n; k++) { const a = r() * 7, d = r() ** 1.7 * yay, s = R * (1 - d / yay * .8) * (.3 + r()); const px = X + Math.cos(a) * d, py = Y + Math.sin(a) * d, g = x.createRadialGradient(px, py, 0, px, py, s); g.addColorStop(0, ren); g.addColorStop(.7, ren); g.addColorStop(1, ren.slice(0, 7) + '00'); x.fillStyle = g; x.beginPath(); x.arc(px, py, s, 0, 7); x.fill(); } };
  damla(256, 256, 120, 90, '#2a261f12', 170); damla(768, 256, 200, 50, '#2f2a2014', 200); damla(256, 768, 34, 40, '#3a0705e0', 90); damla(256, 768, 110, 9, '#3a0705e0', 230); damla(768, 768, 60, 110, '#1e1b1618', 150);
  return doku(c);
}

/** Yaprak kümesi: ağaç ve saksı için saydam kart. */
function yapraklar() {
  const [c, x] = tuval(512, 512), r = zar(33); for (let i = 0; i < 150; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 205, X = 256 + Math.cos(a) * d, Y = 256 + Math.sin(a) * d, b = 20 + r() * 20, k = .55 + r() * .6; x.save(); x.translate(X, Y); x.rotate(a + r() * 1.6 - .8); x.fillStyle = `rgb(${88 * k | 0},${122 * k | 0},${48 * k | 0})`; x.beginPath(); x.moveTo(-b, 0); x.quadraticCurveTo(-b * .2, -b * .62, b, 0); x.quadraticCurveTo(-b * .2, b * .62, -b, 0); x.fill(); x.strokeStyle = `rgba(190,205,130,.35)`; x.lineWidth = 1.5; x.beginPath(); x.moveTo(-b, 0); x.lineTo(b, 0); x.stroke(); x.restore(); }
  return doku(c);
}

/** Yeşil Türbe'den esinlenen altıgen çini: firuze zemin, lacivert ve beyaz bezeme. Kendi çizimimiz. */
function cini() {
  const [c, x] = tuval(512, 512), r = zar(12), R = 64, h = R * Math.sqrt(3) / 2; x.fillStyle = '#e9efe9'; x.fillRect(0, 0, 512, 512);
  for (let j = -1; j < 6; j++) for (let i = -1; i < 7; i++) { const X = i * R * 1.5, Y = j * h * 2 + (i & 1 ? h : 0), k = .85 + r() * .3; x.fillStyle = `rgb(${14 * k | 0},${122 * k | 0},${120 * k | 0})`; x.beginPath(); for (let q = 0; q < 6; q++) x.lineTo(X + Math.cos(q * Math.PI / 3) * (R - 3), Y + Math.sin(q * Math.PI / 3) * (R - 3)); x.fill(); for (let q = 0; q < 6; q++) { x.save(); x.translate(X, Y); x.rotate(q * Math.PI / 3 + Math.PI / 6); x.fillStyle = '#122f6b'; x.beginPath(); x.ellipse(0, -25, 8, 19, 0, 0, 7); x.fill(); x.fillStyle = '#eef3ee'; x.beginPath(); x.ellipse(0, -24, 3, 11, 0, 0, 7); x.fill(); x.restore(); } x.fillStyle = '#d9a63a'; x.beginPath(); x.arc(X, Y, 7, 0, 7); x.fill(); }
  return doku(c, true);
}
/** Lamba direklerindeki flamalar: 4 Bursa simgesi. Sıra: Ulu Cami, Uludağ, koza, Karagöz. */
function flamalar() {
  const [c, x] = tuval(1024, 512), ad = ['ULU CAMİ', 'ULUDAĞ', 'İPEK', 'KARAGÖZ']; for (let i = 0; i < 4; i++) {
    const X = i * 256; x.save(); x.translate(X, 0); x.fillStyle = i % 2 ? '#161616' : '#dc1818'; x.fillRect(0, 0, 256, 512); x.fillStyle = i % 2 ? '#dc1818' : '#161616'; x.fillRect(0, 0, 256, 26); x.fillRect(0, 486, 256, 26); x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.lineWidth = 7; x.lineJoin = 'round';
    if (i === 0) { for (const [a, b, q] of [[60, 250, 26], [128, 236, 40], [196, 250, 26]]) { x.beginPath(); x.arc(a, b, q, Math.PI, 0); x.fill(); } x.fillRect(30, 256, 196, 54); for (const a of [22, 222]) { x.fillRect(a, 130, 12, 180); x.beginPath(); x.moveTo(a - 2, 132); x.lineTo(a + 6, 92); x.lineTo(a + 14, 132); x.fill(); } }
    else if (i === 1) { x.beginPath(); x.moveTo(14, 306); x.lineTo(84, 190); x.lineTo(118, 236); x.lineTo(158, 132); x.lineTo(242, 306); x.fill(); x.fillStyle = '#dc1818'; x.beginPath(); x.moveTo(158, 132); x.lineTo(184, 186); x.lineTo(166, 176); x.lineTo(152, 196); x.lineTo(137, 186); x.fill(); }
    else if (i === 2) { x.save(); x.translate(128, 210); x.rotate(.5); for (let q = 0; q < 6; q++) { x.beginPath(); x.ellipse(0, 0, 46 - q * 7, 84 - q * 3, 0, 0, 7); x.stroke(); } x.restore(); x.beginPath(); x.moveTo(168, 276); x.bezierCurveTo(220, 320, 60, 300, 90, 336); x.stroke(); }
    else karagoz(x, 128, 306, 1, 1);
    x.fillStyle = '#fff'; x.font = '800 40px Rubik, Arial'; x.textAlign = 'center'; x.fillText(ad[i], 128, 400, 224); x.font = '600 24px Rubik, Arial'; x.fillText('BURSA', 128, 440); x.restore();
  }
  return doku(c);
}
/** Gölge oyunu figürü; yön 1 sağa, -1 sola bakar. Ayakları (X, Y) noktasındadır. */
function karagoz(x: CanvasRenderingContext2D, X: number, Y: number, b: number, yon: number, hacivat = false) {
  x.save(); x.translate(X, Y); x.scale(b * yon, b); x.beginPath(); x.ellipse(0, -128, 23, 25, 0, 0, 7); x.fill(); // baş
  x.beginPath(); if (hacivat) { x.moveTo(-20, -142); x.lineTo(2, -206); x.lineTo(22, -142); } else { x.arc(-2, -146, 31, Math.PI, 0); x.lineTo(26, -138); x.lineTo(-32, -138); } x.fill(); x.beginPath(); if (hacivat) { x.moveTo(8, -118); x.lineTo(40, -92); x.lineTo(4, -102); } else { x.moveTo(0, -112); x.quadraticCurveTo(34, -112, 24, -90); x.quadraticCurveTo(0, -84, -8, -104); } x.fill(); x.beginPath(); x.moveTo(18, -134); x.lineTo(32, -124); x.lineTo(18, -118); x.fill();
  x.beginPath(); x.moveTo(-26, -104); x.lineTo(18, -104); x.lineTo(32, -42); x.lineTo(-36, -42); x.fill(); x.lineWidth = 13; x.lineCap = 'round'; x.beginPath(); x.moveTo(8, -90); x.lineTo(44, -74); x.lineTo(66, -100); x.stroke(); x.beginPath(); x.moveTo(-14, -42); x.lineTo(-20, -6); x.lineTo(0, -4); x.moveTo(16, -42); x.lineTo(20, -6); x.lineTo(40, -4); x.stroke(); x.restore();
}
function perde() {
  const [c, x] = tuval(1024, 640), g = x.createRadialGradient(512, 360, 60, 512, 340, 620); g.addColorStop(0, '#fff1c9'); g.addColorStop(.6, '#f2c67c'); g.addColorStop(1, '#a4602a'); x.fillStyle = g; x.fillRect(0, 0, 1024, 640);
  x.fillStyle = x.strokeStyle = '#1b1210'; karagoz(x, 350, 560, 1.9, 1); karagoz(x, 690, 560, 1.9, -1, true); x.fillStyle = '#7a1410'; x.fillRect(0, 568, 1024, 72); for (let i = 0; i < 17; i++) { x.beginPath(); x.arc(i * 64, 0, 40, 0, Math.PI); x.fill(); } x.fillStyle = '#ffe9b8'; x.font = '800 44px Rubik, Arial'; x.textAlign = 'center'; x.fillText('KARAGÖZ İLE HACİVAT', 512, 619); return doku(c);
}

/** Akşam ışığı yanan pencereler; pencereler() ile aynı yerleşim. */
function pencereIsigi() {
  const [c, x] = tuval(512, 512), r = zar(19); x.fillStyle = '#000'; x.fillRect(0, 0, 512, 512);
  for (const [i, ic, dis] of [[1, '#ffcf8a', '#a8662c'], [3, '#ffc070', '#7a4218'], [6, '#ffe2b0', '#b58246'], [10, '#ffb866', '#8a4a1a'], [12, '#cfe0ff', '#4a5c7c'], [13, '#ffd596', '#9a6430']] as const) {
    const X = i % 4 * 128, Y = (i >> 2) * 128; x.save(); x.beginPath(); x.rect(X, Y, 128, 128); x.clip(); const g = x.createRadialGradient(X + 64, Y + 30, 4, X + 64, Y + 50, 110); g.addColorStop(0, ic); g.addColorStop(1, dis); x.fillStyle = g; x.fillRect(X, Y, 128, 128); x.fillStyle = '#1a100aee';
    const k = i % 4; if (k === 1) { x.beginPath(); x.arc(X + 82, Y + 62, 11, 0, 7); x.fill(); x.beginPath(); x.ellipse(X + 82, Y + 112, 22, 40, 0, 0, 7); x.fill(); } else if (k === 2) { x.fillRect(X + 14, Y + 70, 44, 58); x.fillRect(X + 64, Y + 24, 3, 20); x.beginPath(); x.moveTo(X + 50, Y + 52); x.lineTo(X + 81, Y + 52); x.lineTo(X + 72, Y + 38); x.lineTo(X + 59, Y + 38); x.fill(); } else { x.fillRect(X + 20, Y + 96, 14, 32); for (let q = 0; q < 9; q++) { x.beginPath(); x.ellipse(X + 27 + (r() - .5) * 34, Y + 80 - r() * 34, 4, 15, (r() - .5) * 2, 0, 7); x.fill(); } }
    for (let p = 0; p < 128; p += 5) { x.fillStyle = `rgba(60,30,12,${.12 + .1 * Math.sin(p)})`; x.fillRect(X + p, Y, 2, 128); } x.restore();
  }
  return doku(c);
}

export async function malzemeler(r: THREE.WebGLRenderer, yon: THREE.LoadingManager) {
  const L = new THREE.TextureLoader(yon), an = Math.min(8, r.capabilities.getMaxAnisotropy());
  const al = async (y: string, renk: boolean) => { const t = await doku2(L, KOK + y); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = an; if (renk) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const M: Record<string, THREE.Material> = {};
  const pbr = async (ad: string, dosya: string, ek: THREE.MeshStandardMaterialParameters = {}) => { const [map, normalMap, arm] = await Promise.all([al(`doku/${dosya}_renk.webp`, true), al(`doku/${dosya}_normal.webp`, false), al(`doku/${dosya}_arm.webp`, false)]); M[ad] = new THREE.MeshStandardMaterial({ map, normalMap, aoMap: arm, roughnessMap: arm, metalnessMap: arm, metalness: 0, vertexColors: true, ...ek }); };
  await Promise.all([pbr('doseme', 'large_grey_tiles'), pbr('parke', 'square_cobblestone'), pbr('siva', 'painted_plaster_wall'), pbr('eskisiva', 'white_plaster_02'), pbr('mermer', 'marble_01', { envMapIntensity: .8 }), pbr('btb', 'rectangular_facade_tiles'), pbr('kepenk', 'painted_metal_shutter', { metalness: .5 }), pbr('paslikepenk', 'rusted_shutter', { metalness: .6 }), pbr('kiremit', 'clay_roof_tiles_02'), pbr('tugla', 'red_brick_03'), pbr('ahsap', 'wood_shutter'), pbr('tas', 'sandstone_blocks_08')]);
  const duz = (ad: string, o: THREE.MeshStandardMaterialParameters) => { M[ad] = new THREE.MeshStandardMaterial({ vertexColors: true, ...o }); };
  duz('pvc', { roughness: .42 }); duz('beton', { roughness: .92, map: (M.eskisiva as THREE.MeshStandardMaterial).map, normalMap: (M.eskisiva as THREE.MeshStandardMaterial).normalMap }); duz('demir', { roughness: .5, metalness: .65 }); duz('celik', { roughness: .38, metalness: .85, envMapIntensity: .8 }); duz('kursun', { roughness: .62, metalness: .12, envMapIntensity: .8 });
  duz('kumas', { roughness: .95, side: THREE.DoubleSide }); duz('tabela', { map: tabelalar(), roughness: .38 }); duz('cam', { map: pencereler(), roughness: .07, envMapIntensity: 1.1, emissive: '#fff', emissiveMap: pencereIsigi(), emissiveIntensity: 0 });
  for (const q of ['cay', 'bakkal', 'antika', 'havlu']) { const t = await al(`dukkan/${q}.webp`, true); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; duz('ic_' + q, { color: '#000', emissiveMap: t, emissive: '#fff', emissiveIntensity: .2, roughness: .16, envMapIntensity: .8 }); }
  duz('cini', { map: cini(), roughness: .18, envMapIntensity: 1.3 }); duz('flama', { map: flamalar(), roughness: .85, side: THREE.DoubleSide }); duz('perde', { color: '#000', emissive: '#fff', emissiveMap: perde(), emissiveIntensity: .55, roughness: .6 }); duz('leke', { map: lekeler(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: .8 }); duz('yaprak', { map: yapraklar(), alphaTest: .45, side: THREE.DoubleSide, roughness: .75 }); duz('kagit', { roughness: .9, side: THREE.DoubleSide });
  // ---- kırk yıl sonrası
  const egrelti = await bitkiHazirla(yon, M, an), C = M.cinar as THREE.MeshStandardMaterial; Object.assign(M.yaprak, { map: C.map, normalMap: C.normalMap });
  M.bordur = (M.mermer as THREE.MeshStandardMaterial).clone();
  for (const q of ['tas', 'tugla', 'mermer', 'kursun', 'siva'] as const) { const k = (M[q] as THREE.MeshStandardMaterial).clone(); M['s_' + q] = sarmasik(k, .075); }
  for (const q of ['siva', 'eskisiva', 'btb', 'tugla', 'tas', 'mermer', 'beton', 'kepenk', 'paslikepenk', 'kiremit', 'ahsap', 'kursun', 'tabela']) sarmasik(M[q] as THREE.MeshStandardMaterial, q === 'tabela' ? .07 : q === 'mermer' ? .04 : 0); M.oda = (M.cam as THREE.MeshStandardMaterial).clone(); Object.assign(M.oda, { roughness: .95, envMapIntensity: .25, emissiveMap: null, emissive: new THREE.Color('#000') }); sarmasik(M.cam as THREE.MeshStandardMaterial, .05, odaCizimi(true)).customProgramCacheKey = () => 'sarmasikcam'; sarmasik(M.oda as THREE.MeshStandardMaterial, .05, odaCizimi(false)).customProgramCacheKey = () => 'sarmasikoda'; M.bob = bobMalzeme();
  duz('karanlik', { roughness: .9, color: '#0d0f0c' }); duz('camlik', { roughness: .12, metalness: .2, transparent: true, opacity: .55, side: THREE.DoubleSide, envMapIntensity: 1.3 }); duz('kadran', { map: kadran(), roughness: .5 }); duz('bosluk', {}); M.bosluk.visible = false;
  duz('uzak', { map: uzakCephe(), roughness: .9 }); sarmasik(M.uzak as THREE.MeshStandardMaterial); M.uzakcati = (M.kiremit as THREE.MeshStandardMaterial).clone(); (M.uzakcati as THREE.MeshStandardMaterial).normalMap = null; sarmasik(M.uzakcati as THREE.MeshStandardMaterial, -.03);
  const [aR, aN, cR, cN, pR, pN] = await Promise.all([al('doku/asphalt_02_renk.webp', true), al('doku/asphalt_02_normal.webp', false), al('doku/leafy_grass_renk.webp', true), al('doku/leafy_grass_normal.webp', false), al('doku/mossy_cobblestone_renk.webp', true), al('doku/mossy_cobblestone_normal.webp', false)]), D = M.doseme as THREE.MeshStandardMaterial;
  M.zemin = new THREE.MeshStandardMaterial({ map: aR, normalMap: aN, roughness: .9 }); M.zemin.userData.u = { uCr: { value: cR }, uCn: { value: cN }, uPr: { value: pR }, uPn: { value: pN }, uDr: { value: D.map }, uMs: { value: null }, uAl: { value: null } };
  return { M, egrelti };
}
/** Saat kulesinin kadranı: on ikiyi beş geçe durmuş. */
function kadran() { const [c, x] = tuval(256, 256); x.fillStyle = '#e9e2d0'; x.beginPath(); x.arc(128, 128, 128, 0, 7); x.fill(); x.fillStyle = '#1b1a17'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 30px Georgia'; ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => { const a = i * Math.PI / 6 - Math.PI / 2; x.save(); x.translate(128 + Math.cos(a) * 98, 128 + Math.sin(a) * 98); x.rotate(a + Math.PI / 2); x.fillText(t, 0, 0); x.restore(); }); x.strokeStyle = '#1b1a17'; x.lineCap = 'round'; for (const [a, l, w] of [[.045, 52, 10], [.5236, 80, 6]]) { x.lineWidth = w; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + Math.sin(a) * l, 128 - Math.cos(a) * l); x.stroke(); } const r = zar(3); for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(110,70,30,${r() * .16})`; x.beginPath(); x.arc(r() * 256, r() * 256, r() * 30, 0, 7); x.fill(); } return doku(c); }
/** Uzak binaların pencere dokusu: bir karo üç metre. */
function uzakCephe() { const [c, x] = tuval(256, 256), r = zar(77); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const X = i * 128, Y = j * 128; x.fillStyle = '#e9e4da'; x.fillRect(X, Y, 128, 128); x.fillStyle = '#cfc8ba'; x.fillRect(X, Y + 122, 128, 6); x.fillStyle = '#d5cfc3'; x.fillRect(X + 28, Y + 24, 72, 74); x.fillStyle = ['#1c2224', '#2b3131', '#14181a', '#343833'][i * 2 + j]; x.fillRect(X + 33, Y + 29, 62, 64); x.fillStyle = '#d9d4c8'; x.fillRect(X + 62, Y + 29, 4, 64); for (let k = 0; k < 9; k++) { x.fillStyle = `rgba(60,50,30,${r() * .12})`; x.fillRect(X + r() * 120, Y, 3 + r() * 9, 128); } } const t = doku(c, true); t.repeat.set(.5, .5); return t; }
