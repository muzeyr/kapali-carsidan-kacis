// Oyun içi düzenleyici: bir yere tıkla, yol, dükkân, araba, ağaç ekle ya da Claude'a not bırak.
import * as THREE from 'three';
import { bolum, bolumAdi, bolumSec, bolumler, dosyayaYaz, metin, taslakKaydet, taslakVar, karakterler, type Bolum, type GorevTuru, type Tur } from './bolum';
import { iste, sohbeteBirak, yollar } from './claude';
import { bolumHatalari } from './kurallar.js';
import { CELL, COLS, DIRS, NESNE, ROWS, cx, cz, kind, space, streetName } from './harita';

const el = <K extends keyof HTMLElementTagNameMap>(t: K, p: object = {}, ...kids: (Node | string)[]) => { const e = Object.assign(document.createElement(t), p); e.append(...kids); return e; };
const NESNE_AD: Record<string, string> = { araba: 'Araba', agac: 'Ağaç', bank: 'Bank', ciceklik: 'Çiçeklik', cim: 'Çimlik', havuz: 'Fıskiyeli havuz', duvar: 'Alçak duvar', cesme: 'Çeşme', ipekbocegi: 'İpekböceği', nostalji: 'Nostaljik tramvay', piramit: 'Cam piramit', jenerator: 'Jeneratör' };
const GOREV_AD: [GorevTuru, string][] = [['git', 'Buraya git'], ['topla', 'Erzak topla'], ['kurtar', 'Birini kurtar'], ['temizle', 'Binayı temizle'], ['surus', 'Arabayla yetiş'], ['savun', 'Burayı savun']];
const YOL_AD: [Tur, string][] = [['sokak', 'Açık sokak'], ['kapali', 'Kapalı sokak'], ['meydan', 'Meydan'], ['bina', 'Yolu kaldır']];
const RENK: Record<string, string> = { yol: '#f0b429', nesne: '#4fae78', siginak: '#7dffb0', grup: '#d8402f', not: '#5aa7e0', gorev: '#f08a24', ev: '#c77dff', enkaz: '#a5653a' };

export function openEditor(scene: THREE.Scene, camera: THREE.PerspectiveCamera, canvas: HTMLElement, at: { x: number; z: number }, close: () => void) {
  const eski = sessionStorage.getItem('duzenle'), cam = { x: at.x, z: at.z, h: 24, yaw: 0, ...(eski ? JSON.parse(eski) as object : {}) }; sessionStorage.removeItem('duzenle');
  const b: Bolum = structuredClone(bolum), geri: string[] = []; let sec: { x: number; z: number; c: number; r: number } | null = null, degisti = false;
  const tavan = scene.children.filter(o => o.name === 'tavan'); tavan.forEach(o => { o.visible = false; });
  const isaret = new THREE.Group(), imlec = new THREE.Mesh(new THREE.BoxGeometry(CELL, .12, CELL), new THREE.MeshBasicMaterial({ color: '#f0b429', transparent: true, opacity: .45 })), nokta = new THREE.Mesh(new THREE.ConeGeometry(.35, 1.4, 12).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: '#d8402f' }));
  imlec.visible = nokta.visible = false; scene.add(isaret, imlec, nokta);

  // ---- panel
  const yer = el('p', { textContent: 'Haritada bir yere tıkla.' }), durum = el('p', { className: 'ds' }), govde = el('div'), not = el('textarea', { rows: 3, placeholder: 'Örnek: Buraya iki katlı bir kestane şekercisi yap, önünde kuyruk bekleyen zombiler olsun.' });
  not.setAttribute('aria-label', "Claude'a not");
  const sohbet = el('button', { type: 'button', textContent: 'Sohbete gönder', hidden: true, onclick: async () => { const m = not.value.trim(); if (!m) { soyle('Önce isteğini yaz.'); return; } try { await sohbeteBirak({ konu: 'bolum', metin: m, c: sec ? kc(sec.x) : undefined, r: sec ? kr(sec.z) : undefined }); not.value = ''; soyle('Gönderildi. Sohbette "istekleri uygula" de.'); } catch (e) { soyle((e as Error).message); } } });
  const dugme = (t: string, f: () => void, cls = '') => el('button', { type: 'button', textContent: t, className: cls, onclick: f });
  const bol = (t: string, ...k: Node[]) => el('section', {}, el('h2', { textContent: t }), el('div', { className: 'dg' }, ...k));
  const secim = el('select', { onchange: () => { if (!degisti || confirmIn()) bolumSec(secim.value); } }, ...Object.entries(bolumler).map(([k, v]) => el('option', { value: k, textContent: v.ad, selected: k === bolumAdi }))); secim.setAttribute('aria-label', 'Bölüm');
  const confirmIn = () => { taslakKaydet(b); return true; };
  const panel = el('aside', { id: 'editor' }, el('h1', { textContent: 'Düzenle' }), secim, yer, govde, durum,
    el('div', { className: 'dg son' }, dugme('Uygula ve gör', uygula, 'ana'), dugme('Geri al', () => { const p = geri.pop(); if (p) { Object.assign(b, JSON.parse(p)); ciz(); soyle('Geri alındı.'); } }), dugme('JSON kopyala', kopyala), dugme('Baştaki haline dön', () => { taslakKaydet(null); void dosyaDegil(); }), dugme('Kapat', kapat)),
    el('p', { className: 'ds', textContent: 'WASD: gez, Q ve R: dön, tekerlek: yaklaş' }));
  document.body.append(panel);
  const soyle = (t: string) => { durum.textContent = t; };
  const dosyaDegil = () => { sessionStorage.setItem('duzenle', JSON.stringify(cam)); location.reload(); };

  govde.append(
    bol('Yol', ...YOL_AD.map(([t, ad]) => dugme(ad, () => yol(t)))),
    bol('Koy', ...Object.keys(NESNE_AD).map(t => dugme(NESNE_AD[t], () => nesne(t))), dugme('Enkaz', enkaz)),
    bol('Bina', dugme('Apartman', apartman), dugme('Girilen bina (4 kat)', girilen), dugme('Binilen araba', arac)),
    bol('Görev (sona eklenir)', ...GOREV_AD.map(([t, ad]) => dugme(ad, () => gorev(t)))),
    bol('Oyun', dugme('Sığınak dükkân', dukkan), dugme('Sığınak otobüs', otobus), dugme('Zombi grubu', grup), dugme('Buradakini sil', sil)),
    bol("Claude'a söyle", not, dugme('Claude yapsın', () => void claudeYap(), 'ana'), sohbet, dugme('Not olarak bırak', notBirak)));
  void yollar().then(y => { sohbet.hidden = !y.sohbet; });

  // ---- işlemler
  const gerekli = () => { if (!sec) soyle('Önce haritada bir yere tıkla.'); return sec; };
  const yap = (f: () => string | void) => { const once = JSON.stringify(b), m = f(); if (JSON.stringify(b) === once) { if (m) soyle(m); return; } geri.push(once); degisti = true; ciz(); soyle(`${m ?? 'Eklendi.'} Görmek için "Uygula ve gör".`); };
  const yuvarla = (v: number) => Math.round(v * 100) / 100, kc = (x: number) => yuvarla(x / CELL + 26.5), kr = (z: number) => yuvarla(z / CELL + bolum.baslangic.r);
  function yol(tur: Tur) { const s = gerekli(); if (!s) return; yap(() => { if (s.c < 1 || s.r < 1 || s.c > COLS - 2 || s.r > ROWS - 2) return 'Haritanın kenarına yol olmaz.'; b.yollar = b.yollar.filter(y => !(y.ustune && y.c0 === s.c && y.r0 === s.r && y.c1 === s.c && y.r1 === s.r)); b.yollar.push({ ad: tur === 'bina' ? '' : streetName(cx(s.c) + 6, cz(s.r)) || streetName(cx(s.c) - 6, cz(s.r)) || streetName(cx(s.c), cz(s.r) + 6) || streetName(cx(s.c), cz(s.r) - 6) || 'Yeni sokak', tur, c0: s.c, r0: s.r, c1: s.c, r1: s.r, ustune: true }); return tur === 'bina' ? 'Yol kaldırıldı.' : 'Yol eklendi.'; }); }
  function nesne(t: string) { const s = gerekli(); if (!s) return; yap(() => { if (!space(s.c, s.r)) return 'Nesneler yolun ya da meydanın üstüne konur.'; const son = b.nesneler.at(-1), ayni = son?.tur === t && Math.hypot(son.c - kc(s.x), son.r - kr(s.z)) < .15; if (ayni && son) { son.yon = son.yon ? 0 : 1; return 'Döndürüldü.'; } b.nesneler.push({ tur: t, c: kc(s.x), r: kr(s.z) }); return `${NESNE_AD[t]} kondu. Aynı düğmeye yeniden basarsan döner.`; }); }
  function enkaz() { const s = gerekli(); if (!s) return; yap(() => { if (!space(s.c, s.r)) return 'Enkaz yolun üstüne konur.'; if (!b.enkaz.some(e => e[0] === s.c && e[1] === s.r)) b.enkaz.push([s.c, s.r]); return 'Enkaz bu kareyi kapatır.'; }); }
  const yanGrup = (x: number, z: number) => ({ c: kc(x), r: kr(z), rx: 8, rz: 8, sayi: 12 });
  function dukkan() { const s = gerekli(); if (!s) return; yap(() => { if (space(s.c, s.r)) return 'Dükkân için yolun yanındaki bir binaya tıkla.'; const yon = DIRS.findIndex(([dx, dz]) => space(s.c + dx, s.r + dz)); if (yon < 0) return 'Bu bina bir yola bakmıyor.'; if (b.siginaklar.some(q => q.c === s.c && q.r === s.r)) return 'Burada zaten bir dükkân var.'; const [dx, dz] = DIRS[yon]; b.siginaklar.push({ tur: 'dukkan', ad: (not.value.trim() || 'DÜKKÂN').slice(0, 18).toLocaleUpperCase('tr'), c: s.c, r: s.r, yon, grup: yanGrup(cx(s.c + dx), cz(s.r + dz)) }); return 'Sığınak dükkân eklendi. Adını not kutusundan alır.'; }); }
  function otobus() { const s = gerekli(); if (!s) return; yap(() => { if (kind(s.c - 1, s.r) === '#' || kind(s.c + 1, s.r) === '#' || kind(s.c, s.r) === '#') return 'Otobüs sola ve sağa uzanan 18 metre yol ister.'; b.siginaklar.push({ tur: 'otobus', ad: 'OTOBÜS', c: kc(s.x), r: kr(s.z), grup: yanGrup(s.x, s.z) }); return 'Otobüs eklendi.'; }); }
  const adi = (yedek: string, n = 18) => (not.value.trim() || yedek).slice(0, n);
  function apartman() { const s = gerekli(); if (!s) return; yap(() => { if (space(s.c, s.r)) return 'Bina için yolun yanındaki bir yapıya tıkla.'; b.yapilar = b.yapilar.filter(y => !(y.tur === 'bina' && y.c0 === s.c && y.r0 === s.r && y.c1 === s.c && y.r1 === s.r)); b.yapilar.unshift({ tur: 'bina', ad: adi('Yeni bina'), c0: s.c, r0: s.r, c1: s.c, r1: s.r, kat: 5, renk: '#c4a58c', tabela: adi('BÜFE').toLocaleUpperCase('tr') }); return '5 katlı bina kondu. Tabelasını not kutusundan alır.'; }); }
  function girilen() { const s = gerekli(); if (!s) return; yap(() => { if (space(s.c, s.r)) return 'Bina için yolun yanındaki bir yapıya tıkla.'; const yon = DIRS.findIndex(([dx, dz]) => space(s.c + dx, s.r + dz)); if (yon < 0) return 'Bu yapı bir yola bakmıyor.'; const l = b.binalar ??= []; let ad = adi(`HAN ${l.length + 1}`).toLocaleUpperCase('tr'); if (l.some(e => e.ad === ad)) ad = `${ad.slice(0, 15)} ${l.length + 1}`; if (l.some(e => e.c === s.c && e.r === s.r)) return 'Burada zaten girilen bir bina var.'; l.push({ ad, c: s.c, r: s.r, yon, kat: 4, zombi: 5 }); return `${ad} eklendi. Kapısından girilir, 4 katlıdır.`; }); }
  function arac() { const s = gerekli(); if (!s) return; yap(() => { if (!space(s.c, s.r)) return 'Araba yolun üstünde durur.'; const l = b.arabalar ??= [], son = l.at(-1); if (son && Math.hypot(son.c - kc(s.x), son.r - kr(s.z)) < .15) { son.yon = son.yon ? 0 : 1; return 'Araba döndürüldü.'; } l.push({ c: kc(s.x), r: kr(s.z) }); return 'Binilen araba kondu.'; }); }
  function gorev(tur: GorevTuru) {
    const s = gerekli(); if (!s) return; yap(() => {
      const l = b.gorevler ??= [], c = kc(s.x), r = kr(s.z), ad = adi(GOREV_AD.find(g => g[0] === tur)![1], 40), metin = adi(GOREV_AD.find(g => g[0] === tur)![1], 90); if (!l.length) l.push({ tur: 'kacis', ad: b.cikislar[0]?.ad ?? 'Çıkış', metin: 'Çıkışa ulaş' }); const son = l.length - 1;
      if (tur === 'temizle') { const ev = (b.binalar ?? []).find(e => Math.hypot(e.c - c, e.r - r) < 1.6); if (!ev) return 'Önce "Girilen bina" koy, sonra ona tıkla.'; l.splice(son, 0, { tur, ad, metin, bina: ev.ad }); return 'Görev eklendi.'; }
      if (!space(s.c, s.r)) return 'Görev yeri yolun üstünde olmalı.'; if (tur === 'surus' && !b.arabalar?.length) return 'Önce haritaya bir "Binilen araba" koy.';
      const sivil = Object.keys(karakterler).find(k => karakterler[k].tur === 'sivil') ?? Object.keys(karakterler)[0], ek = { git: {}, topla: { esya: 'erzak', sayi: 4, rx: 8, rz: 8 }, kurtar: { kisi: sivil, teslim: { c: b.baslangic.c, r: b.baslangic.r, ad: 'başlangıç' } }, surus: { sure: 90 }, savun: { sure: 45, sayi: 4 } }[tur as 'git'] ?? {};
      l.splice(son, 0, { tur, ad, metin, c, r, ...ek }); return `Görev ${son + 1}. sıraya eklendi. Metnini not kutusundan alır.`;
    });
  }
  function grup() { const s = gerekli(); if (!s) return; yap(() => { if (!space(s.c, s.r)) return 'Grup yolun üstünde durur.'; b.gruplar.push({ c: kc(s.x), r: kr(s.z), rx: 5, rz: 5, sayi: 10 }); return '10 kişilik zombi grubu eklendi.'; }); }
  function notBirak() { const s = gerekli(), m = not.value.trim(); if (!s) return; if (!m) { soyle('Önce notu yaz.'); return; } yap(() => { b.notlar.push({ c: kc(s.x), r: kr(s.z), metin: m }); not.value = ''; return "Not bırakıldı. Claude Code'a \"notları uygula\" de."; }); }
  let bekliyor = false;
  async function claudeYap() {
    const m = not.value.trim(); if (!m) { soyle("Claude'a ne yapacağını yaz."); return; } if (bekliyor) return; bekliyor = true; soyle('Claude çalışıyor…');
    try {
      if (degisti && import.meta.env.DEV) await dosyayaYaz(`bolumler/${bolumAdi}.json`, b);
      const y = await iste({ konu: 'bolum', metin: m, c: sec ? kc(sec.x) : undefined, r: sec ? kr(sec.z) : undefined }); not.value = '';
      if (y.yenile) { taslakKaydet(null); soyle(`${y.mesaj} Yenileniyor…`); setTimeout(dosyaDegil, 2500); return; }
      if (!y.ekle) { soyle(y.mesaj); return; }
      const yeni = structuredClone(b); for (const k of ['yollar', 'enkaz', 'siginaklar', 'nesneler', 'gruplar', 'yapilar', 'binalar', 'arabalar', 'yanGorevler', 'gorevler'] as const) { const l = y.ekle[k]; if (Array.isArray(l) && k === 'gorevler') { const g = yeni.gorevler ??= [{ tur: 'kacis', ad: yeni.cikislar[0].ad, metin: 'Çıkışa ulaş' }]; g.splice(g.length - 1, 0, ...l as typeof g); } else if (Array.isArray(l)) ((yeni[k] ??= []) as unknown[]).push(...(k === 'yollar' ? l.map(q => ({ ...(q as object), ustune: true })) : l)); }
      const once = bolumHatalari(b, Object.keys(karakterler)), h = bolumHatalari(yeni, Object.keys(karakterler)).filter(q => !once.includes(q)); if (h.length) { soyle(`Claude'un önerisi haritaya uymadı: ${h[0]}. Başka türlü anlat.`); return; }
      yap(() => { Object.assign(b, yeni); return y.mesaj; });
    } catch (e) { soyle((e as Error).message); } finally { bekliyor = false; }
  }
  function sil() {
    const s = gerekli(); if (!s) return; const c = kc(s.x), r = kr(s.z), d = (q: { c: number; r: number }) => Math.hypot(q.c - c, q.r - r);
    yap(() => { const L = [...b.nesneler.map(q => ({ l: b.nesneler as object[], q, d: d(q) })), ...b.siginaklar.map(q => ({ l: b.siginaklar as object[], q, d: d(q) })), ...b.gruplar.map(q => ({ l: b.gruplar as object[], q, d: d(q) })), ...b.notlar.map(q => ({ l: b.notlar as object[], q, d: d(q) })), ...(b.arabalar ?? []).map(q => ({ l: b.arabalar as object[], q, d: d(q) })), ...(b.binalar ?? []).map(q => ({ l: b.binalar as object[], q, d: d(q) })), ...(b.kozalar ?? []).map(q => ({ l: b.kozalar as object[], q, d: d(q) })), ...(b.gorevler ?? []).filter(q => q.c !== undefined && q.r !== undefined).map(q => ({ l: b.gorevler as object[], q, d: d({ c: q.c!, r: q.r! }) })), ...b.yapilar.filter(q => q.tur === 'bina').map(q => ({ l: b.yapilar as object[], q, d: d({ c: (q.c0 + q.c1) / 2, r: (q.r0 + q.r1) / 2 }) })), ...b.enkaz.map(q => ({ l: b.enkaz as object[], q, d: d({ c: q[0], r: q[1] }) }))].sort((x, y) => x.d - y.d)[0]; if (!L || L.d > .8) return 'Yakında silinecek bir şey yok.'; L.l.splice(L.l.indexOf(L.q), 1); return 'Silindi.'; });
  }
  async function uygula() { if (!taslakKaydet(b)) { soyle('Tarayıcı kaydetmeye izin vermedi. JSON kopyala ile al.'); return; } if (await dosyayaYaz(`bolumler/${bolumAdi}.json`, b)) taslakKaydet(null); void dosyaDegil(); }
  async function kopyala() { try { await navigator.clipboard.writeText(metin(b)); soyle(`Kopyalandı. veri/bolumler/${bolumAdi}.json dosyasına yapıştır.`); } catch { soyle('Kopyalanamadı.'); } }
  function kapat() { tavan.forEach(o => { o.visible = true; }); scene.remove(isaret, imlec, nokta); panel.remove(); removeEventListener('keydown', tus); removeEventListener('keyup', tus); canvas.removeEventListener('pointerdown', tikla); canvas.removeEventListener('wheel', teker); close(); }

  // ---- işaretler: uygulanmamış ve görünmeyen şeyler
  function ciz() {
    isaret.clear(); const koy = (c: number, r: number, w: number, h: number, d: number, renk: string) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: renk, transparent: true, opacity: .55 })); m.position.set(cx(c), h / 2 + .05, cz(r)); isaret.add(m); };
    const yeni = <T,>(l: T[], e: T[]) => { const s = new Set(e.map(q => JSON.stringify(q))); return l.filter(q => !s.has(JSON.stringify(q))); };
    for (const y of yeni(b.yollar, bolum.yollar)) koy((y.c0 + y.c1) / 2, (y.r0 + y.r1) / 2, (y.c1 - y.c0 + 1) * CELL - .3, y.tur === 'bina' ? 5 : .3, (y.r1 - y.r0 + 1) * CELL - .3, y.tur === 'bina' ? '#8b7b64' : RENK.yol);
    for (const n of yeni(b.nesneler, bolum.nesneler)) { const [, w, d, h] = NESNE[n.tur]; koy(n.c, n.r, n.w ?? (n.yon ? d : w), n.tur === 'agac' ? 8 : h, n.d ?? (n.yon ? w : d), RENK.nesne); }
    for (const e of yeni(b.enkaz, bolum.enkaz)) koy(e[0], e[1], 5.6, 2, 5.6, RENK.enkaz);
    for (const s of b.siginaklar) koy(s.c, s.r, s.tur === 'otobus' ? 8.8 : 5, 9, s.tur === 'otobus' ? 2.4 : 5, RENK.siginak);
    for (const g of [...b.gruplar, ...b.siginaklar.map(s => s.grup)]) koy(g.c, g.r, g.rx * 2, .25, g.rz * 2, RENK.grup);
    for (const e of b.binalar ?? []) koy(e.c, e.r, 5.4, 3 * e.kat + 4, 5.4, RENK.ev); for (const y of yeni(b.yapilar.filter(q => q.tur === 'bina'), bolum.yapilar)) koy((y.c0 + y.c1) / 2, (y.r0 + y.r1) / 2, (y.c1 - y.c0 + 1) * CELL - .4, 3 * (y.kat ?? 4), (y.r1 - y.r0 + 1) * CELL - .4, RENK.nesne); for (const a of yeni(b.arabalar ?? [], bolum.arabalar ?? [])) koy(a.c, a.r, a.yon ? 4.4 : 1.9, 1.6, a.yon ? 1.9 : 4.4, RENK.yol); (b.gorevler ?? []).forEach(g => { if (g.c !== undefined && g.r !== undefined) koy(g.c, g.r, 1, 14, 1, RENK.gorev); });
    for (const n of b.notlar) koy(n.c, n.r, .7, 12, .7, RENK.not);
  }

  // ---- kamera ve tıklama
  const basili = new Set<string>(), ray = new THREE.Raycaster(), duz = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), v = new THREE.Vector3(), m2 = new THREE.Vector2();
  const tus = (e: KeyboardEvent) => { if ((e.target as HTMLElement).matches?.('textarea,select')) { basili.clear(); return; } if (e.type === 'keydown') { if (e.code === 'Escape') kapat(); basili.add(e.code); } else basili.delete(e.code); };
  const tikla = (e: PointerEvent) => {
    const k = canvas.getBoundingClientRect(); ray.setFromCamera(m2.set((e.clientX - k.left) / k.width * 2 - 1, 1 - (e.clientY - k.top) / k.height * 2), camera); if (!ray.ray.intersectPlane(duz, v)) return;
    const c = Math.round(v.x / CELL + 26.5), r = Math.round(v.z / CELL) + bolum.baslangic.r; sec = { x: v.x, z: v.z, c, r }; imlec.visible = nokta.visible = true; imlec.position.set(cx(c), .1, cz(r)); nokta.position.set(v.x, .8, v.z);
    const t = { h: 'Ana hol', c: 'Kapalı sokak', o: 'Açık sokak', p: 'Meydan', i: 'Bina içi', '#': 'Bina' }[kind(c, r)], n = b.notlar.find(q => Math.hypot(q.c - kc(v.x), q.r - kr(v.z)) < .5); yer.textContent = `${streetName(v.x, v.z) || 'Yapı adası'} · ${t} · kare ${c}, ${r}${n ? ` · Not: ${n.metin}` : ''}${(b.gorevler ?? []).map((g, i) => g.c !== undefined && Math.hypot(g.c - kc(v.x), g.r! - kr(v.z)) < .8 ? ` · Görev ${i + 1}: ${g.ad}` : '').join('')}`;
  };
  const teker = (e: WheelEvent) => { e.preventDefault(); cam.h = THREE.MathUtils.clamp(cam.h * (1 + Math.sign(e.deltaY) * .1), 8, 90); };
  addEventListener('keydown', tus); addEventListener('keyup', tus); canvas.addEventListener('pointerdown', tikla); canvas.addEventListener('wheel', teker, { passive: false });
  ciz(); if (taslakVar) soyle('Bu tarayıcıdaki taslağı görüyorsun.');
  return { update(dt: number) {
    const h = (...k: string[]) => Number(k.some(q => basili.has(q))), f = h('KeyW', 'ArrowUp') - h('KeyS', 'ArrowDown'), s = h('KeyD', 'ArrowRight') - h('KeyA', 'ArrowLeft'), hiz = cam.h * 1.1 * dt; cam.yaw += (h('KeyQ') - h('KeyR')) * dt * 1.6;
    cam.x += (-Math.sin(cam.yaw) * f + Math.cos(cam.yaw) * s) * hiz; cam.z += (-Math.cos(cam.yaw) * f - Math.sin(cam.yaw) * s) * hiz;
    camera.position.set(cam.x + Math.sin(cam.yaw) * cam.h * .55, cam.h, cam.z + Math.cos(cam.yaw) * cam.h * .55); camera.lookAt(cam.x, 0, cam.z);
  } };
}
