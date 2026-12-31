---
name: karakter-ekle
description: Oyuna yeni zombi ya da oyuncu ekler, var olanı değiştirir. "Yeni karakter", "zombi ekle", "şu zombiyi hızlandır" denince kullan.
---
# Karakter ekle
Her karakter `veri/karakterler/<ad>.json` dosyasıdır. Ad yalnız a-z, 0-9 ve tire.

## 1. Var olan gövdeden çeşit (birkaç saniye, kod gerekmez)
```json
{"ad": "Dev kasap", "tur": "zombi", "govde": "usta", "ton": "#e8c0b0", "boy": 1.2, "en": 1.3, "hiz": [1.8, 3], "can": 3, "oran": 0.5}
```
- `govde`: içinde `yapim` olan bir karakterin adı. `ton` gövdenin rengiyle çarpılır, açık tonlar iyi durur.
- `boy` .7-1.4, `en` .75-1.4. `hiz` en az ve en çok m/sn, sınır 7; oyuncu koşarken bundan yavaşsa kaçamaz.
- `can` kaç vuruşta düştüğü (1-6). `oran` ne sıklıkta çıktığı (0 = hiç, 1 = olağan).
- `tur` "oyuncu" olanlar başlangıç ekranında seçilir. Ek alanlar: `silah` (bicak, sis, makas, sopa, tabanca, mizrak, balta, yay; kendi silahı tükenmez), `ozet` (kartın altındaki cümle), `yakinda: true` (listede görünür, seçilemez).
- Yeni silah: src/silah.ts WEAPONS ve src/kurallar.js SILAHLAR.
- `guresci` bilerek yarım: yalnız listede. Gövdesi, tutma ve fırlatma hareketi istenince yapılacak.

## 2. Yeni gövde (kıyafet, saç, yüz; birkaç dakika)
`yapim` alanı da ver ve `govde`yi dosya adıyla aynı yap. Alanları görmek için `veri/karakterler/` içindeki örneklere ve `models/figurler.py` içindeki kullanımlarına bak.
Hazır parçalar: `gobek` (sayı, 1.1 gibi), `solelyok`, `sadak`, `cubuk` (çubuklu forma, sırtta 16), `sort` (şort ve çorap). Kulüp arması ya da marka çizme.
Sonra: `python3 models/figurler.py`. Bütün gövdeleri `public/models/figurler.glb` içine yeniden üretir. Pip paketleri dosyanın başında yazar.

- `tur` "sivil": görev veren ya da kurtarılan kişi. `"patron": true` olan zombi yalnız `avla` görevinde çıkar.

## Bitirirken
`npm run kontrol` geçmeli. Yeni gövdede ekranda da bak: `npm run dev`, menüden Karakterler. Tanınan film, oyun ya da gerçek kişi karakteri yapma. Sonra depoya-gonder becerisindeki soruyu sor.
