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

| Dosya | İçinde ne var |
|---|---|
| `src/gercek/sokak.ts` | Sokak planı, çeşme, kestane arabası, Karagöz perdesi, flamalar |
| `src/gercek/yapi.ts` | Bina tipleri (cumbalı ev, apartman, iş hanı) ve camiler |
| `src/gercek/malzeme.ts` | Dokular, tabelalar, çini deseni |
| `src/gercek/insanlar.ts` | Kahraman ve zombi davranışı |
| `src/gercek/silah.ts` | Silahlar, vuruş hareketi, yerden toplama, kan |
| `src/gercek/gorev.ts` | Roller ve görev listesi; yeni görev buraya bir madde olarak eklenir |
| `src/gercek/hava.ts` | Islak zemin, yansıma, yaprak, ayak izi, lamba ışığı, son görüntü etkisi |
| `src/gercek/odul.ts` | Kombo, güçler, kestane şekeri, koleksiyon, rekor |
| `src/gercek/alan.ts`, `merkez.json` | Yürünür alan, çarpışma, yol bulma; veriyi `models/bursa_merkez.py` OpenStreetMap'ten çıkarır |
| `src/gercek/sehir.ts` | Çevredeki sokakları kurup uzaklaşınca silen akış, binalar, zemin |
| `src/gercek/kuzey.ts` | Kent Meydanı, Fomara, Çarşamba Pazarı, metro, 15 Temmuz Meydanı |
| `src/gercek/binek.ts`, `models/binek.py` | Motosiklet, bisiklet, skuter: sürüş, sürücü duruşu, SDF ile model |
| `src/gercek/halat.ts` | Tophane'den zipline ve halatla iniş |
| `src/gercek/ik.ts` | Ters kinematik: ayak yokuşa ve pedala basar |
| `src/gercek/kalabalik.ts` | Tek çizimde yüzden fazla zombilik sürü |
| `src/gercek/guvercin.ts`, `parcacik.ts`, `muzik.ts`, `sis.ts` | Güvercinler, yağmur ve toz, uyarlanan müzik, güneşe göre sis |
| `src/gercek/film.ts`, `public/gercek/film/*.mp4` | Bölüm başı ara sahneleri ve Kent Meydanı'ndaki çalışan ekran; videoları Wan 2.2 üretir |
| `src/gercek/bob.ts`, `models/bob/*.pipe` | Sokak eşyası, yıkılan barikat duvarı; modelleri Bob üretir |
| `src/gercek/oda.ts` | Pencerelerin arkasındaki odalar |
| `src/gercek/main.ts` | Işık, kamera, girdi, kurallar |
| `models/gercek_*.py`, `gercek_kucult.sh` | 3D içerikleri indiren ve hazırlayan betikler |

Roller: Bıçakçı (hızlı vurur), İtfaiyeci (beş can), Doktor (canı dolar). Birinci bölüm Cumhuriyet Caddesi'nden Altıparmak'taki tramvaya, ikinci bölüm Çarşamba, Kent Meydanı, Fomara ve Doğanbey'den Şehreküstü metrosuna gider; toplam 23 görev. Menüde ayrıca Tophane baskını ve serbest gezi vardır. Her silah tek vuruşta düşürür.

Üst üste üç zombi kombo başlatır ve puanı ikiye katlar. Üç görevin sonunda üç güçten biri seçilir. Kestane şekeri dokuz saniye dokunulmaz yapar. Caddeye altı Bursa parçası saklıdır. Kaybedince kaldığın görevden devam edersin. Rekor ve koleksiyon tarayıcıda saklanır, hiçbir yere gönderilmez.

Tuşlar: W A S D yürür, Shift koşar, tık veya J vurur, boşluk zıplar (bank ve saksının üstünden geçilir), C sıyrılır, Q veya 1-4 silah değiştirir, E araca, zipline'a ve halata biner, araçta W A S D sürer, serbest gezide H yağmuru açar, M sesi kapatır.

Kontrol: `npm run gercek:deneme`, `node tools/gercek-rota.mjs` (yollar, araçlar, halatlar), `node tools/gercek-kuzey.mjs` (ikinci bölüm ve baskın) ve `node tools/gercek-mantik.mjs` (silah elde mi, eşyaya ulaşılıyor mu, tramvay gelmeden bitiyor mu). Görüntü: `node tools/gercek.mjs` ve `node tools/gercek-ozellik.mjs`. Oyunda F kare hızını, G köşe gölgesini açıp kapatır.

## Yayın
Canlı adres: https://bursa.uzeyrozcan.online (eski oyun: `/carsi`). `main` dalına her merge, `.github/workflows/yayin.yml` ile siteyi derler ve FTP ile yükler. Gereken GitHub Secrets: `FTP_SERVER`, `FTP_USERNAME`, `FTP_PASSWORD`. FTP hesabının dizini `bursa.uzeyrozcan.online` klasörü olmalı.

## Neler kullandık
### Kütüphaneler
| Ne | Sürüm | Ne için | Lisans |
|---|---|---|---|
| [three.js](https://threejs.org) | 0.188.0 | 3D çizim, ışık, gölge, canlandırma | MIT |
| [n8ao](https://github.com/N8python/n8ao) | 2.1.2 | Köşe gölgesi | CC0 |
| [three.quarks](https://github.com/Alchemist0823/three.quarks) | 0.18.0 | Toz, kıvılcım, polen | MIT |
| [Tone.js](https://tonejs.github.io) | 15.1.22 | Tehlikeye göre değişen müzik | MIT |
| [meshoptimizer](https://github.com/zeux/meshoptimizer) | three ile | Sürü modellerini sadeleştirme | MIT |
| [Rubik](https://fonts.google.com/specimen/Rubik) | 6.0.1 | Yazı tipi | OFL 1.1 |
| [TypeScript](https://www.typescriptlang.org) | 7.1.2 | Kod dili | Apache 2.0 |
| [Vite](https://vite.dev) | 8.4.6 | Geliştirme sunucusu ve derleme | MIT |
| [Playwright](https://playwright.dev) | 1.66.1 | Otomatik deneme ve ekran görüntüsü | Apache 2.0 |
| [Rapier](https://rapier.rs) | 0.21.0 | Fizik (yalnız asıl oyunda) | Apache 2.0 |

### 3D içerik ve harita
| Ne | Sürüm | Ne için | Lisans |
|---|---|---|---|
| [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) |  | 14 insan modeli, 8 hareket | MIT |
| [Poly Haven](https://polyhaven.com) |  | 12 doku, gökyüzü, 4 silah, sokak ve dükkân eşyaları | CC0 |
| [OpenStreetMap](https://www.openstreetmap.org/copyright) |  | Yan sokaklar, tramvay hattı, cami ve iş hanı yerleri | ODbL 1.0 |

### Hazırlık araçları
| Ne | Sürüm | Ne için | Lisans |
|---|---|---|---|
| [Blender (bpy)](https://www.blender.org) | 5.3.1 | İnsanların dönüştürülmesi, dükkân içi çekimleri | GPL |
| [Wan 2.2](https://github.com/Wan-Video/Wan2.2) ([FastVideo](https://github.com/hao-ai-lab/FastVideo) ile) | FastMetal-5B | Ara sahne videoları; serbest lisanslı Bursa fotoğraflarından canlandırıldı. Oyun çalışırken kullanılmaz | Apache 2.0 |
| [Bob](https://github.com/Bndrwe/bob) | 2.0 | Sokak eşyası, göknar, yıkılan duvarın fiziği. `BOB=/yol/bob python3 models/bob/paketle.py` | MIT |
| [glTF-Transform](https://gltf-transform.dev) | 4.5.1 | Modelleri küçültme | MIT |
| [scikit-image](https://scikit-image.org) |  | Araç modellerinde marching cubes | BSD |
| [Python: Pillow, NumPy](https://python-pillow.org) |  | Zombi makyajı ve doku işleme | açık kaynak |
| [Claude Opus 5.6](https://claude.ai) |  | Kodu ve betikleri yazdı |  |

Ayrıntılı kaynak listesi: [public/gercek/KAYNAKLAR.md](public/gercek/KAYNAKLAR.md).
