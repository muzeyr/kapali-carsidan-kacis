// Gerçekçi malzemeler: Poly Haven dokuları (CC0), tuvalde çizilen tabela, perde ve leke atlasları.
import * as THREE from 'three';
import { zar } from './kit';

const KOK = './gercek/';
export const TABELA = ['Koza Tuhafiye', 'Yeşil Havlu', 'Tophane Saatçisi', 'Son Durak Çay Ocağı', 'Kestane Şekeri Sarayı', 'Setbaşı Kitabevi', 'Emir Halı', 'Pideci Hayri Usta', 'Muradiye Müzik', 'Bakırcı Dede', 'Nazlı Gelinlik', 'Ördekli Kundura', 'Heykel Optik', 'İpek Yolu Kumaş', 'Cumalı Ev Yemekleri', 'Kardeşler Baharat', 'Gölge Kıraathanesi', 'Ayna Kuaför', 'Zafer Elektrik', 'Mavi Boncuk Oyuncak', 'Şifa Eczanesi', 'Yıldırım Spor', 'Bıçakçı Remzi', 'Lale Çeyiz', 'Dönerci Kadir', 'Kuyumcu Altınel', 'Süt Helvacısı', 'Eski Plak', 'Taş Fırın', 'Terzi Nuri', 'Umut Emlak', 'Ulu Çınar Otel'];
const ALT = ['düğme · fermuar · iplik', 'toptan perakende', 'tamir ve kordon', 'demli çay · tost', 'kutuda hediyelik', 'yeni ve ikinci el', 'el dokuma', 'cantık · pide · lahmacun', 'saz · gitar · tel', '1954', 'kına · nişan · nikâh', 'hakiki deri', 'gözlük · lens', 'ipek · keten · pamuk', 'günlük çıkar', 'aktar', 'okey · tavla', 'bay bayan', 'avize · kablo', 'kırtasiye', 'nöbetçi', 'forma · krampon', 'el yapımı', 'nevresim · havlu', 'odun ateşinde', 'altın · gümüş', 'kaymaklı', 'alım satım', 'sıcak ekmek', 'paça · fermuar', 'satılık kiralık', '24 saat'];
const ZEMIN = ['#14532d', '#f4f1e8', '#1d2b4f', '#a3201d', '#5b2a12', '#f2d24b', '#7a1f2b', '#c62a1b', '#171717', '#6b3b17', '#f7e3e6', '#2b2320', '#0d4f8b', '#efe6d2', '#e8772e', '#40551f', '#20382f', '#121212', '#f5c518', '#1c86c7', '#ffffff', '#0b5d3b', '#8f1414', '#f6efe4', '#d5281e', '#15120c', '#f8f4ea', '#3a2140', '#f0b43c', '#26303a', '#0a6a5f', '#12284a'];
const YAZI = ['#f6e7b0', '#14634a', '#e9d9a6', '#fff', '#f3cf7a', '#1b1b1b', '#f0dcae', '#fff', '#ffcf3f', '#f4c27a', '#b43c5a', '#e6c088', '#fff', '#7a2430', '#fff', '#f5e6b8', '#f0e6cf', '#e8c9d2', '#b3130f', '#fff', '#c8161d', '#fff', '#fff', '#8a3b5e', '#fff', '#e5b94e', '#6b3a1c', '#f08bc0', '#6a260b', '#f0f0ea', '#fff', '#e8d9b0'];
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

export async function malzemeler(r: THREE.WebGLRenderer, yon: THREE.LoadingManager) {
  const L = new THREE.TextureLoader(yon), an = Math.min(8, r.capabilities.getMaxAnisotropy());
  const al = async (y: string, renk: boolean) => { const t = await L.loadAsync(KOK + y); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = an; if (renk) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const M: Record<string, THREE.Material> = {};
  const pbr = async (ad: string, dosya: string, ek: THREE.MeshStandardMaterialParameters = {}) => { const [map, normalMap, arm] = await Promise.all([al(`doku/${dosya}_renk.webp`, true), al(`doku/${dosya}_normal.webp`, false), al(`doku/${dosya}_arm.webp`, false)]); M[ad] = new THREE.MeshStandardMaterial({ map, normalMap, aoMap: arm, roughnessMap: arm, metalnessMap: arm, metalness: 0, vertexColors: true, ...ek }); };
  await Promise.all([pbr('doseme', 'large_grey_tiles'), pbr('parke', 'square_cobblestone'), pbr('siva', 'painted_plaster_wall'), pbr('eskisiva', 'white_plaster_02'), pbr('mermer', 'marble_01', { envMapIntensity: .8 }), pbr('btb', 'rectangular_facade_tiles'), pbr('kepenk', 'painted_metal_shutter', { metalness: .5 }), pbr('paslikepenk', 'rusted_shutter', { metalness: .6 }), pbr('kiremit', 'clay_roof_tiles_02'), pbr('tugla', 'red_brick_03'), pbr('ahsap', 'wood_shutter'), pbr('tas', 'sandstone_blocks_08')]);
  const duz = (ad: string, o: THREE.MeshStandardMaterialParameters) => { M[ad] = new THREE.MeshStandardMaterial({ vertexColors: true, ...o }); };
  duz('pvc', { roughness: .42 }); duz('beton', { roughness: .92, map: (M.eskisiva as THREE.MeshStandardMaterial).map, normalMap: (M.eskisiva as THREE.MeshStandardMaterial).normalMap }); duz('demir', { roughness: .5, metalness: .65 }); duz('celik', { roughness: .38, metalness: .85, envMapIntensity: .8 }); duz('kursun', { roughness: .62, metalness: .12, envMapIntensity: .8 });
  duz('kumas', { roughness: .95, side: THREE.DoubleSide }); duz('tabela', { map: tabelalar(), roughness: .38 }); duz('cam', { map: pencereler(), roughness: .07, envMapIntensity: 1.5 });
  for (const q of ['cay', 'bakkal', 'antika', 'havlu']) { const t = await al(`dukkan/${q}.webp`, true); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; duz('ic_' + q, { color: '#000', emissiveMap: t, emissive: '#fff', emissiveIntensity: .62, roughness: .05, envMapIntensity: 1.2 }); }
  duz('leke', { map: lekeler(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: .8 }); duz('yaprak', { map: yapraklar(), alphaTest: .45, side: THREE.DoubleSide, roughness: .75 }); duz('kagit', { roughness: .9, side: THREE.DoubleSide });
  return M;
}
