---
name: gorev-ekle
description: Oyuna ana görev ya da yan görev ekler, sırasını ve konuşmasını yazar. "Görev ekle", "yan görev", "hikâyeyi değiştir" denince kullan.
---
# Görev ekle
Ana görevler `veri/bolumler/<bolum>.json` içinde `gorevler` listesidir ve sırayla oynanır. Son görev `kacis` olmalı. Yan görevler `yanGorevler` listesidir; oyuncu `veren` kişiyle konuşunca başlar.

## Ortak alanlar
`tur`, `ad` (kısa başlık), `metin` (ekranın üstünde, en fazla 90 harf), `hikaye` ve `son` ({"kim": "Selma (telsiz):", "soz": "en fazla 160 harf"}), `odul` ({"can": 1}, {"erzak": 3} ya da {"silah": "balta"}), `grup` (oyuncu yaklaşınca gelen zombiler: c, r, rx, rz, sayi).

## Türler
| tur | Oyuncu ne yapar | Gereken alanlar |
|---|---|---|
| git | Bir yere varır | c, r |
| topla | Eşya toplar | c, r, rx, rz (metre), sayi, esya: erzak, anahtar, telsiz, benzin, sandik, koza |
| kurtar | Birini alır, güvenli yere götürür | c, r, kisi, teslim {c, r, ad} |
| siginak | Dükkâna sığınıp grubu temizler | ad = sığınağın adı |
| temizle | Binayı kat kat temizler | bina = binanın adı |
| surus | Arabayla süreye karşı gider | c, r, sure (saniye) |
| ez | Arabayla zombi ezer | sayi |
| savun | Bir yerde dayanır | c, r, sure, sayi (dalga başına) |
| avla | Dev bir zombiyi devirir | c, r, kisi ("patron": true olan karakter) |

`topla` ve `kurtar` bir binanın içinde olabilir: c, r yerine `"bina": "ŞEHİR OTELİ", "kat": 4`.
Yan görev ayrıca ister: `"veren": {"kisi": "hasan-usta", "c": 38, "r": 58}`.

## İyi görev
- Merak uyandır: `son` cümlesi bir sonraki görevin sebebini versin.
- Üst üste iki aynı tür koyma. Dövüşten sonra sürüş ya da arama iyi gelir.
- `surus` süresi: mesafe (metre) / 6 saniye rahat, / 9 zor.
- Gerçek kişileri konuşturma.

## Bitirirken
`npm run kontrol`, sonra `node tools/bot.mjs 1 <görev sırası - 1>` ile otomatik oyuncuya oynat. Yan görevler için `node tools/yan.mjs`. Sonra depoya-gonder becerisindeki soruyu sor.
