// Oyundan Claude'a istek. Bilgisayarda: yerel sunucu Claude Code'u çalıştırır. Yayındaki sayfada: Claude JSON olarak yanıt verir.
import { bolum, bolumAdi, karakterler, type Bolum, type Karakter } from './bolum';
import { NESNELER, TURLER } from './kurallar.js';

export type Istek = { konu: 'karakter' | 'bolum'; metin: string; c?: number; r?: number };
export type Yanit = { mesaj: string; karakterler?: Record<string, Karakter>; ekle?: Partial<Pick<Bolum, 'yollar' | 'enkaz' | 'siginaklar' | 'nesneler' | 'gruplar' | 'yapilar' | 'binalar' | 'arabalar' | 'gorevler' | 'yanGorevler'>>; yenile?: boolean };
type Sample = { json(girdi: string, o?: { modelTier?: string }): Promise<unknown> };
type Db = { collection(yol: string): { add?(v: object): Promise<unknown> }; doc(yol: string): { set(v: object): Promise<unknown> } };
const claude = (window as unknown as { claude?: { use(ad: string): Promise<unknown> } }).claude;
const al = <T,>(ad: string) => claude ? claude.use(ad).then(v => v as T | null, () => null) : Promise.resolve(null);
const sample = al<Sample>('sample'), db = al<Db>('db');

const sema = (i: Istek) => i.konu === 'karakter'
  ? `Yeni ya da değişen karakterleri ver. Biçim: {"mesaj":"kısa Türkçe özet","karakterler":{"dosya-adi":{"ad":"…","tur":"zombi","govde":"…","ton":"#rrggbb","boy":1,"en":1,"hiz":[2.9,4.8],"can":1,"oran":1}}}
dosya-adi yalnız a-z, 0-9 ve tire. govde şunlardan biri: ${Object.values(karakterler).filter(k => k.yapim).map(k => `${k.govde} (${k.ad})`).join(', ')}. ton gövdenin renginin üstüne çarpılır, açık tonlar seç. boy .7-1.4, en .75-1.4, hiz en fazla 7 (oyuncu 5-7 hızla koşar), can 1-6 vuruş, oran 0-5 ne sıklıkta çıktığı. tur "oyuncu" ise ayrıca "silah" (bicak, sis, makas, sopa, tabanca, mizrak, balta, yay) ve "ozet" ver.
Var olanlar: ${JSON.stringify(Object.fromEntries(Object.entries(karakterler).map(([k, v]) => [k, { ...v, yapim: undefined }])))}`
  : `Haritaya eklenecekleri ver. Biçim: {"mesaj":"kısa Türkçe özet","ekle":{"yollar":[{"ad":"…","tur":"sokak","c0":0,"r0":0,"c1":0,"r1":0}],"enkaz":[[c,r]],"nesneler":[{"tur":"araba","c":0.0,"r":0.0,"yon":0}],"siginaklar":[{"tur":"dukkan","ad":"FIRIN","c":0,"r":0,"yon":0,"grup":{"c":0,"r":0,"rx":8,"rz":8,"sayi":12}}],"gruplar":[{"c":0,"r":0,"rx":5,"rz":5,"sayi":10}]}}. Boş listeleri yazma. Ayrıca: "yapilar":[{"tur":"bina","ad":"…","c0":0,"r0":0,"c1":0,"r1":0,"kat":5,"renk":"#c4a58c","tabela":"ECZANE"}], "binalar":[{"ad":"HAN","c":0,"r":0,"yon":1,"kat":4,"zombi":5}] (kapısından girilen, kat kat bina), "arabalar":[{"c":0,"r":0,"yon":0}] (binilir), "gorevler":[{"tur":"git|topla|kurtar|temizle|surus|ez|savun|avla","ad":"…","metin":"…","c":0,"r":0,"hikaye":{"kim":"…:","soz":"…"}}] (topla: esya, sayi, rx, rz metre; kurtar: kisi, teslim {c,r,ad}; temizle: bina; surus: sure; ez: sayi; savun: sure, sayi; yeni görevler sondaki kaçıştan önce eklenir), "yanGorevler": aynı alanlar ve "veren":{"kisi":"…","c":0,"r":0}, "odul":{"can":1} ya da {"erzak":3} ya da {"silah":"balta"}. kisi adları: ${Object.keys(karakterler).join(', ')}.
Kare 6 metredir; c doğuya, r güneye artar, kare ortası tam sayıdır. yol türleri: ${TURLER.join(', ')} (hol kullanma). nesne türleri: ${NESNELER.join(', ')}; yolun üstünde dururlar, yolu tamamen kapatma, yanlara koy. dukkan bina karesine konur, yon yola bakan taraf: 0 kuzey, 1 doğu, 2 güney, 3 batı. otobus için iki yanında yol gerekir. Yapılamayanı mesajda söyle.
Kullanıcının tıkladığı yer: c ${i.c ?? '-'}, r ${i.r ?? '-'}.
Harita: ${JSON.stringify({ ...bolum, notlar: undefined })}`;

/** Bu ekranda hangi yol açık? */
export async function yollar() { return { yerel: import.meta.env.DEV, sayfa: (await sample) !== null, sohbet: (await db) !== null }; }

export async function iste(i: Istek): Promise<Yanit> {
  if (import.meta.env.DEV) {
    const y = await fetch('/__istek', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...i, bolum: bolumAdi }) }), v = await y.json() as { mesaj: string; bitti: boolean };
    if (!y.ok) throw new Error(v.mesaj); return { mesaj: v.mesaj, yenile: v.bitti };
  }
  const s = await sample; if (!s) throw new Error('Claude bu sayfada açık değil. Notu bırak ya da oyunu bilgisayarında aç.');
  try { return await s.json(`Bir tarayıcı oyununun veri dosyalarını düzenliyorsun. Yalnız JSON yanıt ver.\n${sema(i)}\n\nİstek: ${i.metin}`, { modelTier: 'default' }) as Yanit; }
  catch (e) { const k = (e as { code?: string }).code; throw new Error(k === 'not_granted' ? 'Claude için izin verilmedi.' : k === 'rate_limited' ? 'Çok sık istendi, birazdan yeniden dene.' : 'Claude yanıt veremedi, yeniden dene.'); }
}
/** İsteği sohbetteki Claude'un okuyacağı kuyruğa bırakır. */
export async function sohbeteBirak(i: Istek) { const d = await db; if (!d) throw new Error('Sohbet kuyruğu bu sayfada açık değil.'); await d.doc(`istekler/i${Date.now().toString(36)}`).set({ ...i, c: i.c ?? null, r: i.r ?? null, bolum: bolumAdi, durum: 'bekliyor' }); }
