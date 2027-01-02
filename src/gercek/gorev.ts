// Roller ve görev sırası. Yeni görev eklemek için GOREVLER listesine bir madde yaz. Yerler [x, s] metredir: x güneye, s doğuya.
import type { Esya, Silah } from './silah';
import { KULE, rotaNokta, ROTABOY } from './alan';

export type Rol = 'bicakci' | 'itfaiyeci' | 'doktor';
export const ROLLER: Record<Rol, { ad: string; ozet: string; silah: Silah; can: number; nefes: number; cabuk: number; iyiles: number }> = {
  bicakci: { ad: 'Bıçakçı', ozet: 'Bursa bıçağıyla başlar, herkesten hızlı vurur.', silah: 'bicak', can: 3, nefes: 7, cabuk: .72, iyiles: 0 },
  itfaiyeci: { ad: 'İtfaiyeci', ozet: 'Baltayla başlar, beş ısırığa dayanır ama çabuk yorulur.', silah: 'balta', can: 5, nefes: 5, cabuk: 1, iyiles: 0 },
  doktor: { ad: 'Doktor', ozet: 'Sopayla başlar, canı zamanla dolar ve uzun koşar.', silah: 'sopa', can: 3, nefes: 11, cabuk: 1, iyiles: 18 },
};

type P = [number, number];
/** Görevlerin oyuna dokunduğu tek yer: main.ts bu arayüzü doldurur. */
export type Dunya = { s: () => number; uzak: (p: P) => number; yakin: (grup: string) => P | null; yerdeKaldi: (grup: string) => number; canli: (grup: string) => number; birak: (tur: Silah | Esya, x: number, s: number, grup: string) => void; grup: (ad: string, n: number, x: number, s: number, yay: number) => void; /** Gruptan ayakta kalan en yakın zombi. */ sag: (grup: string) => P | null; taraftar: () => void; kusat: (x: number, s: number) => void; dayan: (sn?: number, yer?: P) => number; tramvayCagir: () => void; tramvayGeldi: () => boolean; yeniSilah: () => Silah };
export type Gorev = { ad: string; metin: string; kur: (d: Dunya) => void; kalan: (d: Dunya) => number; yer: (d: Dunya) => P | null; toplam: number };
const DURAK = 277, HEYKEL: P = [312, 388], ULU: P = [244, 12], KULEDIBI: P = [KULE[0] + 8, KULE[1] + 9], son = rotaNokta(ROTABOY - 14), SON: P = [son[0], son[1]], alt = (d: number, yan: number): P => { const a = rotaNokta(ROTABOY - d), b = rotaNokta(ROTABOY - d + 2), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [a[0] - (b[1] - a[1]) / l * yan, a[1] + (b[0] - a[0]) / l * yan]; }, var_ = (d: Dunya, p: P, r = 7) => d.uzak(p) < r ? 0 : 1;
export const GOREVLER: Gorev[] = [
  { ad: 'Silahlan', metin: 'Yoldan ikinci bir silah al', toplam: 1, kur: d => d.birak(d.yeniSilah(), -2.9, 21, 'ilk'), kalan: d => d.yerdeKaldi('ilk'), yer: () => [-2.9, 21] },
  { ad: 'Kestaneciyi kurtar', metin: 'Kestane arabasının çevresini temizle', toplam: 5, kur: d => { d.birak(d.yeniSilah(), 4.9, 46, 'yan'); d.grup('kestane', 5, -3.4, 63, 3.2); }, kalan: d => d.canli('kestane'), yer: d => d.sag('kestane') ?? [-3.4, 62] },
  { ad: 'Karagöz\'ü bul', metin: 'Kayıp Karagöz figürlerini topla', toplam: 3, kur: d => { d.birak('tabanca', -2.2, 72, 'yan'); d.birak('seker', 1.9, 104, 'yan'); d.birak('figur', 5.3, 92, 'figur'); d.birak('figur', -6.6, 114, 'figur'); d.birak('figur', 5.2, 136, 'figur'); }, kalan: d => d.yerdeKaldi('figur'), yer: d => d.yakin('figur') },
  { ad: 'Taraftar geliyor', metin: 'Formalı grubu durdur', toplam: 12, kur: () => {}, kalan: d => d.canli('taraftar'), yer: d => d.canli('taraftar') && d.s() < 158 && Math.abs(d.s() - 160) > 3 && d.uzak([0, 160]) > 3 && !d.sag('taraftar') ? [0, 160] : d.sag('taraftar') ?? [0, 160] },
  { ad: 'Durağa ulaş', metin: 'Çınarönü durağındaki tramvaya bak', toplam: 1, kur: d => { d.birak('tabanca', -2.4, 206, 'yan'); d.birak('seker', 2.6, 222, 'yan'); d.grup('durak', 6, 0, 240, 8); }, kalan: d => d.s() > DURAK - 14 ? 0 : 1, yer: () => [-2.6, DURAK - 10] },
  { ad: 'Heykel\'e çık', metin: 'Tramvay çürümüş. Çarşıdan geçip Heykel\'e çık', toplam: 1, kur: d => { d.birak('tabanca', 60, 283, 'yan'); d.grup('carsi', 5, 110, 312, 9); }, kalan: d => var_(d, HEYKEL, 12), yer: () => HEYKEL },
  { ad: 'Heykel\'i temizle', metin: 'Meydandaki zombileri indir', toplam: 9, kur: d => { d.birak('seker', 300, 404, 'yan'); d.grup('heykel', 9, 306, 384, 12); }, kalan: d => d.canli('heykel'), yer: d => d.sag('heykel') },
  { ad: 'İlaç bul', metin: 'Orhan Camii çevresinde ilaç çantası ara', toplam: 3, kur: d => { d.birak('ilac', 250, 150, 'ilac'); d.birak('ilac', 200, 124, 'ilac'); d.birak('ilac', 214, 78, 'ilac'); d.birak('tabanca', 256, 190, 'yan'); d.grup('orhan', 6, 226, 112, 11); }, kalan: d => d.yerdeKaldi('ilac'), yer: d => d.yakin('ilac') },
  { ad: 'Ulu Cami önünde dayan', metin: 'Sürü geçene kadar ayakta kal', toplam: 35, kur: d => { d.dayan(35, ULU); d.birak('seker', 250, -2, 'yan'); }, kalan: d => d.dayan(), yer: d => d.uzak(ULU) > 22 ? ULU : null },
  { ad: 'Tophane\'ye tırman', metin: 'Osman Gazi yokuşundan Saat Kulesi\'ne çık', toplam: 1, kur: d => { d.birak('tabanca', 232, -150, 'yan'); d.birak('seker', 120, -372, 'yan'); d.grup('yokus', 6, 150, -350, 6); }, kalan: d => var_(d, KULEDIBI, 8), yer: () => KULEDIBI },
  { ad: 'Kuleyi savun', metin: 'Yeşil beyaz formalı sürüyü durdur', toplam: 12, kur: d => d.kusat(...KULEDIBI), kalan: d => d.canli('kusatma'), yer: d => d.sag('kusatma') },
  { ad: 'Sigortaları topla', metin: 'Altıparmak\'a in, tramvay için sigorta bul', toplam: 3, kur: d => { for (const [n, y] of [[250, -4], [190, 6.5], [120, -6]] as P[]) d.birak('sigorta', ...alt(n, y), 'sigorta'); d.birak('tabanca', ...alt(230, 4), 'yan'); d.grup('alti', 7, ...alt(205, 0), 9); }, kalan: d => d.yerdeKaldi('sigorta'), yer: d => d.yakin('sigorta') },
  { ad: 'Son tramvay', metin: 'Altıparmak durağında tramvaya bin', toplam: 1, kur: d => { d.birak('seker', ...alt(85, 0), 'yan'); d.grup('son', 9, ...alt(55, 0), 12); d.tramvayCagir(); }, kalan: d => d.uzak(SON) < 9 && d.tramvayGeldi() ? 0 : 1, yer: () => SON },
];
