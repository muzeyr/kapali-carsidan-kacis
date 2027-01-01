// Dayanıklı indirme: barındırma aynı anda çok istekte 503 döndürüyor. En çok 5 dosya birden iner, hata alan yeniden denenir.
import * as THREE from 'three';

const ESZAMAN = 5, DENEME = 8, asil = window.fetch.bind(window), sira: (() => void)[] = []; let acik = 0;
const gir = () => new Promise<void>(t => { if (acik < ESZAMAN) { acik++; t(); } else sira.push(t); }), cik = () => { const s = sira.shift(); if (s) s(); else acik--; }, bekle = (ms: number) => new Promise(t => setTimeout(t, ms));
/** 503, 429 ve kopan bağlantıda giderek uzayan aralıklarla yeniden ister. */
async function dayanikli(istek: RequestInfo | URL, ayar?: RequestInit): Promise<Response> {
  for (let n = 0; ; n++) {
    await gir(); let hata: unknown;
    try { const y = await asil(istek instanceof Request ? istek.clone() : istek, n ? { ...ayar, cache: 'reload' } : ayar); if (y.ok || (y.status < 500 && y.status !== 429) || n >= DENEME) { const g = await y.arrayBuffer(); return new Response(g, { status: y.status, statusText: y.statusText, headers: y.headers }); } hata = y.status; } catch (e) { hata = e; if (n >= DENEME) throw e; } finally { cik(); }
    console.info('yeniden deneniyor', String(istek instanceof Request ? istek.url : istek), hata); await bekle(Math.min(6000, 400 * 1.7 ** n) * (.7 + .6 * (n * .37 % 1)));
  }
}
window.fetch = ((i: RequestInfo | URL, a?: RequestInit) => { const u = new URL(i instanceof Request ? i.url : String(i), location.href); return u.origin === location.origin && /^https?:$/.test(u.protocol) ? dayanikli(i, a) : asil(i, a); }) as typeof fetch;
/** Doku da aynı yoldan iner. */
export async function doku(L: THREE.TextureLoader, yol: string) { L.manager.itemStart(yol); try { const y = await fetch(yol); if (!y.ok) throw new Error(`${yol} ${y.status}`); const u = URL.createObjectURL(await y.blob()); try { return await L.loadAsync(u); } finally { URL.revokeObjectURL(u); } } finally { L.manager.itemEnd(yol); } }
