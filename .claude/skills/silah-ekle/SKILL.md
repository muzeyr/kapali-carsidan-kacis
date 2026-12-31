---
name: silah-ekle
description: Oyuna yeni silah ekler ya da var olanı ayarlar. "Silah ekle", "kürek olsun", "tabanca güçlensin" denince kullan.
---
# Silah ekle
1. `src/silah.ts` içindeki WEAPONS listesinin SONUNA ekle (sıra numaraları kayıtlarda kullanılır, araya koyma). `make` modeli kurar: el 0 noktasında, uç -y yönünde.
2. `mode`: sapla (tek hedef), savur (yandakiler de), durt (uzun), ates (sesli, uzaktan), ok (sessiz, yeniden takılır).
3. `src/kurallar.js` SILAHLAR listesine `id` yaz.
4. Yerde bulunsun istiyorsan `src/main.ts` içindeki LOOT listesine sıra numarasını ekle.
5. Oyuncu en çok 5 silah taşır. Yeni silah bir öncekinden her yönden iyi olmasın: uzunsa yavaş, güçlüyse az vuruşlu yap.
6. `npm run build` ve `node tools/bot.mjs 1` geçmeli. Sonra depoya-gonder becerisindeki soruyu sor.
