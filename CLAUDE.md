# Bursa 3D
Tarayıcıda çalışan 3D oyun: three.js + Rapier (fizik) + Vite + TypeScript. Modeller Blender Python betikleriyle üretilir.
Oyun: Kapalı Çarşı'da zombilerden kaçış. Kurallar ve varsayımlar brief.md içinde.

## Veri
Bölümler veri/bolumler/*.json, karakterler veri/karakterler/*.json. İçerik isteği önce burada çözülür; beceriler: karakter-ekle, bina-ekle, gorev-ekle, silah-ekle, bolum-duzenle, istekler, oyunu-dene, guncelle, depoya-gonder. İçerik kuralları .claude/rules/icerik.md. Kurallar src/kurallar.js, denetim npm run kontrol.
Yeni nesne türü eklerken: src/kurallar.js NESNELER, src/harita.ts NESNE, src/duzenle.ts NESNE_AD, src/carsi.ts çizim.

## Dosyalar
src/bolum.ts veriyi yükler | src/gorev.ts görevler | src/araba.ts sürüş | src/duzenle.ts düzenleyici | src/galeri.ts karakter ekranı | src/claude.ts oyundan Claude'a istek | vite.config.ts yerel yazma ve Claude köprüsü
src/harita.ts plan ve yol bulma | src/carsi.ts mimari | src/isik.ts ışık | src/silah.ts sivri aletler | src/siginak.ts kepenk ve otobüs | src/mini.ts harita | src/karakter.ts iskelet, kontur | src/cizim.ts mürekkep çizgisi geçişi | src/ses.ts ses | src/main.ts kurallar, girdi, kamera

## Kurallar
- Kullanıcıyla Türkçe konuş.
- Mantık sabit 1/60 sn adımla step() içinde ilerler, çizim draw() içindedir. Oyun mantığında Date veya tohumsuz rastgelelik yok.
- window.game.advance(sn) ve state() korunur; otomatik kontrol bunlara dayanır.
- Zombiler ve oyuncu: python3 models/figurler.py -> public/models/figurler.glb (Blender gerekmez; pip paketleri dosyanın başında). Kemik sırası src/karakter.ts ile aynı kalmalı.
- Ara sahneler: public/gercek/film/*.mp4 (Wan 2.2, sessiz, 5-7 sn, 24 kare/sn, en çok 3 MB) ve dikeyi <ad>-dik.mp4. Fotoğraf kaynakları KAYNAKLAR.md'de; src/gercek/film.ts; `?test` açıkken gösterilmez.
- Sokak eşyası: models/bob/<ad>.pipe (Bob dili) -> python3 models/bob/paketle.py -> public/gercek/esya/sokak.glb. Yeni eşya src/gercek/bob.ts içindeki TUR listesine de yazılır.
- Diğer modeller: models/<ad>.py -> public/models/<ad>.glb. Ölçü metre, ayaklar 0 yüksekliğinde, 5 MB altı, hareketli parçalar ayrı ve eksenleri eklemde.
- Önce durağan görüntü, onay, sonra hareket. Kullanıcı onaylamadan sonraki aşamaya geçme.
- Bitti demek: npm run build ve npm run shot geçti, qa/ görüntülerine bakıldı, kontrol edilemeyenler yazıldı.
- Bir dosyanın tek sahibi var. Başkasının dosyasında değişiklik gerekiyorsa sahibinden iste.

## Komutlar
npm run dev | npm run claude | npm run kontrol | npm run deneme | npm run denge -- 24 | npm run build | npm run shot
