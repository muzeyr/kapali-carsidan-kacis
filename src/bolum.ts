// Oyunun verisi: bölümler ve karakterler JSON dosyalarındadır, kod onları okur.
// Tarayıcıda yapılan değişiklikler önce burada saklanır; geliştirme sunucusunda dosyaya da yazılır.
export type Tur = 'hol' | 'kapali' | 'sokak' | 'meydan' | 'bina';
export type Yol = { ad: string; tur: Tur; c0: number; r0: number; c1: number; r1: number; ustune?: boolean; cephe?: 'tugla' | 'ahsap' | 'karma' | 'apartman' };
export type Grup = { c: number; r: number; rx: number; rz: number; sayi: number };
export type Siginak = { tur: 'dukkan' | 'otobus'; ad: string; c: number; r: number; yon?: number; grup: Grup };
export type Nesne = { tur: string; c: number; r: number; w?: number; d?: number; yon?: number };
export type GorevTuru = 'git' | 'topla' | 'kurtar' | 'siginak' | 'kacis' | 'temizle' | 'surus' | 'ez' | 'savun' | 'avla';
export type Odul = { can?: number; erzak?: number; silah?: string };
export type Gorev = { tur: GorevTuru; bina?: string; kat?: number; sure?: number; hikaye?: { kim: string; soz: string }; son?: { kim: string; soz: string }; odul?: Odul; ad: string; metin: string; c?: number; r?: number; rx?: number; rz?: number; esya?: string; sayi?: number; kisi?: string; teslim?: { c: number; r: number; ad: string }; grup?: Grup };
export type YanGorev = Gorev & { veren: { kisi: string; c: number; r: number } };
export type Bina = { ad: string; c: number; r: number; yon: number; kat: number; zombi: number; renk?: string };
export type Araba = { c: number; r: number; yon?: number; renk?: string };
export type Yapi = { tur: string; c0: number; r0: number; c1: number; r1: number; ad?: string; kat?: number; renk?: string; tabela?: string };
export type Not = { c: number; r: number; metin: string };
export type Bolum = {
  ad: string; metin: string; kaynak?: string; boyut: { c: number; r: number }; baslangic: { c: number; r: number }; cikislar: { c: number; r: number; ad: string; tur?: string }[]; gorevler?: Gorev[]; yanGorevler?: YanGorev[]; binalar?: Bina[]; arabalar?: Araba[]; kozalar?: { c: number; r: number }[]; raylar?: { c0: number; r0: number; c1: number; r1: number }[];
  yollar: Yol[]; enkaz: number[][]; yapilar: Yapi[]; siginaklar: Siginak[]; nesneler: Nesne[]; gruplar: Grup[]; gezen: number; notlar: Not[];
};
export type Karakter = { ad: string; tur: 'zombi' | 'oyuncu' | 'sivil'; govde: string; ton: string; boy: number; en: number; hiz: [number, number]; can: number; oran: number; yapim?: unknown; ozet?: string; silah?: string; yakinda?: boolean; patron?: boolean };

const dosya = <T,>(m: Record<string, { default: T }>) => Object.fromEntries(Object.entries(m).map(([k, v]) => [k.split('/').pop()!.replace('.json', ''), v.default])) as Record<string, T>;
export const bolumler = dosya(import.meta.glob<{ default: Bolum }>('../veri/bolumler/*.json', { eager: true }));
const asilKarakter = dosya(import.meta.glob<{ default: Karakter }>('../veri/karakterler/*.json', { eager: true }));

const oku = <T,>(k: string): T | null => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) as T : null; } catch { return null; } };
const yaz = (k: string, v: unknown) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

export const TEST = new URLSearchParams(location.search).has('test');
const secili = new URLSearchParams(location.search).get('bolum') ?? oku<string>('bolum') ?? 'kapali-carsi';
export const bolumAdi = bolumler[secili] ? secili : Object.keys(bolumler)[0];
const taslak = TEST ? null : oku<Bolum>(`bolum2:${bolumAdi}`);
export const bolum: Bolum = structuredClone(taslak ?? bolumler[bolumAdi]);
export const taslakVar = taslak !== null;
export const karakterler: Record<string, Karakter> = { ...structuredClone(asilKarakter), ...(TEST ? {} : oku<Record<string, Karakter>>('karakterler') ?? {}) };
for (const k of Object.keys(karakterler)) if (!karakterler[k]) delete karakterler[k];

/** Okunur JSON: listelerin her öğesi tek satır, böylece GitHub'da fark satır satır görünür. */
export function metin(v: object) {
  return `{\n${Object.entries(v).map(([k, x]) => `  ${JSON.stringify(k)}: ${Array.isArray(x) && x.length && typeof x[0] === 'object' ? `[\n${x.map(i => `    ${JSON.stringify(i)}`).join(',\n')}\n  ]` : JSON.stringify(x)}`).join(',\n')}\n}\n`;
}
/** Yerel sunucuda doğrudan dosyaya yazar. Yayındaki sayfada false döner. */
export async function dosyayaYaz(yol: string, v: object | null) {
  if (!import.meta.env.DEV) return false;
  try { return (await fetch('/__veri', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ yol, metin: v ? metin(v) : null }) })).ok; } catch { return false; }
}
export const taslakKaydet = (b: Bolum | null) => yaz(`bolum2:${bolumAdi}`, b);
export const karakterKaydet = (k: Record<string, Karakter | null> | null) => yaz('karakterler', k);
export const karakterTaslak = () => oku<Record<string, Karakter | null>>('karakterler') ?? {};
export const kahraman = () => { const s = new URLSearchParams(location.search).get('kahraman') ?? (TEST ? null : oku<string>('kahraman')), uygun = (k?: Karakter) => k?.tur === 'oyuncu' && !k.yakinda; return s && uygun(karakterler[s]) ? s : uygun(karakterler.oyuncu) ? 'oyuncu' : Object.keys(karakterler).find(k => uygun(karakterler[k]))!; };
export const kahramanSec = (id: string) => yaz('kahraman', id);
export const bolumSec = (ad: string) => { yaz('bolum', ad); location.reload(); };
