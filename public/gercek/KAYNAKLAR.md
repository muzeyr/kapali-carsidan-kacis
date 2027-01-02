# Gerçekçi cadde: kaynaklar ve lisanslar
- Sokak planı, yan sokak yerleri, cami ve iş hanı konumları: © OpenStreetMap katkıcıları, ODbL 1.0
- İnsanlar ve hareketler: Microsoft Rocketbox Avatar Library, © 2020 Microsoft, MIT. https://github.com/microsoft/Microsoft-Rocketbox
  Değişiklik: zombi makyajı, yeşil beyaz çubuklu uydurma forma, itfaiyeci sırtına Türkçe yazı, yüz kemikleri azaltıldı, dokular küçültüldü.
- Dokular, gökyüzü (Belfast Sunset Pure Sky), sokak ve dükkân eşyaları, silahlar (Machete, Hatchet, Baseball Bat, Service Pistol): Poly Haven, CC0. https://polyhaven.com
- Köşe gölgesi: n8ao, CC0. https://github.com/N8python/n8ao
- Görüntü ve oynanış fikirleri: @ooogez ve @kodumunvibei'nin X'te paylaştığı taktik listeleri. Kod ve çizimler bize ait.
- Sesler kodla üretilir, ses dosyası yoktur.
- Formalı grup hiçbir kulübü temsil etmez; arma, sponsor ve takım adı yoktur.
- Dükkân adları uydurmadır. Bina cepheleri gerçek cephelerin kopyası değildir.

## MIT (Microsoft Rocketbox)
MIT License

Copyright (c) 2020 Microsoft

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Bursa merkezi genişlemesi (2 Ocak 2027)
- ambientCG (CC0): LeafSet029 sarmaşık, LeafSet027 çınar, Foliage001 ve Foliage006 ot. `models/bursa_bitki.py` ile kartlara dizildi.
- Poly Haven (CC0): asphalt_02, mossy_cobblestone, leafy_grass, rusty_metal_02, tree_bark_03 dokuları; fern_02, old_tyre, rusted_wheel_rim_01 modelleri.
- OpenStreetMap (ODbL): sokak, bina tabanı, park ve merdivenler. `models/bursa_merkez.py`, `src/gercek/merkez.json`. Haritada olmayan binalar yol kenarına üretildi.
- Kendi modellerimiz: sedan, hatchback, minibüs, otobüs (`models/bursa_araba.py`, markasız), atlı anıt (`models/bursa_anit.py`, binici gövdesi Rocketbox MIT, yüz benzerliği yok).

## Kuzey semtleri, araçlar ve baskın
- OpenStreetMap (ODbL): Altıparmak, Çarşamba, Kent Meydanı, Fomara, Doğanbey, Şehreküstü sokakları, bina tabanları ve T1 hattı.
- Kendi modellerimiz: motosiklet, bisiklet, elektrikli skuter (`models/binek.py`, markasız). Yapı cepheleri gerçek cephelerin kopyası değildir, logo yoktur.
- three.quarks (MIT): toz, kıvılcım, polen. Tone.js (MIT): müzik; beste ve sesler bize ait. meshoptimizer (MIT): model sadeleştirme.

## Sokak eşyası
- Ara sahneler ve meydan ekranı (film/*.mp4): aşağıdaki fotoğraflar renklendirilip Wan 2.2 TI2V-5B'nin FastMetal-5B sürümüyle (Apache 2.0) canlandırıldı; hareket ve eklenen ayrıntılar yapay zekâ ürünüdür, gerçek olay göstermez. Kalabalık ve itfaiyeci görüntüsü yalnız yazıdan üretildi.
  - Cumhuriyet Caddesi: [Cumhuriyet cd.Bursa (3)](https://commons.wikimedia.org/wiki/File:Cumhuriyet_cd.Bursa_-_panoramio_(3).jpg), Haluk Comertel, CC BY 3.0
  - Altıparmak: [Altıparmak, bursa](https://commons.wikimedia.org/wiki/File:Alt%C4%B1parmak,bursa_-_panoramio.jpg), Haluk Comertel, CC BY 3.0
  - Tophane: [Tophane Saat Kulesi](https://commons.wikimedia.org/wiki/File:TOPHANE_SAAT_KULES%C4%B0_BURSA_OSMANGAZ%C4%B0_-_panoramio.jpg), Mustafa Duman, CC BY 3.0
  - Kent Meydanı: [Silkworm near Kent Meydanı T1](https://commons.wikimedia.org/wiki/File:Silkworm_near_Kent_Meydan%C4%B1_T1,_January_2026.jpg), Zach1055, CC BY-SA 4.0
  - Timurtaşpaşa: [BurTram T1 near Timurtaşpaşa](https://commons.wikimedia.org/wiki/File:BurTram_T1_near_Timurta%C5%9Fpa%C5%9Fa,_January_2026.jpg), Zach1055, CC BY-SA 4.0
  - meydan.mp4 ve meydan-dik.mp4, son iki fotoğraf yüzünden CC BY-SA 4.0 ile dağıtılır.
- Kendi modellerimiz, Bob 2.0 (MIT, github.com/Bndrwe/bob) ile üretildi: simit arabası, mahalle çeşmesi, büfe, fener, trafik ışığı, bank, bariyer, kum torbası, varil, çöp konteyneri, moloz, brandalı tezgâh, devrik masa, göknar. Betikler `models/bob/`. Moloz, masa, branda ve yıkılan duvar Bob'un fiziğinden çıktı.
