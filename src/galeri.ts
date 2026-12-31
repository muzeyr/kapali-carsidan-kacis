// Karakterler ekranı: herkesi gör, kopyala, tonunu, boyunu, hızını ve canını değiştir.
import * as THREE from 'three';
import { dosyayaYaz, karakterKaydet, karakterTaslak, karakterler, metin, type Karakter } from './bolum';
import { iste, sohbeteBirak, yollar } from './claude';
import { karakterHatalari } from './kurallar.js';
import { Crowd, Rig, type Figure } from './karakter';

const el = <K extends keyof HTMLElementTagNameMap>(t: K, p: object = {}, ...kids: (Node | string)[]) => { const e = Object.assign(document.createElement(t), p); e.append(...kids); return e; };
const kisa = (s: string) => s.toLocaleLowerCase('tr').replace(/[çğıöşü]/g, q => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' })[q]!).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'karakter';

/** Başlangıç ekranındaki küçük resimler. Hazır olmayan karakter gölge olarak çıkar. */
export function portreler(figures: Map<string, Figure>, list: Karakter[]) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 30); r.setSize(180, 180, false); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1;
  scene.add(new THREE.HemisphereLight('#fff6e4', '#7a6e60', 2.2)); const gun = new THREE.DirectionalLight('#fff3dd', 2.4); gun.position.set(-2, 4, 3); scene.add(gun);
  const out = list.map(k => { const rig = new Rig(); rig.stride(.1, 0, .1); rig.root.rotation.y = Math.PI - .4; rig.root.scale.set(k.en, k.boy, k.en); const c = new Crowd(scene, [rig], [{ kind: figures.has(k.govde) ? k.govde : [...figures.keys()][0], tint: k.yakinda ? '#000000' : k.ton }], figures); cam.position.set(0, 1.52 * k.boy, 1.7); cam.lookAt(0, 1.47 * k.boy, 0); cam.updateMatrixWorld(); c.update(cam); r.render(scene, cam); const u = r.domElement.toDataURL('image/webp', .85); c.dispose(); return u; });
  r.dispose(); r.forceContextLoss(); return out;
}

export function openGallery(figures: Map<string, Figure>) {
  const liste = structuredClone(karakterler), silinen = new Set<string>(); let sec = Object.keys(liste)[0];
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 30); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1;
  scene.add(new THREE.HemisphereLight('#fff6e4', '#7a6e60', 2.2)); const gun = new THREE.DirectionalLight('#fff3dd', 2.4); gun.position.set(-2, 4, 3); scene.add(gun);
  let rig: Rig, kalabalik: Crowd | null = null, t = 0, acik = true;
  const goster = (k: Karakter) => { kalabalik?.dispose(); rig = new Rig(); rig.root.scale.set(k.en, k.boy, k.en); kalabalik = new Crowd(scene, [rig], [{ kind: figures.has(k.govde) ? k.govde : [...figures.keys()][0], tint: k.yakinda ? '#000000' : k.ton }], figures); };
  const poz = (k: Karakter, a: number, s: number) => { rig.phase = s * 3.2; rig.stride(k.tur === 'oyuncu' ? .5 : .28, .2, k.tur === 'oyuncu' ? .5 : .1); if (k.tur === 'zombi') { rig.j.armL.rotation.set(1.1 + Math.sin(s) * .1, 0, -.1); rig.j.armR.rotation.set(.45, 0, .1); rig.j.head.rotation.set(.25, 0, .16); } rig.root.rotation.y = Math.PI + a; };
  const kare = (w: number, h: number) => { r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); kalabalik!.update(cam); r.render(scene, cam); };
  const resim = (k: Karakter) => { goster(k); poz(k, -.35, 1); cam.position.set(0, 1.5 * k.boy, 1.75 * Math.max(k.boy, k.en)); cam.lookAt(0, 1.45 * k.boy, 0); kare(150, 150); return r.domElement.toDataURL('image/webp', .8); };

  const kartlar = el('div', { id: 'kartlar' }), form = el('div', { id: 'kform' }), durum = el('p', { className: 'ds' }); r.domElement.id = 'ksahne';
  const kapat = () => { acik = false; removeEventListener('keydown', esc); kalabalik?.dispose(); r.dispose(); ekran.remove(); delete document.body.dataset.ekran; };
  const esc = (e: KeyboardEvent) => { if (e.code === 'Escape') kapat(); };
  const dugme = (m: string, f: () => void, cls = '') => el('button', { type: 'button', textContent: m, className: cls, onclick: f });
  const istek = el('textarea', { rows: 2, placeholder: 'Örnek: Ağır, iri, üç vuruşta düşen bir kasap zombi ekle.' }), claudeDurum = el('p', { className: 'ds' }); istek.setAttribute('aria-label', "Claude'dan iste");
  const sohbet = dugme('Sohbete gönder', () => void (async () => { const m = istek.value.trim(); if (!m) return; try { await sohbeteBirak({ konu: 'karakter', metin: m }); istek.value = ''; claudeDurum.textContent = 'Gönderildi. Sohbette "istekleri uygula" de.'; } catch (e) { claudeDurum.textContent = (e as Error).message; } })()); sohbet.hidden = true;
  const ekran = el('div', { id: 'galeri' }, el('header', {}, el('h1', { textContent: 'Karakterler' }), el('p', { textContent: 'Yeni zombi yapmak için birini kopyala, değiştir ve kaydet.' }), dugme('Kapat', kapat)), kartlar, el('div', { id: 'kdetay' }, r.domElement, form, el('h2', { textContent: "Claude'dan iste" }), istek, el('div', { className: 'dg' }, dugme('Claude yapsın', () => void claudeYap(), 'ana'), sohbet), claudeDurum));
  void yollar().then(y => { sohbet.hidden = !y.sohbet; });
  document.body.append(ekran); document.body.dataset.ekran = 'galeri'; addEventListener('keydown', esc);

  const kart = (id: string) => { const k = liste[id], b = el('button', { type: 'button', onclick: () => ac(id) }, el('img', { src: resim(k), alt: '', width: 110, height: 110 }), k.ad); b.dataset.id = id; b.className = k.oran > 0 || k.tur === 'oyuncu' ? '' : 'yok'; if (k.yakinda) b.append(el('small', { textContent: 'Yakında' })); return b; };
  const alan = (ad: string, girdi: HTMLInputElement, yaz: (v: string) => void) => { girdi.oninput = () => { yaz(girdi.value); goster(liste[sec]); }; return el('label', {}, ad, girdi); };
  function ac(id: string) {
    sec = id; const k = liste[id]; for (const c of kartlar.children) c.toggleAttribute('data-now', (c as HTMLElement).dataset.id === id); goster(k);
    const kaydir = (ad: string, v: number, min: number, max: number, step: number, f: (n: number) => void) => { const o = el('output', { textContent: String(v) }), g = el('input', { type: 'range', min: String(min), max: String(max), step: String(step), value: String(v) }), l = alan(ad, g, q => { f(Number(q)); o.textContent = q; }); l.append(o); return l; };
    form.replaceChildren(alan('Ad', el('input', { value: k.ad, maxLength: 30 }), v => { k.ad = v; }), alan('Renk tonu', el('input', { type: 'color', value: k.ton.length === 7 ? k.ton : '#ffffff' }), v => { k.ton = v; }),
      kaydir('Boy', k.boy, .7, 1.4, .01, v => { k.boy = v; }), kaydir('En', k.en, .75, 1.4, .01, v => { k.en = v; }),
      ...(k.tur === 'zombi' ? [kaydir('En yüksek hız', k.hiz[1], 1.5, 7, .1, v => { k.hiz = [Math.min(k.hiz[0], v), v]; }), kaydir('Kaç vuruşta düşer', k.can, 1, 6, 1, v => { k.can = v; }), kaydir('Ne sıklıkta çıkar', k.oran, 0, 5, .5, v => { k.oran = v; })] : []),
      el('div', { className: 'dg' }, dugme('Kaydet', () => void kaydet(), 'ana'), dugme('Kopyala', kopya), dugme('JSON kopyala', () => void pano()), ...(k.yapim ? [] : [dugme('Sil', sil)])), durum);
  }
  function kopya() { const k = structuredClone(liste[sec]); delete k.yapim; k.ad = `${k.ad} 2`; let id = kisa(k.ad), n = 2; while (liste[id]) id = `${kisa(k.ad)}-${++n}`; if (k.tur === 'oyuncu') k.oran = 0; liste[id] = k; kartlar.append(kart(id)); ac(id); durum.textContent = 'Kopyalandı. Değiştir ve kaydet.'; }
  function sil() { silinen.add(sec); delete liste[sec]; kartlar.querySelector(`[data-id="${sec}"]`)?.remove(); void kaydetSil(); }
  async function kaydetSil() { const id = [...silinen].at(-1)!, d = karakterTaslak(); if (await dosyayaYaz(`karakterler/${id}.json`, null)) delete d[id]; else d[id] = null; karakterKaydet(d); ac(Object.keys(liste)[0]); durum.textContent = 'Silindi. Oyuna yansıması için sayfayı yenile.'; }
  async function kaydet() {
    const k = liste[sec], dosyada = await dosyayaYaz(`karakterler/${sec}.json`, k), d = karakterTaslak(); if (dosyada) delete d[sec]; else d[sec] = k; const ok = karakterKaydet(d) || dosyada;
    kartlar.querySelector(`[data-id="${sec}"]`)?.replaceWith(kart(sec)); ac(sec); durum.textContent = !ok ? 'Tarayıcı kaydetmeye izin vermedi. JSON kopyala ile al.' : dosyada ? `veri/karakterler/${sec}.json dosyasına yazıldı.` : 'Bu tarayıcıya kaydedildi. Oyunda görmek için sayfayı yenile.';
  }
  let bekliyor = false;
  async function claudeYap() {
    const m = istek.value.trim(); if (!m || bekliyor) return; bekliyor = true; claudeDurum.textContent = 'Claude çalışıyor…';
    try {
      const y = await iste({ konu: 'karakter', metin: m }); istek.value = ''; if (y.yenile) { claudeDurum.textContent = `${y.mesaj} Yenileniyor…`; setTimeout(() => location.reload(), 2500); return; }
      const d = karakterTaslak(); let son = ''; for (const [ad, k] of Object.entries(y.karakterler ?? {})) { const id = kisa(ad), h = karakterHatalari(k, [...figures.keys()]); if (h.length) throw new Error(`Claude'un önerisi uymadı: ${h[0]}.`); if (liste[id]?.yapim) k.yapim = liste[id].yapim; liste[id] = d[id] = k; kartlar.querySelector(`[data-id="${id}"]`)?.remove(); kartlar.append(kart(id)); son = id; }
      if (son) { karakterKaydet(d); ac(son); kartlar.lastElementChild?.scrollIntoView(); } claudeDurum.textContent = `${y.mesaj}${son ? ' Oyunda görmek için sayfayı yenile.' : ''}`;
    } catch (e) { claudeDurum.textContent = (e as Error).message; } finally { bekliyor = false; }
  }
  async function pano() { try { await navigator.clipboard.writeText(metin(liste[sec])); durum.textContent = `Kopyalandı. veri/karakterler/${sec}.json olarak ekle.`; } catch { durum.textContent = 'Kopyalanamadı.'; } }
  for (const id of Object.keys(liste)) kartlar.append(kart(id)); ac(sec);
  let son = performance.now(); const dongu = (n: number) => { if (!acik) return; const dt = Math.min(.05, (n - son) / 1000); son = n; t += dt; const k = liste[sec]; if (k) { poz(k, Math.sin(t * .5) * .9, t); const s = r.domElement, w = s.clientWidth || 400, h = s.clientHeight || 500; cam.position.set(0, 1.15, 4.6); cam.lookAt(0, .95, 0); kare(Math.round(w * Math.min(devicePixelRatio, 2)), Math.round(h * Math.min(devicePixelRatio, 2))); } requestAnimationFrame(dongu); }; requestAnimationFrame(dongu);
}
