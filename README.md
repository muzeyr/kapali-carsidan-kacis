# Kapalı Çarşı'dan kaçış
Tarayıcıda oynanan, çizgi roman görünümlü 3D zombi oyunu. Bursa'da geçer: Kapalı Çarşı'dan Tophane surlarına, Cumhuriyet Caddesi'nden Altıparmak'a. Dükkâna sığın, arabayla sür, oteli kat kat temizle, mahsur kalanları kurtar, İpekböceği'yle kaç. Al, kendi mahallene çevir.

![Taksiyle Cemal Nadir Caddesi](docs/taksi.jpg)

| | |
|---|---|
| ![Zafer Meydanı](docs/zafer-meydani.jpg) | ![Düzenleyici](docs/duzenleyici.jpg) |

## Başla
Node 22 gerekir.
```bash
npm install
npm run dev
```

## Kendi oyununa çevir
| Ne | Nerede | Nasıl |
|---|---|---|
| Bölüm | `veri/bolumler/*.json` | Oyunda B'ye bas, bir yere tıkla, ekle, "Uygula ve gör" |
| Karakter | `veri/karakterler/*.json` | Menüde Karakterler, birini kopyala, değiştir, kaydet |
| Görev | aynı dosyada `gorevler`, `yanGorevler` | Düzenleyicide yere tıkla, "Buraya git", "Birini kurtar" gibi bir düğmeye bas |
| Bina | aynı dosyada `yapilar`, `binalar` | Düzenleyicide yapıya tıkla, "Apartman" ya da "Girilen bina" |
| Yeni bölüm | `ornek-mahalle.json` dosyasını kopyala | Düzenleyicinin üstündeki listeden seç |

Oyun `npm run dev` ile açıkken bu ekranlar dosyaları doğrudan yazar.

## Claude ile geliştir
[Claude Code](https://code.claude.com/docs) kuruluysa `npm run dev` yerine `npm run claude` ile aç. Oyundaki "Claude yapsın" kutusuna yazdığın istek, bu klasörde Claude Code'u çalıştırır ve oyun yenilenir. Claude dosyaları sormadan değiştirir, o yüzden önce commit at. Kendi Claude hesabının kullanımından harcar. (Windows'ta: `set CLAUDE_KOPRU=1` sonra `npm run dev`.)

Claude Code'u kendin açarsan şunlar hazır:
- `/karakter-ekle`, `/bina-ekle`, `/gorev-ekle`, `/silah-ekle`, `/bolum-duzenle`: içerik ekler
- `/istekler`, `/oyunu-dene`: oyundan gelen istekler ve otomatik deneme
- `/guncelle`: ana depoda yenilik varsa anlatır, "Güncelleyeyim mi?" diye sorar
- `/depoya-gonder`: eklemen bitince "Bunu depoya ekleyeyim mi?" diye sorar, evet dersen istek açar
- `.claude/rules` içinde herkes için geçerli içerik kuralları
- `.claude/agents` içinde ışık, model, oynanış, ses ve denetim ajanları
- Bozuk bir bölüm ya da karakter dosyası yazılınca hatayı Claude'a geri veren hook

### Beceri kullanmak ve yazmak
Kullan: Claude Code'da `/karakter-ekle iri, yavaş bir fırıncı zombi` yaz ya da yalnızca "yeni zombi ekle" de.
Yaz: `.claude/skills/<ad>/SKILL.md` dosyası aç. Klasör adı komut olur. En üste `name` ve `description` koy (Claude ne zaman kullanacağını `description` satırından anlar), altına adımları yaz.

## Oyun
12 ana görev, 4 yan görev, 10 saklı koza. Ölünce son görevin başından devam edersin.

| Tuş | |
|---|---|
| WASD, Shift, Boşluk | yürü, koş, zıpla; arabada sür, el freni |
| J ya da tık | vur |
| 1-5, Q, X | silah seç, değiştir, bırak (en çok 5) |
| H | erzak ye, can kazan |
| E | gir, bin, konuş, kurtar |
| K | it; arabada korna |
| B | düzenleyici |

## Kahramanlar
Bıçak ustası, Baltacı, Mızrakçı ve Okçu başlangıç ekranında seçilir. Kendi silahları tükenmez; okçu her atıştan sonra yeni ok takar. Güreşçi listede ama henüz yapılmadı: katkı bekliyor.

## Kontrol
`npm run kontrol` veri dosyalarını denetler, `npm run build` derler. GitHub ikisini her değişiklikte çalıştırır. Katkı için [KATKI.md](KATKI.md).

## Kaynak
Sokak planı © [OpenStreetMap katkıcıları](https://www.openstreetmap.org/copyright), ODbL. Bu yazı oyunda da kalmalı. Dükkân adları uydurmadır.

## Gerçekçi cadde denemesi
`npm run gercek` Cumhuriyet Caddesi'nin gerçekçi sürümünü açar. Asıl oyundan ayrıdır: `gercek.html` ve `src/gercek/`.
Binalar `src/gercek/yapi.ts`, sokak planı `src/gercek/sokak.ts`, insan ve zombi davranışı `src/gercek/insanlar.ts` içindedir. Kontrol: `npm run gercek:deneme`, görüntü: `node tools/gercek.mjs`.
Kaynaklar ve lisanslar: [public/gercek/KAYNAKLAR.md](public/gercek/KAYNAKLAR.md).
