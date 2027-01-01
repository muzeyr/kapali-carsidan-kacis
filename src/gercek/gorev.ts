// Roller ve görev sırası. Yeni görev eklemek için GOREVLER listesine bir madde yaz.
import type { Silah } from './silah';

export type Rol = 'bicakci' | 'itfaiyeci' | 'doktor';
export const ROLLER: Record<Rol, { ad: string; ozet: string; silah: Silah; can: number; nefes: number; cabuk: number; iyiles: number }> = {
  bicakci: { ad: 'Bıçakçı', ozet: 'Bursa bıçağıyla başlar, herkesten hızlı vurur.', silah: 'bicak', can: 3, nefes: 7, cabuk: .72, iyiles: 0 },
  itfaiyeci: { ad: 'İtfaiyeci', ozet: 'Baltayla başlar, beş ısırığa dayanır ama çabuk yorulur.', silah: 'balta', can: 5, nefes: 5, cabuk: 1, iyiles: 0 },
  doktor: { ad: 'Doktor', ozet: 'Sopayla başlar, canı zamanla dolar ve uzun koşar.', silah: 'sopa', can: 3, nefes: 11, cabuk: 1, iyiles: 18 },
};

/** Görevlerin oyuna dokunduğu tek yer: main.ts bu arayüzü doldurur. */
export type Dunya = { s: () => number; yakin: (grup: string) => [number, number] | null; yerdeKaldi: (grup: string) => number; canli: (grup: string) => number; birak: (tur: Silah | 'figur' | 'seker', x: number, s: number, grup: string) => void; grup: (ad: string, n: number, x: number, s: number, yay: number) => void; taraftar: () => void; tramvayCagir: () => void; tramvayGeldi: () => boolean; yeniSilah: () => Silah };
export type Gorev = { ad: string; metin: string; kur: (d: Dunya) => void; kalan: (d: Dunya) => number; yer: (d: Dunya) => [number, number] | null; toplam: number };
const DURAK = 277;
export const GOREVLER: Gorev[] = [
  { ad: 'Silahlan', metin: 'Yoldan ikinci bir silah al', toplam: 1, kur: d => d.birak(d.yeniSilah(), -2.9, 21, 'ilk'), kalan: d => d.yerdeKaldi('ilk'), yer: () => [-2.9, 21] },
  { ad: 'Kestaneciyi kurtar', metin: 'Kestane arabasının çevresini temizle', toplam: 5, kur: d => { d.birak(d.yeniSilah(), 4.9, 46, 'yan'); d.grup('kestane', 5, -3.4, 63, 3.2); }, kalan: d => d.canli('kestane'), yer: () => [-3.4, 62] },
  { ad: 'Karagöz\'ü bul', metin: 'Kayıp Karagöz figürlerini topla', toplam: 3, kur: d => { d.birak('tabanca', -2.2, 72, 'yan'); d.birak('seker', 1.9, 104, 'yan'); d.birak('figur', 5.3, 92, 'figur'); d.birak('figur', -6.6, 114, 'figur'); d.birak('figur', 5.2, 136, 'figur'); }, kalan: d => d.yerdeKaldi('figur'), yer: d => d.yakin('figur') },
  { ad: 'Taraftar geliyor', metin: 'Formalı grubu durdur', toplam: 12, kur: () => {}, kalan: d => d.canli('taraftar'), yer: d => d.canli('taraftar') && d.s() < 158 ? [0, 160] : null },
  { ad: 'Tramvaya yetiş', metin: 'Çınarönü durağında tramvaya bin', toplam: 1, kur: d => { d.birak('tabanca', -2.4, 206, 'yan'); d.birak('seker', 2.6, 222, 'yan'); d.grup('son', 7, 0, 236, 9); d.tramvayCagir(); }, kalan: d => d.s() > DURAK && d.tramvayGeldi() ? 0 : 1, yer: () => [-2, DURAK] },
];
