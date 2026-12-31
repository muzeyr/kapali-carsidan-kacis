// Görevler: bölüm dosyasındaki `gorevler` listesi sırayla oynanır, `yanGorevler` isteyene verilir.
// git, topla, kurtar, siginak, temizle (binayı kat kat), surus (arabayla süreye karşı), ez (arabayla), savun (bölgede dayan), avla (dev zombi), kacis
import * as THREE from 'three';
import { karakterler, type Gorev, type Grup, type Odul } from './bolum';
import { EXITS, cx, cz, gecitler, katlar, shelters } from './harita';
import { Crowd, Rig, type Figure } from './karakter';

type P = { x: number; z: number };
export type Baglam = {
  pos: THREE.Vector3; use: boolean; rnd: () => number; bitti: (siginak: number) => boolean; engel: (x: number, z: number) => boolean; yakin: (x: number, z: number, d: number) => number;
  arabada: boolean; ezilen: number; araba: () => P | null; av: () => P | null; binada: (bina: number) => P[]; doldur: (bina: number) => void; patron: { getir: (kisi: string, x: number, z: number) => void; nerede: (kisi: string) => P | null };
  silahla: () => void; cagir: (g: Grup) => void; dalga: (x: number, z: number, n: number) => void; yaz: (t: string) => void; telsiz: (h?: { kim: string; soz: string }) => void; odul: (tur: 'erzak' | 'tamam', g?: Gorev, o?: Odul) => void;
};
type Kur = Pick<Baglam, 'rnd' | 'engel'>;
const toon = (c: string) => new THREE.MeshToonMaterial({ color: c });
const kutu = (g: THREE.Group, w: number, h: number, d: number, c: string, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), toon(c)); m.position.set(x, y, z); m.castShadow = true; g.add(m); };
const halka = new THREE.RingGeometry(.5, .62, 28).rotateX(-Math.PI / 2);
/** Yerdeki eşya: erzak kasası, anahtar, telsiz, benzin, sandık ya da ipek kozası. */
export function esya(tur: string) {
  const g = new THREE.Group(), t = new THREE.Group(), top = (r: number, c: string, x: number, y: number, z = 0) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), toon(c)); m.position.set(x, y, z); t.add(m); return m; }; let isik = '#7dffb0';
  if (tur === 'anahtar') { const r = new THREE.Mesh(new THREE.TorusGeometry(.13, .035, 8, 18), toon('#e0b23c')); r.position.y = .2; t.add(r); kutu(t, .05, .4, .04, '#e0b23c', 0, -.1); kutu(t, .14, .05, .04, '#e0b23c', .07, -.26); kutu(t, .1, .05, .04, '#e0b23c', .05, -.16); }
  else if (tur === 'telsiz') { kutu(t, .22, .5, .12, '#2f3a34'); kutu(t, .16, .14, .02, '#9fd0a0', 0, .1, .07); kutu(t, .03, .4, .03, '#1a1c1a', .07, .42); for (let k = 0; k < 6; k++) kutu(t, .04, .03, .02, '#c9c4b0', -.05 + k % 3 * .05, -.06 - Math.floor(k / 3) * .07, .07); }
  else if (tur === 'benzin') { kutu(t, .4, .5, .2, '#b3302a'); kutu(t, .24, .06, .06, '#7d1f1b', 0, .3); kutu(t, .08, .14, .08, '#e0b23c', .15, .3); }
  else if (tur === 'sandik') { kutu(t, .6, .36, .4, '#8a5a34'); for (const x of [-.24, 0, .24]) kutu(t, .05, .38, .42, '#5a3a20', x); for (let k = 0; k < 7; k++) top(.075, '#6b2f1c', -.2 + k % 4 * .13, .2, -.08 + (k % 2) * .16); }
  else if (tur === 'koza') { const m = top(.17, '#fbf6e4', 0, 0); m.scale.set(.75, 1.25, .75); for (let k = 0; k < 4; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(.13, .006, 4, 18), toon('#d9cfae')); r.rotation.set(1.3 + k * .15, k * .7, 0); r.position.y = -.1 + k * .07; t.add(r); } isik = '#ffe9a0'; }
  else { kutu(t, .5, .3, .36, '#a5753f'); kutu(t, .52, .06, .38, '#7a5228', 0, -.13); const e = new THREE.Mesh(new THREE.CapsuleGeometry(.07, .34, 3, 8), toon('#d8a05a')); e.rotation.z = 1.1; e.position.set(-.06, .24, 0); t.add(e); top(.09, '#c2382c', .14, .2, .08); top(.09, '#7fa04a', .02, .2, .08); kutu(t, .1, .3, .1, '#5f9fc0', .18, .24, -.08); }
  t.name = 'tur'; t.position.y = .75; const h = new THREE.Mesh(halka, new THREE.MeshBasicMaterial({ color: isik, transparent: true, opacity: .9 })); h.position.y = .03; g.add(t, h); return g;
}
const sure = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.ceil(Math.max(0, s)) % 60).padStart(2, '0')}`;
export const evNo = (ad?: string) => gecitler.findIndex(g => g.kat === 0 && katlar.find(k => k.bina === g.bina)?.ad === ad) < 0 ? -1 : katlar.find(k => k.ad === ad)!.bina;

export class Gorevler {
  i = 0; private esyalar: { g: THREE.Group; on: boolean }[] = []; private alinan = 0; private faz = 0; private cagrildi = false; private sayac = 0; private dalgaT = 0; private ezBas = 0; private b: Baglam | null = null; private basladi = false;
  private rig = new Rig(); private kalabalik: Crowd | null = null; private iz: P[] = []; private npc = new THREE.Vector3(0, -20, 0); private yon = 0; private hiz = 0; private el = 0;
  constructor(private scene: THREE.Scene, private figures: Map<string, Figure>, public liste: Gorev[]) {}
  get simdi(): Gorev | undefined { return this.liste[this.i]; }
  get siginak() { const g = this.simdi; return g?.tur === 'siginak' ? shelters.findIndex(s => s.name.toLocaleLowerCase('tr') === g.ad.toLocaleLowerCase('tr')) : -1; }
  get suruyor() { return this.faz > 0; }
  get kacis() { return !this.liste.length || this.simdi?.tur === 'kacis'; }
  /** Görevin yeri: haritada bir kare ya da bir binanın katı. */
  yer(g: Gorev): P { if (g.bina) { const k = katlar.find(q => q.ad === g.bina && q.kat === (g.kat ?? 1) - 1)!; return { x: k.x + (g.rx ? 0 : 9), z: k.z + 6 }; } return { x: cx(g.c!), z: cz(g.r!) }; }
  git(i: number, b: Kur) { this.i = i; this.kur(b); }
  temizle() { for (const e of this.esyalar) e.g.removeFromParent(); this.esyalar = []; this.kalabalik?.dispose(); this.kalabalik = null; }
  private kur(b: Kur) {
    this.temizle(); this.alinan = this.faz = this.sayac = this.dalgaT = 0; this.cagrildi = this.basladi = false; this.iz = []; const g = this.simdi; if (!g) return;
    if (g.tur === 'topla') for (let k = 0; k < (g.sayi ?? 1); k++) { const m = this.yer(g), rx = g.rx ?? 1, rz = g.rz ?? 1; let x = m.x, z = m.z, n = 0; do { const u = ((k + .5) / g.sayi! - .5) * 2; x = m.x + (rx > rz ? u * rx : (b.rnd() - .5) * 2 * rx); z = m.z + (rx > rz ? (b.rnd() - .5) * 2 * rz : u * rz) + (b.rnd() - .5) * 3; } while (b.engel(x, z) && n++ < 80); if (n >= 80) { x = m.x; z = m.z; } const q = esya(g.esya ?? 'erzak'); q.position.set(x, 0, z); this.scene.add(q); this.esyalar.push({ g: q, on: true }); }
    if (g.tur === 'kurtar') { const k = karakterler[g.kisi!], y = this.yer(g); this.rig.root.scale.set(k.en, k.boy, k.en); this.kalabalik = new Crowd(this.scene, [this.rig], [{ kind: this.figures.has(k.govde) ? k.govde : [...this.figures.keys()][0], tint: k.ton }], this.figures); this.npc.set(y.x, 0, y.z); }
  }
  /** Şu an gidilecek nokta. */
  hedef(pos: P): P | null {
    const g = this.simdi; if (!g) return null; const yakin = (l: P[]) => l.reduce<P | null>((a, q) => !a || Math.hypot(q.x - pos.x, q.z - pos.z) < Math.hypot(a.x - pos.x, a.z - pos.z) ? q : a, null);
    if (g.tur === 'topla') return yakin(this.esyalar.filter(e => e.on).map(e => e.g.position));
    if (g.tur === 'kurtar' && this.faz) return { x: cx(g.teslim!.c), z: cz(g.teslim!.r) };
    if (g.tur === 'siginak') return shelters[this.siginak]?.door ?? null; if (g.tur === 'kacis') return EXITS[0];
    if (g.tur === 'temizle') { const no = evNo(g.bina); if (!this.cagrildi) return gecitler.find(q => q.bina === no && !q.kat)!.b; const l = this.b?.binada(no) ?? [], k = katlar.filter(q => q.bina === no).find(q => l.some(z => Math.abs(z.z - q.z) < 10)); return k ? yakin(l.filter(z => Math.abs(z.z - k.z) < 10)) : pos; }
    if ((g.tur === 'surus' || g.tur === 'ez') && !this.b?.arabada) return this.b?.araba() ?? null; if (g.tur === 'ez') return this.b?.av() ?? null;
    if (g.tur === 'avla' && this.cagrildi) return this.b?.patron.nerede(g.kisi!) ?? this.yer(g); return this.yer(g);
  }
  metin() {
    const g = this.simdi; if (!g) return ''; if (g.tur === 'topla' && (g.sayi ?? 1) > 1) return `${g.metin} (${this.alinan}/${g.sayi})`; if (g.tur === 'kurtar' && this.faz) return `${g.ad} seni izliyor. Güvenli yere götür: ${g.teslim!.ad}`;
    if (g.tur === 'temizle' && this.cagrildi) return `${g.metin} (${this.b?.binada(evNo(g.bina)).length ?? 0} zombi kaldı)`; if (g.tur === 'surus') return this.b?.arabada ? `${g.metin} · Süre ${sure(g.sure! - this.sayac)}` : `${g.metin}. Önce bir arabaya bin`;
    if (g.tur === 'ez') return this.b?.arabada ? `${g.metin} (${Math.min(g.sayi!, this.b.ezilen - this.ezBas)}/${g.sayi})` : 'Önce bir arabaya bin'; if (g.tur === 'savun' && this.faz) return `${g.metin} · Dayan ${sure(g.sure! - this.sayac)}`; return g.metin;
  }
  /** E tuşu şu an bir şey yapar mı? */
  soru(pos: P, yakin: Baglam['yakin']) {
    const g = this.simdi; if (!g || this.faz) return ''; const y = g.tur === 'kurtar' ? this.npc : g.tur === 'savun' ? this.yer(g) : null; if (!y || Math.hypot(pos.x - y.x, pos.z - y.z) > (g.tur === 'savun' ? 3.4 : 2.4)) return '';
    if (g.tur === 'savun') return `E: başlat (${g.ad})`; const n = yakin(y.x, y.z, 7); return n ? `Önce yanındaki ${n} zombiyi indir` : `E: ${g.ad} ile git`;
  }
  /** Geçitten geçince yanındaki de gelir. */
  isinla(p: P) { if (this.faz && this.simdi?.tur === 'kurtar') { this.npc.set(p.x, 0, p.z); this.iz = [{ x: p.x, z: p.z }]; } }
  adim(dt: number, b: Baglam) {
    this.b = b; const g = this.simdi; if (!g) return; if (!this.basladi) { this.basladi = true; this.ezBas = b.ezilen; b.telsiz(g.hikaye); }
    const h = this.hedef(b.pos), d = h ? Math.hypot(h.x - b.pos.x, h.z - b.pos.z) : 99; let bitti = false;
    if (!this.cagrildi && g.tur !== 'temizle') { const y = g.grup ? { x: cx(g.grup.c), z: cz(g.grup.r) } : g.tur === 'avla' || g.bina ? this.yer(g) : null; if (y && Math.hypot(y.x - b.pos.x, y.z - b.pos.z) < 85) { this.cagrildi = true; if (g.grup) b.cagir(g.grup); if (g.tur === 'avla') b.patron.getir(g.kisi!, this.yer(g).x, this.yer(g).z); } }
    if (g.tur === 'git') bitti = d < 6;
    else if (g.tur === 'siginak') bitti = b.bitti(this.siginak);
    else if (g.tur === 'topla') { for (const e of this.esyalar) if (e.on && Math.hypot(e.g.position.x - b.pos.x, e.g.position.z - b.pos.z) < 1.3) { e.on = e.g.visible = false; this.alinan++; if ((g.esya ?? 'erzak') === 'erzak') b.odul('erzak'); else b.yaz(g.sayi! > 1 ? `${this.alinan} / ${g.sayi}` : `${g.ad} bulundu`); } bitti = this.esyalar.every(e => !e.on); }
    else if (g.tur === 'temizle') { const no = evNo(g.bina), kapi = gecitler.find(q => q.bina === no && !q.kat)!; if (!this.cagrildi) { if (Math.hypot(kapi.a.x - b.pos.x, kapi.a.z - b.pos.z) < 40) { this.cagrildi = true; b.doldur(no); } } else bitti = b.binada(no).length === 0; }
    else if (g.tur === 'surus') { if (b.arabada) { if (!this.sayac) b.yaz('Bas gaza!'); this.sayac += dt; bitti = d < 9; if (!bitti && this.sayac > g.sure!) { this.sayac = 0; b.yaz('Süre doldu. Saat yeniden başladı'); } } }
    else if (g.tur === 'ez') bitti = b.ezilen - this.ezBas >= g.sayi!;
    else if (g.tur === 'avla') bitti = this.cagrildi && !b.patron.nerede(g.kisi!);
    else if (g.tur === 'savun') {
      if (!this.faz) { if (b.use && d < 3.4) { this.faz = 1; this.sayac = 0; this.dalgaT = 0; b.silahla(); b.yaz('Geliyorlar. Yerini bırakma!'); } }
      else { const y = this.yer(g), uzak = Math.hypot(y.x - b.pos.x, y.z - b.pos.z); if (uzak < 20) this.sayac += dt; if ((this.dalgaT -= dt) < 0 && this.sayac < g.sure! - 5) { this.dalgaT = 11; b.dalga(y.x, y.z, g.sayi ?? 6); } bitti = this.sayac >= g.sure!; }
    }
    else if (g.tur === 'kurtar') {
      if (!this.faz) { if (b.use && this.soru(b.pos, b.yakin).startsWith('E')) { this.faz = 1; this.iz = [{ x: this.npc.x, z: this.npc.z }]; b.yaz(`${g.ad} kurtuldu, seni izliyor`); } }
      else { // oyuncunun izinden yürür, arabaya da biner
        const s = this.iz[this.iz.length - 1]; if (!s || Math.hypot(s.x - b.pos.x, s.z - b.pos.z) > .7) this.iz.push({ x: b.pos.x, z: b.pos.z }); if (b.arabada) { this.npc.set(b.pos.x, 0, b.pos.z); this.iz = []; }
        const uzak = Math.hypot(this.npc.x - b.pos.x, this.npc.z - b.pos.z); let yol = uzak > 2.2 ? Math.min(7.8, 2.5 + uzak) * dt : 0; this.hiz += ((yol / dt || 0) - this.hiz) * .1;
        while (yol > 0 && this.iz.length > 1) { const q = this.iz[0], x = q.x - this.npc.x, z = q.z - this.npc.z, l = Math.hypot(x, z); if (l < .05) { this.iz.shift(); continue; } const a = Math.min(l, yol); this.npc.x += x / l * a; this.npc.z += z / l * a; this.yon = Math.atan2(-x, -z); yol -= a; if (a === l) this.iz.shift(); }
        bitti = d < 5 && uzak < 9;
      }
    }
    if (bitti) { b.telsiz(g.son); this.i++; this.kur(b); b.odul('tamam', g, g.odul); }
  }
  ciz(dt: number, t: number, camera: THREE.Camera, saklan: boolean) {
    for (const e of this.esyalar) { const m = e.g.getObjectByName('tur')!; m.rotation.y = t * 1.6; m.position.y = .75 + Math.sin(t * 2.6) * .07; }
    if (!this.kalabalik) return; const r = this.rig, g = this.simdi, k = g?.kisi ? karakterler[g.kisi] : null; r.phase += this.hiz * dt * 2; r.stride(this.faz ? Math.min(1, this.hiz / 7) : .02, 0, this.faz ? Math.min(.8, this.hiz / 7) : .02);
    if (!this.faz) { this.el += dt * 7; r.j.armR.rotation.set(2.7, 0, .3 + Math.sin(this.el) * .35); r.j.foreR.rotation.x = .3; } // el sallar
    r.root.position.copy(this.npc); r.root.rotation.y = this.yon; if (k) r.root.scale.set(k.en, k.boy, k.en).multiplyScalar(saklan && this.faz ? .001 : 1); this.kalabalik.update(camera);
  }
  /** Haritada gösterilecek eşyalar. */
  noktalar() { return this.esyalar.filter(e => e.on).map(e => ({ x: e.g.position.x, z: e.g.position.z })); }
}

/** Yan görev verenler: yanlarına gidip E ile konuşulur. */
export class Verenler {
  kisiler: { rig: Rig; k: Crowd; x: number; z: number; no: number }[];
  constructor(scene: THREE.Scene, figures: Map<string, Figure>, liste: { veren: { kisi: string; c: number; r: number } }[]) {
    this.kisiler = liste.map((g, no) => { const c = karakterler[g.veren.kisi], rig = new Rig(); rig.root.scale.set(c.en, c.boy, c.en); rig.root.position.set(cx(g.veren.c), 0, cz(g.veren.r)); return { rig, k: new Crowd(scene, [rig], [{ kind: figures.has(c.govde) ? c.govde : [...figures.keys()][0], tint: c.ton }], figures), x: cx(g.veren.c), z: cz(g.veren.r), no }; });
  }
  ciz(t: number, camera: THREE.Camera, pos: P, acik: (no: number) => boolean) { for (const q of this.kisiler) { const r = q.rig, d = Math.hypot(pos.x - q.x, pos.z - q.z); r.root.visible = acik(q.no); r.root.position.y = acik(q.no) ? 0 : -30; r.stride(.02, 0, .02); r.j.chest.rotation.x = Math.sin(t * 2 + q.no) * .02; if (d < 16) { r.root.rotation.y = Math.atan2(q.x - pos.x, q.z - pos.z); r.j.armR.rotation.set(2.6, 0, .3 + Math.sin(t * 7) * .3); r.j.foreR.rotation.x = .4; } q.k.update(camera); } }
}
