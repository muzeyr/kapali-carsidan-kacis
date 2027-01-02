// Cepheler: gerçek derinlikli pencere, çıkma, balkon, dükkân, kepenk, tabela. Yerel eksen: x cephe boyu, y yukarı, z sokağa doğru.
import * as THREE from 'three';
import { Kit, zar, type V3 } from './kit';
import { TABELA, tabelaUV } from './malzeme';
import { CEPHE } from './bitki';

export type Yer = { m: THREE.Matrix4 };
export type Liste = Record<string, THREE.Matrix4[]>;
const SIVA = ['#f2dcae', '#e9e1cf', '#dfb893', '#c9d2c6', '#e6c9b4', '#d8d4cc', '#efd08f', '#c4cfd8', '#e3b9a4', '#f0e9dc', '#b9c4ae'];
const CERCEVE = ['#eceae4', '#eceae4', '#eceae4', '#4a3222', '#2a2c2e'];
let tabNo = 0; /** Tabela sırasını sabitler: yeniden kurulan dükkân aynı adı taşır. */ export const tabelaSira = (n: number) => { tabNo = n; };

const M4 = (x: number, y: number, z: number, ry = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(s, s, s));

function pencere(k: Kit, r: () => number, duvar: string, renk: string, uv: number, x: number, y: number, w: number, h: number, z: number, cer: string, balkon = false) {
  const d = .17, a = x, b = x + w, e = y, f = y + h, t = .065;
  k.quad(duvar, [[a, e, z], [a, e, z - d], [a, f, z - d], [a, f, z]], uv, renk, [.7, .5]); k.quad(duvar, [[b, e, z - d], [b, e, z], [b, f, z], [b, f, z - d]], uv, renk, [.7, .5]);
  k.quad(duvar, [[a, f, z - d], [b, f, z - d], [b, f, z], [a, f, z]], uv, renk, [.42, .55]); k.quad(duvar, [[a, e, z], [b, e, z], [b, e, z - d], [a, e, z - d]], uv, renk, [.9, .6]);
  const no = Math.floor(r() * 16), cu = no % 4 / 4, cv = 1 - (Math.floor(no / 4) + 1) / 4; k.duvar('cam', a + .02, b - .02, e + .02, f - .02, z - d + .02, [cu + .004, cv + .004, cu + .246, cv + .246]);
  const zc = z - d + .045; for (const q of [a + t / 2, b - t / 2]) k.kutu('pvc', q, (e + f) / 2, zc, t, h, .07, cer); for (const q of [e + t / 2, f - t / 2]) k.kutu('pvc', (a + b) / 2, q, zc, w, t, .07, cer);
  const bol = w > 1.5 ? 2 : 1; for (let i = 1; i <= bol; i++) k.kutu('pvc', a + w * i / (bol + 1), (e + f) / 2, zc, t, h, .06, cer); if (!balkon && r() < .5) k.kutu('pvc', (a + b) / 2, f - h * .27, zc, w, .045, .055, cer);
  if (!balkon) k.kutu('mermer', (a + b) / 2, e - .025, z + .03, w + .16, .05, .2, '#e6e1d6', 1.5);
  const o = r(); if (o < .14) { const s = h * (.25 + r() * .55); k.duvar('kepenk', a + .03, b - .03, f - s, f - .02, z - d + .1, .9, '#e9e4d6', [1, .6]); k.kutu('pvc', (a + b) / 2, f - s, z - d + .1, w - .06, .05, .03, '#d9d4c6'); }
  else if (o < .2 && !balkon) for (let i = 0; i < 3; i++) { const yy = e + h * (.2 + i * .3); k.boru('ahsap', [a - .1, yy + (r() - .5) * .25, z + .03], [b + .1, yy + (r() - .5) * .25, z + .03], .07, '#9a7a58', 4); } // çakılmış kalas
}

function korkuluk(k: Kit, r: () => number, x0: number, x1: number, y: number, z: number, d: number, tip: number, renk: string) {
  const h = .98, kol = (a: V3, b: V3) => k.boru('demir', a, b, .024, '#22282b', 5), ic = z - d;
  if (tip === 0) { k.kutu('siva', (x0 + x1) / 2, y + h / 2, z - .05, x1 - x0, h, .1, renk, 2, [.85, 1]); for (const q of [x0 + .05, x1 - .05]) k.kutu('siva', q, y + h / 2, z - d / 2, .1, h, d, renk, 2, [.85, 1]); k.kutu('mermer', (x0 + x1) / 2, y + h + .02, z - .05, x1 - x0 + .06, .04, .16, '#e6e1d6', 1.5); return; }
  kol([x0, y + h, z], [x1, y + h, z]); kol([x0, y + h, z], [x0, y + h, ic]); kol([x1, y + h, z], [x1, y + h, ic]); kol([x0, y + .1, z], [x1, y + .1, z]);
  const n = Math.round((x1 - x0) / .13); for (let i = 0; i <= n; i++) { const q = x0 + (x1 - x0) * i / n; k.boru('demir', [q, y + .1, z], [q, y + h, z], .009, '#22282b', 4); if (tip === 2 && i < n && i % 3 === 1) k.boru('demir', [q, y + .3, z], [q + .13, y + .75, z], .009, '#22282b', 4); }
  for (let i = 1; i < 7; i++) for (const q of [x0, x1]) k.boru('demir', [q, y + .05, ic + d * i / 7], [q, y + h, ic + d * i / 7], .009, '#22282b', 4); void r;
}

export function dukkan(k: Kit, r: () => number, x0: number, x1: number, h: number, es: Liste) {
  const w = x1 - x0, ust = h - .95, z = -.28, i = tabNo++ % TABELA.length, kap = r(), cer = r() < .5 ? '#2b2e31' : '#c9ccce';
  k.quad('mermer', [[x0, 0, 0], [x0, 0, z - .2], [x0, h, z - .2], [x0, h, 0]], 1.5, '#9c968a', [.6, .4]); k.quad('mermer', [[x1, 0, z - .2], [x1, 0, 0], [x1, h, 0], [x1, h, z - .2]], 1.5, '#9c968a', [.6, .4]); k.quad('mermer', [[x0, .1, .02], [x1, .1, .02], [x1, .1, z], [x0, .1, z]], 1.5, '#bdb7aa', [.9, .6]); k.duvar('mermer', x0, x1, 0, .1, .02, 1.5, '#a9a397', [.6, .9]);
  // tabela kutusu
  const th = Math.min(.62, w / 7.2), tw = th * 8 > w ? w : Math.min(w - .1, th * 8), ty = ust + .47; k.kutu('demir', (x0 + x1) / 2, ty, .1, w - .04, .78, .2, '#3a3d40'); k.duvar('tabela', (x0 + x1) / 2 - tw / 2, (x0 + x1) / 2 + tw / 2, ty - th / 2, ty + th / 2, .206, tabelaUV(i));
  if (r() < .45) { const bx = r() < .5 ? x0 + .15 : x1 - .15; k.kutu('demir', bx, h + .9, .62, .1, 1.0 / 2.2, .96, '#33363a'); const uv = tabelaUV((i * 7 + 3) % TABELA.length); for (const s of [1, -1]) k.quad('tabela', s > 0 ? [[bx + .052, h + .69, 1.09], [bx + .052, h + .69, .15], [bx + .052, h + 1.11, .15], [bx + .052, h + 1.11, 1.09]] : [[bx - .052, h + .69, .15], [bx - .052, h + .69, 1.09], [bx - .052, h + 1.11, 1.09], [bx - .052, h + 1.11, .15]], [uv[0] + .1, uv[1], uv[2] - .1, uv[3]]); }
  if (kap < .44) { // kepenk kapalı ya da yarım
    const yy = r() < .25 ? .7 + r() * .7 : .1, mal = r() < .4 ? 'paslikepenk' : 'kepenk', ren = ['#cfd3d4', '#8fa3b0', '#b9b09a', '#7d8f86', '#c4c0b6'][Math.floor(r() * 5)]; k.duvar(mal, x0 + .06, x1 - .06, yy, ust + .1, z, mal === 'kepenk' ? 2 : 1.8, mal === 'kepenk' ? ren : '#fff', [1, .6]); k.kutu('demir', (x0 + x1) / 2, yy + .03, z, w - .12, .08, .07, '#55585a'); for (const q of [x0 + .05, x1 - .05]) k.kutu('demir', q, (ust + .1) / 2, z + .02, .1, ust, .1, '#4a4d4f');
    if (yy > .2) k.duvar('cam', x0 + .1, x1 - .1, .1, yy, z - .12, [.26, .01, .49, .2]); return;
  }
  const ic = ['cay', 'bakkal', 'antika', 'havlu'][[1, 3, 2, 0, 1, 3, 3, 0][i % 8]], oran = (ust) / (w * .6), v1 = Math.min(1, oran * .96); k.duvar('ic_' + ic, x0 + .06, x1 - .06, .1, ust + .08, z, r() < .5 ? [0, .02, 1, v1] : [1, .02, 0, v1]);
  const dir = (q: number, e = .07) => k.kutu('pvc', q, (ust + .1) / 2 + .05, z + .03, e, ust, .09, cer), kx = r() < .5 ? x0 + .1 : x1 - 1.1; for (const q of [x0 + .06, x1 - .06, kx, kx + 1]) dir(q); if (w > 3.6) dir(kx < (x0 + x1) / 2 ? (kx + 1 + x1) / 2 : (x0 + kx) / 2, .05);
  for (const q of [.16, ust + .05]) k.kutu('pvc', (x0 + x1) / 2, q, z + .03, w - .1, .12, .09, cer); k.kutu('pvc', kx + .5, 2.25, z + .03, 1, .07, .09, cer); k.boru('celik', [kx + .86, .95, z + .12], [kx + .86, 1.35, z + .12], .016, '#dcdcdc');
  if (r() < .55) { // tente
    const d = 1.15 + r() * .4, y1 = ust + .08, y0 = y1 - .42, [c1, c2] = [['#c4161c', '#f4f2ee'], ['#1a1a1a', '#f4f2ee'], ['#c4161c', '#1a1a1a'], ['#c4161c', '#f4f2ee']][Math.floor(r() * 4)], n = Math.max(6, Math.round(w / .42));
    for (let s = 0; s < n; s++) { const a = x0 + w * s / n, b = x0 + w * (s + 1) / n, c = s % 2 ? c2 : c1, kat = 3; for (let q = 0; q < kat; q++) { const f = (t: number): [number, number] => [y1 + (y0 - y1) * t - Math.sin(t * Math.PI) * .05, .2 + d * t], [ya, za] = f(q / kat), [yb, zb] = f((q + 1) / kat); k.quad('kumas', [[a, yb, zb], [b, yb, zb], [b, ya, za], [a, ya, za]], 1, c, [1, .85]); } k.duvar('kumas', a, b, y0 - .2 - (s % 2) * .03, y0, .2 + d, 1, c, [.8, .95]); }
    for (const q of [x0 + .05, x1 - .05]) k.boru('demir', [q, y0 - .35, .05], [q, y0, .2 + d], .014, '#333');
  }
  if (r() < .5) { const q = x0 + .6 + r() * (w - 1.2); (es.plastic_monobloc_chair_01 ??= []).push(new THREE.Matrix4().multiplyMatrices(k.frame, M4(q, 0, .8 + r() * .5, r() * 6))); if (r() < .6) { (es.round_wooden_table_02 ??= []).push(new THREE.Matrix4().multiplyMatrices(k.frame, M4(q + .75, 0, .9, r() * 6, .95))); } }
  else if (r() < .5) for (let q = 0; q < 3; q++) (es[r() < .6 ? 'plastic_crate_02' : 'wooden_crate_01'] ??= []).push(new THREE.Matrix4().multiplyMatrices(k.frame, M4(x0 + .6 + q * .62, 0, .55 + r() * .2, r() * .5)));
}

export type Tip = 'konut' | 'ishani' | 'eski' | 'btb' | 'tugla' | 'cumba';
export function bina(k: Kit, es: Liste, kok: THREE.Matrix4, w: number, o: { tip: Tip; kat: number; tohum: number; derin?: number; dukkan?: boolean; solYuz?: boolean; sagYuz?: boolean }) {
  const r = zar(o.tohum * 7919 + 11), D = o.derin ?? 13, cu = o.tip === 'cumba', G = cu ? 3.55 : o.tip === 'eski' ? 3.9 : 4.15, K = cu ? 2.95 : o.tip === 'eski' ? 3.35 : 3.05, H = G + o.kat * K, ren = cu ? ['#7fa3cf', '#e8b548', '#c98ab0', '#d9674a', '#8fb08a', '#f1e9da'][(o.tohum * 5 + Math.floor(o.tohum / 3)) % 6] : o.tip === 'btb' ? ['#d9c9a2', '#b8cdd0', '#c9a58c', '#d9d6cc'][Math.floor(r() * 4)] : o.tip === 'tugla' ? '#e9d8cc' : o.tip === 'ishani' ? '#cfcac0' : SIVA[Math.floor(r() * SIVA.length)];
  const duv = o.tip === 'btb' ? 'btb' : o.tip === 'tugla' ? 'tugla' : o.tip === 'ishani' ? 'beton' : cu ? 'siva' : r() < .45 ? 'eskisiva' : 'siva', uv = duv === 'btb' ? 1.6 : duv === 'tugla' ? 1.1 : duv === 'siva' ? 2 : 3.2, cer = cu ? '#5a3820' : o.tip === 'ishani' ? '#8d9296' : CERCEVE[Math.floor(r() * CERCEVE.length)];
  k.frame.copy(kok); const cik = cu ? .75 : o.tip === 'ishani' ? .35 : o.tip === 'eski' ? .7 : r() < .7 ? .55 + r() * .5 : 0;
  { const e = kok.elements, f = (y: number, h: number, z: number) => CEPHE.push({ x: e[12] + e[8] * z, z: e[14] + e[10] * z, tx: e[0], tz: e[2], nx: e[8], nz: e[10], L: w, y, H: h }); f(0, G, 0); f(G, H - G, cik); if (o.dukkan === false) CEPHE.pop(), CEPHE.pop(), f(0, H, cik); }
  // zemin kat
  const giris = o.dukkan !== false && w > 7 ? 1.5 : 0, n = Math.max(1, Math.round((w - giris) / 4.6)), dw = (w - giris) / n, gx = giris ? Math.floor(r() * (n + 1)) * dw : -9;
  for (let i = 0, x = 0; i < n + (giris ? 1 : 0); i++) {
    if (giris && Math.abs(x - gx) < .01) { // apartman kapısı
      k.duvar('mermer', x, x + .2, 0, G, 0, 1.5, '#d8d0c0', [.7, .9]); k.duvar('mermer', x + 1.3, x + 1.5, 0, G, 0, 1.5, '#d8d0c0', [.7, .9]); k.duvar('mermer', x + .2, x + 1.3, 2.5, G, 0, 1.5, '#d8d0c0'); k.quad('mermer', [[x + .2, 0, 0], [x + .2, 0, -.5], [x + .2, 2.5, -.5], [x + .2, 2.5, 0]], 1.5, '#a89f90', [.6, .5]); k.quad('mermer', [[x + 1.3, 0, -.5], [x + 1.3, 0, 0], [x + 1.3, 2.5, 0], [x + 1.3, 2.5, -.5]], 1.5, '#a89f90', [.6, .5]); k.quad('mermer', [[x + .2, 2.5, -.5], [x + 1.3, 2.5, -.5], [x + 1.3, 2.5, 0], [x + .2, 2.5, 0]], 1.5, '#a89f90', [.4, .5]);
      k.duvar('cam', x + .2, x + 1.3, .02, 2.5, -.5, [.26, .26, .49, .49]); for (const q of [x + .25, x + .75, x + 1.25]) k.kutu('demir', q, 1.25, -.46, .07, 2.5, .08, '#27302c'); for (const q of [.1, 1, 2.05, 2.45]) k.kutu('demir', x + .75, q, -.46, 1.1, .07, .07, '#27302c'); x += giris; continue;
    }
    if (o.dukkan === false) { k.duvar(duv, x, x + dw, 0, G, 0, uv, ren, [.55, 1]); } else { const p = .17; k.duvar('mermer', x, x + p, 0, G, 0, 1.5, '#d5cdbd', [.65, .95]); k.duvar('mermer', x + dw - p, x + dw, 0, G, 0, 1.5, '#d5cdbd', [.65, .95]); dukkan(k, r, x + p, x + dw - p, G, es); }
    x += dw;
  }
  // yan ve arka duvarlar, zemin tavanı
  const yan = (x: number, sol: boolean, ac: boolean) => { const q: [V3, V3, V3, V3] = sol ? [[x, 0, -D], [x, 0, 0], [x, G, 0], [x, G, -D]] : [[x, 0, 0], [x, 0, -D], [x, G, -D], [x, G, 0]], s: [V3, V3, V3, V3] = sol ? [[x, G, -D], [x, G, cik], [x, H, cik], [x, H, -D]] : [[x, G, cik], [x, G, -D], [x, H, -D], [x, H, cik]]; k.quad('siva', q, 2.4, ac ? ren : '#e0d9ca', [.6, .95]); k.quad('siva', s, 2.4, ac ? ren : '#e0d9ca', [.95, 1]); };
  yan(0, true, !!o.solYuz); yan(w, false, !!o.sagYuz); k.quad('eskisiva', [[w, 0, -D], [0, 0, -D], [0, H, -D], [w, H, -D]], 3.2, '#c4bcae');
  if (cik) { k.quad(duv, [[0, G, 0], [w, G, 0], [w, G, cik], [0, G, cik]], uv, ren, [.4, .55]); k.kutu('siva', w / 2, G + .07, cik + .015, w, .16, .05, ren, 2); }
  // katlar
  const bs = Math.max(2, Math.round(w / (o.tip === 'ishani' ? 2.3 : o.tip === 'eski' ? 2.15 : cu ? 1.75 : 2.9))), bw = w / bs, ww = o.tip === 'ishani' ? bw - .34 : o.tip === 'eski' ? 1.05 : cu ? .95 : Math.min(1.9, bw - .85), wh = o.tip === 'ishani' ? 1.75 : o.tip === 'eski' ? 2 : cu ? 1.65 : 1.5, balk = o.tip === 'konut' || o.tip === 'btb' ? [Math.floor(r() * bs), r() < .5 && bs > 3 ? Math.floor(r() * bs) : -1] : [-1], tipB = Math.floor(r() * 3), z = cik;
  for (let f = 0; f < o.kat; f++) {
    const y = G + f * K, e = y + (o.tip === 'ishani' ? .78 : o.tip === 'eski' ? .72 : .92), ust = e + wh; k.duvar(duv, 0, w, ust, y + K, z, uv, ren, [1, .97]);
    for (let i = 0; i < bs; i++) {
      const x = i * bw, a = x + (bw - ww) / 2, b = a + ww, bal = balk.includes(i), e2 = bal ? y + .12 : e; k.duvar(duv, x, a, y, ust, z, uv, ren, f ? [.97, 1] : [.86, 1]); k.duvar(duv, b, x + bw, y, ust, z, uv, ren, f ? [.97, 1] : [.86, 1]); k.duvar(duv, a, b, y, e2, z, uv, ren, [.95, .82]);
      pencere(k, r, duv, ren, uv, a, e2, ww, ust - e2, z, cer, bal);
      if (bal) { const d = 1.05, x0 = Math.max(.1, a - .35), x1 = Math.min(w - .1, b + .35); k.kutu('siva', (x0 + x1) / 2, y + .05, z + d / 2, x1 - x0, .14, d, '#d9d3c6', 2, [.75, 1]); korkuluk(k, r, x0, x1, y + .12, z + d, d, tipB, ren); if (r() < .4) for (let q = 0; q < 4; q++) { const cx = x0 + .3 + q * .42; if (cx < x1 - .3) k.quad('kumas', [[cx, y + .55, z + d + .03], [cx + .34, y + .55, z + d + .05], [cx + .34, y + 1.1, z + d + .02], [cx, y + 1.1, z + d + .02]], 1, ['#d8d4c8', '#7e3b36', '#4d6a80', '#c9a25a'][Math.floor(r() * 4)]); } }
      else if (r() < (cu ? .06 : o.tip === 'ishani' ? .3 : .2)) { const u = new THREE.Matrix4().multiplyMatrices(k.frame, M4(a + ww / 2 + (r() - .5) * .4, e - .52, z + .2, 0, .95)); (es[r() < .5 ? 'klima0' : 'klima1'] ??= []).push(u); k.boru('pvc', [a + ww / 2 + .35, e - .3, z + .04], [a + ww / 2 + .35, e + .05, z + .03], .025, '#e5e1d5'); }
      if (cu) { for (const q of [a - .07, b + .07]) k.kutu('ahsap', q, (e + ust) / 2, z + .035, .13, wh + .26, .09, '#8a5c3a'); for (const q of [e - .07, ust + .07]) k.kutu('ahsap', (a + b) / 2, q, z + .035, ww + .28, .13, .1, '#8a5c3a'); k.kutu('ahsap', x + .02, y + K / 2, z + .03, .12, K, .07, '#6f4a2e'); if (i % 3 === 0) k.boru('ahsap', [x + .1, y + .1, z + .03], [a - .12, e - .15, z + .03], .055, '#6f4a2e', 4); }
      if (o.tip === 'eski') { k.kutu('tas', (a + b) / 2, ust + .1, z + .05, ww + .34, .18, .12, '#efe6d3', 3); for (const q of [a - .08, b + .08]) k.kutu('tas', q, e + wh / 2, z + .03, .14, wh, .08, '#efe6d3', 3); }
    }
    if (cu) { for (const q of [y + .06, y + K - .07]) k.kutu('ahsap', w / 2, q, z + .045, w + .04, .15, .1, '#6f4a2e'); k.kutu('ahsap', w - .05, y + K / 2, z + .03, .12, K, .07, '#6f4a2e'); if (!f) for (let q = .5; q < w; q += 1.5) k.boru('ahsap', [q, y - .75, .03], [q, y - .02, z - .08], .06, '#6f4a2e', 4); } // eliböğründe
    else if (o.tip === 'ishani' || o.tip === 'eski' || r() < .25) k.kutu(o.tip === 'ishani' ? 'beton' : 'siva', w / 2, y + K - .06, z + .05, w, .14, .12, o.tip === 'ishani' ? '#e2ded6' : '#efe9dc', 2);
  }
  for (const [ac, m] of [[o.sagYuz, new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(w + .012, 0, 0)], [o.solYuz, new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(-.012, 0, -D)]] as const) if (ac) { k.frame.multiplyMatrices(kok, m); for (let f = 0; f < o.kat; f++) for (const q of [2.2, 6, 9.6]) { const e = G + f * K + .95; k.kutu('siva', q + .7, e + .75, .03, 1.7, 1.8, .08, '#e9e4d8', 2); k.kutu('pvc', q + .7, e + .75, .06, 1.4, 1.5, .06, cer); const n2 = Math.floor(r() * 16), cu = n2 % 4 / 4, cv = 1 - (Math.floor(n2 / 4) + 1) / 4; for (const s of [0, 1]) k.duvar('cam', q + .07 + s * .66, q + .67 + s * .66, e + .07, e + 1.43, .095, [cu + .004 + s * .12, cv + .004, cu + .125 + s * .12, cv + .246]); } k.frame.copy(kok); }
  // çatı
  const sa = cu ? .95 : .55; if (o.tip === 'ishani' || (!cu && r() < .35)) { k.kutu('beton', w / 2, H + .35, z - .1, w, .75, .22, '#cfc9bd', 2); k.quad('beton', [[0, H, z], [w, H, z], [w, H, -D], [0, H, -D]], 3, '#8f8a80'); const q = 2 + r() * (w - 4); k.kutu('siva', q, H + 1.3, -D * .5, 3, 2.4, 3, '#cfc6b6', 2); k.geo('kursun', new THREE.CylinderGeometry(.55, .55, 1.5, 14), M4(q + 2.4 > w - 1 ? q - 2.4 : q + 2.4, H + .9, -2.5), '#c9ccd0'); }
  else { const y = H + .1, h = Math.min(2.6, D * .2), m: V3 = [w / 2, y + h, -D / 2 + z / 2], a: V3 = [-.1, y, z + sa], b: V3 = [w + .1, y, z + sa], c: V3 = [w + .1, y, -D - sa], d: V3 = [-.1, y, -D - sa], t1: V3 = [Math.min(w * .5, D * .35), m[1], m[2]], t2: V3 = [Math.max(w * .5, w - D * .35), m[1], m[2]];
    k.quad('kiremit', [a, b, t2, t1], 2.5); k.quad('kiremit', [c, d, t1, t2], 2.5); k.quad('kiremit', [d, a, t1, t1], 2.5); k.quad('kiremit', [b, c, t2, t2], 2.5); k.quad('ahsap', [[-.1, y - .02, z], [w + .1, y - .02, z], [w + .1, y - .02, z + sa], [-.1, y - .02, z + sa]], 1, '#b59a7c', [.45, .6]); k.kutu('pvc', w / 2, y + .03, z + sa + .05, w + .2, .13, .13, '#cfd2d2'); }
  // oluk, kablo, çanak anten
  k.boru('pvc', [w - .12, G + .1, z + .07], [w - .12, H, z + .07], .05, '#c9c6bc', 7); for (let i = 0; i < 3; i++) { const y = G + .3 + i * .09 + r() * .2, x0 = r() * w * .3, x1 = w * (.6 + r() * .4); let p: V3 = [x0, y, z + .03]; for (let s = 1; s <= 6; s++) { const t = s / 6, q: V3 = [x0 + (x1 - x0) * t, y - Math.sin(t * Math.PI) * .22, z + .04]; k.boru('kumas', p, q, .011, '#191919', 4); p = q; } }
  for (let i = 0; i < 1 + r() * 2; i++) { const x = .8 + r() * (w - 1.6), y = G + K * (.6 + Math.floor(r() * o.kat)) - .1; k.geo('kursun', new THREE.SphereGeometry(.38, 12, 5, 0, 7, 0, .75), new THREE.Matrix4().makeRotationX(1.1).setPosition(x, y, z + .12), '#dedcd4'); k.boru('demir', [x, y - .15, z], [x, y, z + .3], .016, '#777'); }
  return H;
}

/** Taş ve tuğla almaşık duvarlı, kurşun kubbeli, tek minareli mahalle camisi. */
export function cami(k: Kit, kok: THREE.Matrix4, w: number, d: number, h = 6.2) {
  k.frame.copy(kok); const yuz = (m: THREE.Matrix4, L: number) => {
    k.frame.multiplyMatrices(kok, m); const n = Math.round(L / 3.6), b = L / n, sira = Math.round(h / .55), y = (i: number) => h * i / sira;
    for (let i = 0; i < n; i++) { const a = i * b + b / 2 - .55, c = a + 1.1; for (let s = 0; s < sira; s++) { const mm = s % 3 === 2 ? 'tugla' : 'tas', uv = s % 3 === 2 ? 1 : 3, acik = y(s) > 1 && y(s + 1) < 3.1; const g: [number, number] = s ? [1, 1] : [.6, .9]; if (acik) { k.duvar(mm, i * b, a, y(s), y(s + 1), 0, uv, '#f0e6d2', g); k.duvar(mm, c, (i + 1) * b, y(s), y(s + 1), 0, uv, '#f0e6d2', g); } else k.duvar(mm, i * b, (i + 1) * b, y(s), y(s + 1), 0, uv, '#f0e6d2', g); }
      const lo = y(Math.ceil(1.001 / h * sira)), hi = y(Math.floor(3.099 / h * sira)); k.duvar('cam', a, c, lo, hi, -.3, [.26, .26, .49, .49]); k.quad('tas', [[a, lo, 0], [a, lo, -.3], [a, hi, -.3], [a, hi, 0]], 3, '#d9cdb6', [.6, .5]); k.quad('tas', [[c, lo, -.3], [c, lo, 0], [c, hi, 0], [c, hi, -.3]], 3, '#d9cdb6', [.6, .5]); k.quad('tas', [[a, hi, -.3], [c, hi, -.3], [c, hi, 0], [a, hi, 0]], 3, '#d9cdb6', [.4, .5]);
      for (let q = 1; q < 5; q++) k.boru('demir', [a + 1.1 * q / 5, lo, -.1], [a + 1.1 * q / 5, hi, -.1], .014, '#2a2a2a', 5); for (let q = 1; q < 6; q++) k.boru('demir', [a, lo + (hi - lo) * q / 6, -.1], [c, lo + (hi - lo) * q / 6, -.1], .014, '#2a2a2a', 5);
      k.geo('tugla', new THREE.TorusGeometry(.66, .12, 6, 14, Math.PI), new THREE.Matrix4().makeTranslation((a + c) / 2, hi, 0), '#e0b9a4', [4, 1]); k.kutu('mermer', (a + c) / 2, lo - .05, .05, 1.5, .1, .2, '#eee6d8', 1.5); }
    k.kutu('tas', L / 2, h + .12, .05, L + .3, .26, .4, '#f2ead9', 3);
  };
  const R = (ry: number, x: number, z: number) => new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z);
  for (const [m, l] of [[R(0, 0, 0), w], [R(Math.PI / 2, w, 0), d], [R(Math.PI, w, -d), w], [R(-Math.PI / 2, 0, -d), d]] as const) { const e = new THREE.Matrix4().multiplyMatrices(kok, m).elements; CEPHE.push({ x: e[12], z: e[14], tx: e[0], tz: e[2], nx: e[8], nz: e[10], L: l, y: 0, H: h, az: true }); } yuz(R(0, 0, 0), w); yuz(R(Math.PI / 2, w, 0), d); yuz(R(Math.PI, w, -d), w); yuz(R(-Math.PI / 2, 0, -d), d); k.frame.copy(kok);
  const s = Math.min(w, d), ku = (x: number, z: number, q: number) => { k.geo('tas', new THREE.CylinderGeometry(q * 1.02, q * 1.02, 1.3, 8), new THREE.Matrix4().makeRotationY(Math.PI / 8).setPosition(x, h + .8, z), '#f0e6d2', [5, .6]); k.geo('kursun', new THREE.SphereGeometry(q, 32, 14, 0, 7, 0, Math.PI / 2), M4(x, h + 1.45, z), '#565e63'); k.geo('demir', new THREE.SphereGeometry(.14, 8, 6), M4(x, h + 1.5 + q, z), '#c9a04a'); k.boru('demir', [x, h + 1.4 + q, z], [x, h + 2.3 + q, z], .03, '#c9a04a'); };
  k.quad('kursun', [[0, h + .25, 0], [w, h + .25, 0], [w, h + .25, -d], [0, h + .25, -d]], 3, '#565e63'); if (d > w * 1.3) { ku(w / 2, -s / 2 - .2, s * .43); ku(w / 2, -d + (d - s) / 2 + .2, (d - s) * .46); } else ku(w / 2, -d / 2, s * .44);
  const mx = w - 1, mz = -1.1, hm = 19; k.kutu('tas', mx, 4, mz, 1.5, 8, 1.5, '#f0e6d2', 3); k.geo('tas', new THREE.CylinderGeometry(.6, .68, hm - 8, 16), M4(mx, 8 + (hm - 8) / 2, mz), '#f0e6d2', [1.4, 3.6]); for (const y of [8.1, 10.4, 12.7, 15, 18.9]) k.geo('tas', new THREE.CylinderGeometry(y > 16 ? .7 : .72, y > 16 ? .7 : .72, .16, 16), M4(mx, y, mz), '#f6efe0'); for (const [y, q, e] of [[13.6, 1.15, .22], [13.3, .98, .3], [13, .86, .3]] as const) k.geo('tas', new THREE.CylinderGeometry(q, q * .9, e, 16), M4(mx, y, mz), '#f2ead9'); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, b = a + Math.PI / 8; k.quad('tas', [[mx + Math.sin(a) * 1.1, 13.7, mz + Math.cos(a) * 1.1], [mx + Math.sin(b) * 1.1, 13.7, mz + Math.cos(b) * 1.1], [mx + Math.sin(b) * 1.1, 14.6, mz + Math.cos(b) * 1.1], [mx + Math.sin(a) * 1.1, 14.6, mz + Math.cos(a) * 1.1]], 3, '#f2ead9'); }
  k.geo('kursun', new THREE.ConeGeometry(.78, 4.2, 16), M4(mx, hm + 2.1, mz), '#50585c'); k.boru('demir', [mx, hm + 4.1, mz], [mx, hm + 5.1, mz], .035, '#c9a04a');
}
