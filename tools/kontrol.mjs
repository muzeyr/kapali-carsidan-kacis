// npm run kontrol: bütün bölüm ve karakter dosyalarını denetler
import { readFileSync, readdirSync } from 'node:fs'; import { bolumHatalari, karakterHatalari } from '../src/kurallar.js';
const kok = new URL('../veri/', import.meta.url); let hata = 0; const oku = d => readdirSync(new URL(d, kok)).filter(f => f.endsWith('.json')).map(f => { try { if (!/^[a-z0-9-]+\.json$/.test(f)) throw new Error('dosya adı küçük harf, rakam ve tire olmalı'); return [d + f, JSON.parse(readFileSync(new URL(d + f, kok), 'utf8'))]; } catch (e) { console.log(`✗ ${d}${f}: ${e.message}`); hata++; return null; } }).filter(Boolean);
const kar = oku('karakterler/'), govde = kar.filter(([, k]) => k.yapim).map(([, k]) => k.govde), bol = oku('bolumler/');
for (const [f, h] of [...kar.map(([f, k]) => [f, karakterHatalari(k, govde)]), ...bol.map(([f, b]) => [f, bolumHatalari(b, kar.map(([k]) => k.split('/').pop().replace('.json', '')))])]) { if (h.length) { hata++; console.log(`✗ ${f}\n  - ${h.join('\n  - ')}`); } }
if (!hata) console.log(`✓ ${bol.length} bölüm, ${kar.length} karakter sağlam`); for (const [f, b] of bol) for (const n of b.notlar ?? []) console.log(`not ${f} (${n.c}, ${n.r}): ${n.metin}`);
process.exitCode = hata ? 1 : 0;
