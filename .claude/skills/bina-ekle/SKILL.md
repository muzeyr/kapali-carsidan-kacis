---
name: bina-ekle
description: Haritaya bina ekler. "Bina ekle", "apartman koy", "içine girilen bina", "sur, dükkân, landmark ekle" denince kullan.
---
# Bina ekle
Önce hangisi olduğuna karar ver. Belli değilse kullanıcıya tek soru sor: "İçine girilsin mi?"

## 1. Dıştan görünen bina (yalnız JSON)
`veri/bolumler/<bolum>.json` içinde `yapilar`:
```json
{"tur": "bina", "ad": "Köşe apartmanı", "c0": 55, "r0": 10, "c1": 55, "r1": 13, "kat": 6, "renk": "#c9b7a2", "tabela": "PASTANE"}
```
Kareler bina olmalı (yolun üstü olmaz) ve en az biri yola bakmalı. `kat` 1-9, `tabela` en fazla 18 harf.

## 2. İçine girilen, kat kat bina (yalnız JSON)
`binalar`:
```json
{"ad": "ŞEHİR OTELİ", "c": 3, "r": 28, "yon": 3, "kat": 4, "zombi": 6, "renk": "#c4a58c"}
```
`yon` kapının baktığı taraf: 0 kuzey, 1 doğu, 2 güney, 3 batı. `kat` 1-6, `zombi` kat başına. Katlar, merdivenler ve eşyalar kendiliğinden kurulur. Zombiler yalnız bir `temizle` görevi başlayınca gelir: gorev-ekle becerisine bak.

## 3. Yeni tür yapı (kod)
Kule, köprü, kubbe gibi. `src/carsi.ts` içinde `surWall`, `saatKulesi` ya da `piramit` örneğini izle; `put(malzeme, geometri, renk, [x, y, z], [ölçü], [dönüş])` ile kur. Yolda duran bir şeyse `src/harita.ts` NESNE, `src/kurallar.js` NESNELER ve `src/duzenle.ts` NESNE_AD listelerine de ekle.
Gerçek bir yapıysa fotoğrafa bakıp elle modelle; fotoğrafı doku olarak kullanma.

## Bitirirken
`npm run kontrol` geçmeli. `node tools/sehir.mjs` ile görüntü al ve bak. Sonra depoya-gonder becerisindeki soruyu sor.
