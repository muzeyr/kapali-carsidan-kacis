// Cumhuriyet Caddesi, Fidan Han ile Alan Yeri Camii arası. Ölçüler OpenStreetMap'ten (© OpenStreetMap katkıcıları, ODbL).
// z = -s (s: Zafer yönünden doğuya metre), x = 0 tramvay hattı, +x güney (Uludağ), -x kuzey.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Kit, zar, type V3 } from './kit';
import { bina, cami, type Liste, type Tip } from './yapi';

export const KUZEY = -8, GUNEY = 7, BAS = 6, SON = 281;
/** Gerçek yan sokakların cadde boyunca yeri ve genişliği. */
const GUNEY_YOL: [number, number, string][] = [[0, 6, 'Yorgancılar Çarşısı Sokak'], [73.7, 6.5, 'Borsa Sokak'], [182, 8, 'Çömlekçiler Caddesi'], [287.5, 7, '1. İsmail Hakkı Sokak']];
const KUZEY_YOL: [number, number, string][] = [[22.2, 6, ''], [182, 8, 'Yeni Yiğit Sokak'], [287.5, 9, 'Ürün Caddesi']];
export const YOLLAR = { GUNEY_YOL, KUZEY_YOL };
export type Engel = { x: number; z: number; r: number };

const sag = (s1: number) => new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(GUNEY, 0, -s1), sol = (s0: number) => new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(KUZEY, 0, -s0);

export function sokak(scene: THREE.Scene, M: Record<string, THREE.Material>) {
  const k = new Kit(), r = zar(77), es: Liste = {}, engel: Engel[] = []; let no = 1;
  const TIP: Tip[] = ['konut', 'btb', 'konut', 'eski', 'konut', 'tugla', 'ishani', 'konut', 'eski', 'btb'];
  const koy = (yan: 'K' | 'G', a: number, b: number, tip?: Tip, kat?: number) => {
    let s = a; while (b - s > 5) {
      let w = tip === 'ishani' ? 21.95 : 8.5 + r() * 7.5; if (b - s - w < 8) w = b - s; if (w > 19 && tip !== 'ishani') w /= 2; const t = tip ?? TIP[no % TIP.length], K = kat ?? (t === 'eski' ? 2 + Math.floor(r() * 2) : 3 + Math.floor(r() * 3)), bas = s - a < .1, bit = b - s - w < .1;
      bina(k, es, yan === 'K' ? sol(s) : sag(s + w), w, { tip: t, kat: K, tohum: no++, solYuz: yan === 'K' ? bas : bit, sagYuz: yan === 'K' ? bit : bas }); s += w;
    }
  };
  // güney: Yorgancılar Sk. | Ertuğrul Bey Camii | Borsa Sk. | Gökçen İş Hanı 79-167 | Çömlekçiler Cd. | 1. İsmail Hakkı Sk.
  koy('G', -44, -3); koy('G', 31, 70.4); koy('G', 77, 79); koy('G', 79, 167, 'ishani', 5); koy('G', 167, 178); koy('G', 186, 284); koy('G', 291, 345);
  // kuzey: 22.2'deki ara sokak | Yiğit Cedit Camii 141-161 | Yeni Yiğit Sk. | Ürün Cd.
  koy('K', -44, 19.2); koy('K', 25.2, 140); koy('K', 163, 178); koy('K', 186, 283); koy('K', 292, 345);
  // yan sokakların içi
  const ara = (yol: [number, number, string][], y: 1 | -1) => { for (const [s, g] of yol) { const x0 = y > 0 ? GUNEY : KUZEY; for (const u of [-1, 1]) { let d = 13.1; for (let q = 0; q < 3; q++) { const w = 9 + r() * 5, ileri = y * u > 0, M4 = new THREE.Matrix4().makeRotationY(u > 0 ? 0 : Math.PI).setPosition(u > 0 ? (y > 0 ? x0 + d : x0 - d - w) : (y > 0 ? x0 + d + w : x0 - d), 0, -s - u * (g / 2 + .1)); void ileri; bina(k, es, M4, w, { tip: TIP[no % TIP.length], kat: 2 + Math.floor(r() * 3), tohum: no++, derin: 9, dukkan: q === 0 }); d += w; } } } };
  ara(GUNEY_YOL, 1); ara(KUZEY_YOL, -1);
  // camiler: gerçek yer ve açılarıyla
  cami(k, new THREE.Matrix4().makeRotationY(.5).setPosition(9.6, 0, -24.5).multiply(new THREE.Matrix4().makeRotationY(-Math.PI / 2)).multiply(new THREE.Matrix4().makeTranslation(-2, 0, -1)), 13, 17, 7); cami(k, new THREE.Matrix4().makeRotationY(Math.PI / 4).setPosition(-13.9, 0, -141.6), 10.5, 10.5, 5.2);
  for (let q = 0, a = -6; q < 4; q++, a += 12) bina(k, es, new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(33, 0, -(a + 12)), 12, { tip: TIP[q * 2 % 10], kat: 3 + q % 3, tohum: no++, derin: 9, dukkan: false }); for (let q = 0, a = 136; q < 3; q++, a += 11) bina(k, es, new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(-27, 0, -a), 11, { tip: TIP[q], kat: 3 + q % 2, tohum: no++, derin: 9, dukkan: false });
  // cami avlusu duvarları
  k.frame.identity(); const avlu = (x: number, s0: number, s1: number, kapi: number) => { for (const [a, b] of [[s0, kapi - 1], [kapi + 1, s1]]) { const n = Math.max(1, Math.round((b - a) / 2.4)); k.kutu('tas', x, .45, -(a + b) / 2, .4, .9, b - a, '#eadfc8', 3, [.7, 1]); k.kutu('mermer', x, .94, -(a + b) / 2, .5, .08, b - a, '#ece5d8', 1.5); for (let i = 0; i <= n; i++) k.kutu('tas', x, .8, -(a + (b - a) * i / n), .46, 1.6, .46, '#f0e6d2', 3); for (let q = a + .15; q < b; q += .14) k.boru('demir', [x, .95, -q], [x, 1.55, -q], .012, '#23292a', 4); k.boru('demir', [x, 1.5, -a], [x, 1.5, -b], .018, '#23292a', 5); } };
  avlu(GUNEY + .1, 3.2, 30.8, 20); avlu(KUZEY - .1, 140.2, 162.8, 158);
  // ---- zemin: granit plak, ortada parke şerit ve raylar
  const zemin = (x0: number, x1: number, s0: number, s1: number, m: string, y: number, col: string, adim = 1.5) => { const nx = Math.ceil((x1 - x0) / adim), ns = Math.ceil((s1 - s0) / adim), f = (x: number, s: number) => .86 + .1 * Math.sin(x * .7 + Math.sin(s * .31) * 2) * Math.sin(s * .23 + x * .2) + .05 * Math.sin(x * 2.3 + s * 1.7), ke = (x: number) => x1 - x0 > 9 && x0 > -9 ? Math.min(1, .6 + Math.min(x - x0, x1 - x) * .3) : 1, c = new THREE.Color(col);
    const g = new THREE.BufferGeometry(), p: number[] = [], u: number[] = [], cc: number[] = [], ix: number[] = [], olc = m === 'parke' ? 1.7 : 2; for (let j = 0; j <= ns; j++) for (let i = 0; i <= nx; i++) { const x = x0 + (x1 - x0) * i / nx, s = s0 + (s1 - s0) * j / ns, t = f(x, s) * ke(x); p.push(x, y, -s); u.push(x / olc, s / olc); cc.push(c.r * t, c.g * t, c.b * t); } for (let j = 0; j < ns; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; ix.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); g.setIndex(ix); g.computeVertexNormals(); const o = new THREE.Mesh(g, M[m]); o.receiveShadow = true; scene.add(o); };
  zemin(KUZEY, -1.35, -60, 350, 'doseme', 0, '#f1ebe0'); zemin(1.35, GUNEY, -60, 350, 'doseme', 0, '#f1ebe0'); zemin(-1.35, 1.35, -60, 350, 'parke', 0, '#b4bcc6', 1.35); zemin(GUNEY, 75, -60, 350, 'parke', -.004, '#aab0b6', 5); zemin(-75, KUZEY, -60, 350, 'parke', -.004, '#aab0b6', 5);
  k.frame.identity(); for (const s of [-1, 1]) { k.kutu('celik', s * .5, .004, -145, .065, .012, 410, '#b9b6b0'); k.kutu('kumas', s * .5 - s * .055, .002, -145, .04, .008, 410, '#141312'); k.kutu('mermer', s * 1.35, .003, -145, .24, .012, 410, '#a9a59c', 1.5); }
  for (const x of [-5.6, 4.7]) { k.kutu('demir', x, .002, -145, .2, .01, 410, '#4a4c4c'); for (let s = -20; s < 310; s += .06 * 5) k.kutu('kumas', x, .0045, -s, .15, .008, .1, '#0c0c0c'); }
  for (const [s, , ad] of [...GUNEY_YOL, ...KUZEY_YOL]) void s, void ad;
  // ---- leke, kan, kâğıt
  const leke = (x: number, s: number, b: number, c: number, y: number) => { const a = r() * 6, X = Math.cos(a) * b, Z = Math.sin(a) * b, u = c % 2 / 2, v = c < 2 ? .5 : 0; k.quad('leke', [[x - X - Z, y, -s + Z - X], [x + X - Z, y, -s - Z - X], [x + X + Z, y, -s - Z + X], [x - X + Z, y, -s + Z + X]].reverse() as [V3, V3, V3, V3], [u, v, u + .5, v + .5]); };
  for (let i = 0; i < 130; i++) leke(KUZEY + .8 + r() * 13.4, r() * 300 - 5, .7 + r() * 1.8, [0, 1, 3][i % 3], .007 + i * .00003); for (let i = 0; i < 26; i++) leke(KUZEY + 1.5 + r() * 12, r() * 285, .35 + r() * .7, 2, .012 + i * .00004);
  for (let i = 0; i < 420; i++) { const kenar = r() < .7, x = kenar ? (r() < .5 ? KUZEY + r() * 2 : GUNEY - r() * 2) : KUZEY + 1 + r() * 13, s = r() * 300 - 5, a = r() * 6, b = .05 + r() * .1, c = b * (.7 + r() * .7), e = .012 + r() * .03, X = Math.cos(a), Z = Math.sin(a); k.quad('kagit', [[x - X * b - Z * c, .014, -s + Z * b - X * c], [x + X * b - Z * c, e, -s - Z * b - X * c], [x + X * b + Z * c, .016, -s - Z * b + X * c], [x - X * b + Z * c, e, -s + Z * b + X * c]], 1, ['#d9d3c4', '#bdb49f', '#8a7a5c', '#6b5136', '#c7c9c8', '#9a4b3c'][Math.floor(r() * 6)]); }
  // ---- katener: yan askı telleri ve kontak teli
  for (let s = -30; s < 330; s += 24) { let p: V3 = [KUZEY + .1, 7.3, -s]; for (let q = 1; q <= 8; q++) { const t = q / 8, n: V3 = [KUZEY + .1 + 14.8 * t, 7.3 - Math.sin(t * Math.PI) * .75, -s]; k.boru('kumas', p, n, .012, '#151515', 4); p = n; } k.boru('kumas', [0, 6.55, -s], [0, 5.62, -s], .01, '#151515', 4); } k.boru('kumas', [0, 5.6, 40], [0, 5.6, -340], .012, '#151515', 4);
  // ---- sokak eşyası
  const at = (ad: string, x: number, s: number, ry = 0, b = 1, rad = 0) => { (es[ad] ??= []).push(new THREE.Matrix4().compose(new THREE.Vector3(x, 0, -s), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(b, b, b))); if (rad) engel.push({ x, z: -s, r: rad }); };
  // yaprak kartları küre yüzeyine dağılır, normaller dışa bakar
  const yap = (x: number, y: number, z: number, R: number, n: number, b: number, bas = .8) => { for (let i = 0; i < n; i++) { const a = r() * 6.28, h = r() * 2 - 1, q = Math.sqrt(1 - h * h), d = R * (.62 + .38 * r()), cx = x + Math.cos(a) * q * d, cy = y + h * d * bas, cz = z + Math.sin(a) * q * d, t = new THREE.Vector3(Math.cos(a) * q, h * .8 + .35, Math.sin(a) * q).normalize(), e = new THREE.Vector3(r() - .5, r() - .5, r() - .5).cross(t).normalize().multiplyScalar(b), f = e.clone().cross(t), P = (i1: number, j: number): V3 => [cx + e.x * i1 + f.x * j, cy + e.y * i1 + f.y * j, cz + e.z * i1 + f.z * j], k1 = .5 + .5 * (h * .5 + .5) + r() * .12; k.quad('yaprak', [P(-1, 1), P(1, 1), P(1, -1), P(-1, -1)], [0, 0, 1, 1], '#fff', [k1, k1]); } };
  const agac = (x: number, s: number, H: number, R: number) => { let p: V3 = [x, 0, -s]; for (let i = 1; i <= 5; i++) { const n: V3 = [x + Math.sin(i + s) * .12, H * .62 * i / 5, -s + Math.cos(i * 1.3 + s) * .1]; k.boru('tas', p, n, .26 - i * .025, '#a89c84', 9); p = n; } for (let i = 0; i < 6; i++) { const a = i * 1.05 + s, d = R * (.35 + r() * .35), u: V3 = [x + Math.cos(a) * d, H * (.72 + r() * .28), -s + Math.sin(a) * d]; k.boru('tas', p, u, .07, '#a89c84', 6); yap(...u, R * (.42 + r() * .16), 150, .42); } yap(x, H * .95, -s, R * .6, 190, .42); };
  const bank = (x: number, s: number) => { for (const q of [-.7, .7]) k.kutu('tas', x, .21, -s + q, .44, .42, .14, '#cfc8ba', 3); for (const q of [-.16, 0, .16]) k.kutu('ahsap', x + q, .45, -s, .13, .05, 1.8, '#c9a27a'); engel.push({ x, z: -s, r: .55 }); };
  agac(11, 8.5, 9, 3.4); agac(9.2, 29, 7.5, 2.7); agac(-10.5, 161.3, 8.5, 3.1); agac(-10, 143.2, 6.5, 2.3); agac(-4.3, 236, 6.5, 2.1); agac(-4.3, 74, 6.5, 2.1); for (const s of [74, 236]) engel.push({ x: -4.3, z: -s, r: .35 });
  for (let s = 20; s < 290; s += 27) { yap(-4.4, .62, -s - 2.1, .36, 46, .15, .7); yap(-4.4, .6, -s - 2.45, .3, 30, .14, .7); yap(-4.4, .6, -s - 1.75, .3, 30, .14, .7); yap(3.6, .62, -s - 9, .36, 46, .15, .7); yap(3.6, .6, -s - 9.4, .28, 30, .14, .7); yap(3.6, .6, -s - 8.6, .28, 30, .14, .7); }
  for (let s = 12; s < 300; s += 27) { at('street_lamp_01', -4.3, s, 0, 1.15, .22); at('street_lamp_01', 3.5, s + 13, 0, 1.15, .22); }
  for (let s = 20; s < 290; s += 27) { bank(-4.4, s); at('planter_box_01', -4.4, s + 2.1, Math.PI / 2, 1.1, .6); at('planter_box_01', 3.6, s + 9, Math.PI / 2, 1.1, .6); at('cop' + (s % 2), 3.6, s + 1, r() * 6, 1, .35); }
  for (let i = 0; i < 46; i++) { const q = r() < .5, x = q ? KUZEY + .55 + r() * .8 : GUNEY - .5 - r() * .8, s = 4 + r() * 290; if ((q && s > 138 && s < 164) || (!q && s < 32)) continue; at(r() < .5 ? 'trashbag' : 'cardboard_box_01', x, s, r() * 6, .85 + r() * .4, .35); } for (const s of [47, 120, 205, 262]) at('utility_box_01', KUZEY + .5, s, Math.PI / 2, 1.1, .45);
  // sokak adı levhaları
  const levha = (ad: string) => { const c = document.createElement('canvas'); c.width = 512; c.height = 150; const x = c.getContext('2d')!; x.fillStyle = '#12418c'; x.fillRect(0, 0, 512, 150); x.strokeStyle = '#fff'; x.lineWidth = 6; x.strokeRect(9, 9, 494, 132); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '700 46px Arial'; x.fillText(ad, 256, 72, 460); x.font = '600 26px Arial'; x.fillText('OSMANGAZİ', 256, 116); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: t, roughness: .35 }); }, cad = levha('CUMHURİYET CADDESİ');
  for (const [yol, x, y] of [[GUNEY_YOL, GUNEY - .1, -1], [KUZEY_YOL, KUZEY + .1, 1]] as const) for (const [s, g] of yol) { if (s < 1) continue; const o = new THREE.Mesh(new THREE.PlaneGeometry(.95, .28), cad); o.position.set(x, 3.95, -(s + g / 2 + .75)); o.rotation.y = y * Math.PI / 2; o.castShadow = false; o.position.x += y * .32; scene.add(o); }
  // ---- Uludağ: güneyde, karlı zirveli uzak silüet
  { const n = 220, p: number[] = [], c: number[] = [], ix: number[] = [], h = (t: number) => 96 * Math.exp(-(((t - .5) / .2) ** 2)) + 40 + 14 * Math.sin(t * 21) + 8 * Math.sin(t * 47 + 1) + 4 * Math.sin(t * 131), R = 820; for (let i = 0; i <= n; i++) { const t = i / n, a = Math.PI * (t - .5) * 1.5, H = h(t); for (const [q, renk] of [[0, '#9db2c2'], [.5, '#6d8496'], [.8, H > 120 ? '#8fa3b3' : '#647c8f'], [1, H > 120 ? '#eef3f7' : '#6b8395']] as const) { const C = new THREE.Color(renk); p.push(Math.cos(a) * R, H * q - 6, Math.sin(a) * R - 140); c.push(C.r, C.g, C.b); } if (i < n) for (let q = 0; q < 3; q++) { const b = i * 4 + q; ix.push(b, b + 1, b + 5, b, b + 5, b + 4); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }))); }
  k.kur(scene, M, ['leke', 'kagit', 'tabela', 'cam', 'celik']);
  return { es, engel };
}

/** Poly Haven eşyalarını tekrarlı çizimle yerleştirir. */
export async function esyalar(scene: THREE.Scene, es: Liste, yon: THREE.LoadingManager) {
  const L = new GLTFLoader(yon), KAY: Record<string, [string, RegExp | null]> = { klima0: ['exterior_aircon_unit', /^exterior_aircon_unit$/], klima1: ['exterior_aircon_unit', /rusted/], cop0: ['metal_trash_can', /^(?!.*rust)/], cop1: ['metal_trash_can', /rust/] };
  await Promise.all(Object.entries(es).map(async ([ad, yer]) => {
    const [dosya, secim] = KAY[ad] ?? [ad, null], g = await L.loadAsync(`./gercek/esya/${dosya}.glb`); g.scene.updateMatrixWorld(true); const parca: THREE.Mesh[] = []; g.scene.traverse(o => { if (o instanceof THREE.Mesh) { let u: THREE.Object3D | null = o, ok = !secim; while (u && !ok) { if (u.name && secim!.test(u.name) && u.name !== g.scene.name) ok = true; u = u.parent; if (u === g.scene) break; } if (ok) parca.push(o); } });
    const kutu = new THREE.Box3(); for (const o of parca) kutu.expandByObject(o); const c = kutu.getCenter(new THREE.Vector3()), klima = ad.startsWith('klima'), duz = new THREE.Matrix4().makeTranslation(-c.x, -kutu.min.y - (klima ? .1 : 0), klima ? -kutu.min.z - .15 : -c.z);
    for (const o of parca) { const b = new THREE.Matrix4().multiplyMatrices(duz, o.matrixWorld), dilim = new Map<number, THREE.Matrix4[]>(); for (const y of yer) { const d = Math.round(y.elements[14] / 60); dilim.set(d, [...dilim.get(d) ?? [], y]); } for (const Y of dilim.values()) { const m = new THREE.InstancedMesh(o.geometry, o.material, Y.length); Y.forEach((y, i) => m.setMatrixAt(i, new THREE.Matrix4().multiplyMatrices(y, b))); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); } }
  }));
}
