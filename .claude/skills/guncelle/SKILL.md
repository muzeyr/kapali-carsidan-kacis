---
name: guncelle
description: Ana depodaki yeni bölüm, karakter ve düzeltmeleri bu kopyaya alır. "Güncelle", "yeni sürüm var mı" denince ya da oturum başında yenilik bildirildiğinde kullan.
---
# Güncelle
1. `git fetch` ile bak. Çatal (fork) ise ana depo `upstream` adıyla ekli olmalı; yoksa kullanıcıya sorup ekle.
2. Yenilikleri 3-5 maddeyle, sade Türkçe anlat: yeni bölüm, karakter, görev, düzeltme.
3. Sor: **"Güncelleyeyim mi?"** Evet demeden bir şey değiştirme.
4. Kaydedilmemiş değişiklik varsa önce onu söyle ve commit etmeyi öner. Kullanıcının dosyasını silme, `--force` ya da `reset --hard` kullanma.
5. `git merge` yap. `veri/` içinde çakışma çıkarsa iki tarafın eklediğini de koru.
6. `npm install`, `npm run kontrol`, `npm run build`. Geçmezse geri al (`git merge --abort` ya da merge commit'ini geri çevir) ve nedenini yaz.
