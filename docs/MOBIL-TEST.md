# Mobil okuyucu doğrulama raporu

| Önce | Sonra |
|---|---|
| <img src="screens/once-liste.png" alt="Önceki liste" width="285"> | <img src="screens/sonra-liste.png" alt="Yeni liste" width="285"> |
| <img src="screens/once-not.png" alt="Önceki not penceresi" width="285"> | <img src="screens/sonra-not.png" alt="Tam sayfa okuyucu" width="285"> |

Ekran görüntüleri Edge'de 390 × 844 CSS pikseli boyutunda, sentetik notlarla alındı. 360 px genişliğindeki kontrolde görsel alanı 260 px'ten 336 px'e çıktı.

## Yerelde geçen kontroller

- [Tarayıcı senaryosu](../tests/mobile.mjs) öğrenci, öğretmen ve yönetici için 320, 360, 390, 430, 768, 820, 1024 ve 1280 px genişliklerinde liste ve okuyucu taşmasını, görünen liste ve navigasyon düğmelerinin 48 px alt sınırını kontrol etti.
- 35 notta 29 → 30 → 31 → 30, yeni not eklenmesi, açık notun silinmesi, filtre, boş sonuç, tek not, salt metin, uzun başlık, çevrimdışı durum, hata ve tekrar deneme geçti.
- İki parmakla ve çift dokunarak yakınlaştırma, 3× ölçekle sürükleme, sığdırma, kenar hareketi, sola kaydırma, çapraz ve dikey kaydırma, araç gizleme, yatay ekran, açık ve koyu tema, Escape, ok tuşu, tarayıcı geri ve odak dönüşü denendi.
- Çizim tuvalinde çizgi çizme ve geri alma testi geçti. Web üretim derlemesi, Functions tip kontrolü, Capacitor senkronizasyonu, Android birim testi görevi ve debug derlemesi başarılı. APK imzası apksigner ile doğrulandı.

## Kalan doğrulamalar

Firebase verisi tarayıcı testlerinde taklit edildi. Canlı sorgu maliyetleri, cihazda Google girişi, kalem basıncı, sistem geri hareketi ve ekran kesikleri fiziksel Android cihazda ayrıca denenmeli. Android birim testi görevi mevcut örnek testi içerir. Kullanım senaryoları tarayıcıda çalışır. GitHub çalıştırmaları için ilgili deponun Actions sayfasına bakın.

## Ayrı işler

1. Yüksek çözünürlüklü dosyalar ve küçük önizlemeler için maliyet, erişim, eski sürüm desteği ve silme planı hazırlanmalı. Eski kayıtlar değiştirilmedi.
2. Android uygulaması [ayrı depoya](https://github.com/basaransemih/Victor-Kimya-Android) taşındı. Yeni web sürümlerinin Android ile uyumluluğunu her sürümde kontrol edin.
