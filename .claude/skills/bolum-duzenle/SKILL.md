---
name: bolum-duzenle
description: Bölüm haritasını değiştirir ya da yeni bölüm yapar. "Yeni bölüm", "buraya mağaza, yol, araba koy", "notları uygula" denince kullan.
---
# Bölüm düzenle
Her bölüm `veri/bolumler/<ad>.json` dosyasıdır. Yeni bölüm için `ornek-mahalle.json` dosyasını kopyala.

## Koordinat
Kare 6 metre. `c` doğuya, `r` güneye artar, tam sayı karenin ortasıdır. Dünya: x = (c - 26.5) * 6, z = (r - baslangic.r) * 6. Oyuncu kuzeye (r azalan) bakarak başlar.

## Alanlar
- `yollar`: tur `sokak` (açık), `kapali` (tonozlu), `meydan`, `hol` (ana çarşı holü, yalnız 26-27. sütun), `bina` (yolu kaldırır). İlk yazan kazanır, sonrakinin geçmesi için `"ustune": true`.
- `enkaz`: [c, r] kareyi kapatır. `nesneler`: cim, havuz, bank, cesme, agac, duvar, ciceklik, araba. `w`, `d` metre, `yon` 1 ise döner. Yolu tamamen kapatma.
- `siginaklar`: `dukkan` bina karesine konur, `yon` yola bakan taraf (0 kuzey, 1 doğu, 2 güney, 3 batı). `otobus` iki yanında yol ister. Sıra, görev sırasıdır. `grup` sığınak önündeki zombilerdir.
- `gruplar`: sığınaksız zombi grupları. `gezen`: dağınık zombi sayısı. Toplam en fazla 260; `gorevler` varsa uzaktaki gruplar oyuncu yaklaşınca gelir.
- `yapilar`, `binalar`: bina-ekle becerisine bak. `gorevler`, `yanGorevler`: gorev-ekle becerisine bak.
- `arabalar`: binilen arabalar (c, r, yon, renk). `kozalar`: saklı kozalar; her 5 tanesi en çok canı bir artırır. `raylar`: yalnız çizim.
- `yollar` içinde `cephe`: tugla, ahsap, karma, apartman.
- `notlar`: oyuncunun haritaya bıraktığı istekler.

## "Notları uygula"
1. `npm run kontrol` bütün notları konumuyla yazar.
2. Her notu JSON ile yapabiliyorsan JSON ile yap. Yapamıyorsan (iki katlı dükkân, yeni nesne türü) src/ içinde kod yaz.
3. Yapılan notu `notlar` listesinden sil. Yapamadığını bırak ve nedenini söyle.

## Bitirirken
`npm run kontrol` geçmeli: yolun bağlı olduğunu, çıkışa varıldığını ve sayıları denetler. Kod değiştiyse `npm run build` de geçmeli.
